const express = require('express');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Gacha rate table
const BASE_RATES = {
  N:   0.40,
  R:   0.30,
  SR:  0.20,
  SSR: 0.07,
  UR:  0.03,
};

function calculateRates(pityCount, softPity = 75, hardPity = 90) {
  const rates = { ...BASE_RATES };

  if (pityCount >= hardPity) {
    // Hard pity - guaranteed SSR or UR
    return { N: 0, R: 0, SR: 0, SSR: 0.70, UR: 0.30 };
  }

  if (pityCount >= softPity) {
    // Soft pity - increased SSR/UR rates
    const bonus = (pityCount - softPity) * 0.06;
    const totalBonus = Math.min(bonus, 0.70);
    const ssrBonus = totalBonus * 0.70;
    const urBonus = totalBonus * 0.30;

    rates.SSR = Math.min(BASE_RATES.SSR + ssrBonus, 0.70);
    rates.UR = Math.min(BASE_RATES.UR + urBonus, 0.30);
    const reduction = ssrBonus + urBonus;
    const total = rates.N + rates.R + rates.SR;
    const reductionPerPart = reduction / total;
    rates.N = Math.max(0, rates.N - rates.N * reductionPerPart);
    rates.R = Math.max(0, rates.R - rates.R * reductionPerPart);
    rates.SR = Math.max(0, rates.SR - rates.SR * reductionPerPart);
  }

  return rates;
}

function rollRarity(rates) {
  const roll = Math.random();
  let cumulative = 0;

  for (const [rarity, rate] of Object.entries(rates)) {
    cumulative += rate;
    if (roll <= cumulative) return rarity;
  }
  return 'N';
}

function getCardForRarity(rarity, bannerId, rateUpCards) {
  let query;
  let cards;

  // Check if rate-up applies (50% chance to get rate-up card if SSR/UR)
  if ((rarity === 'SSR' || rarity === 'UR') && rateUpCards.length > 0) {
    const featuredCards = rateUpCards.filter(c => c.rarity === rarity);
    if (featuredCards.length > 0 && Math.random() < 0.50) {
      const idx = Math.floor(Math.random() * featuredCards.length);
      return featuredCards[idx];
    }
  }

  cards = db.prepare('SELECT * FROM cards WHERE rarity = ?').all(rarity);
  if (!cards.length) {
    cards = db.prepare('SELECT * FROM cards WHERE rarity = ?').all('N');
  }

  return cards[Math.floor(Math.random() * cards.length)];
}

function performSinglePull(userId, banner, pityData, pullPosition = 1) {
  const rateUpCards = db.prepare(`
    SELECT c.*, bru.rate_multiplier, bru.is_featured
    FROM banner_rate_ups bru
    JOIN cards c ON c.id = bru.card_id
    WHERE bru.banner_id = ?
  `).all(banner.id);

  let pityCount = pityData ? pityData.pity_count : 0;
  let guaranteedCount = pityData ? pityData.guaranteed_count : 0;

  const rates = calculateRates(pityCount, banner.pity_soft, banner.pity_hard);
  let rarity = rollRarity(rates);
  let pityTriggered = 0;

  // Hard pity check
  if (pityCount >= banner.pity_hard - 1) {
    if (rarity !== 'SSR' && rarity !== 'UR') {
      rarity = Math.random() < 0.70 ? 'SSR' : 'UR';
      pityTriggered = 1;
    }
  }

  // Guaranteed SR or above on certain pulls (beginner banner)
  if (banner.banner_type === 'beginner' && rarity === 'N' || rarity === 'R') {
    rarity = 'SR';
  }

  // Guaranteed SR+ on 10th pull of 10x
  if (pullPosition === 10 && guaranteedCount === 0) {
    if (rarity !== 'SR' && rarity !== 'SSR' && rarity !== 'UR') {
      rarity = 'SR';
      pityTriggered = 1;
    }
    guaranteedCount = 1;
  }

  const card = getCardForRarity(rarity, banner.id, rateUpCards);

  // Update pity
  if (rarity === 'SSR' || rarity === 'UR') {
    pityCount = 0;
  } else {
    pityCount += 1;
  }

  return { card, pityCount, guaranteedCount, pityTriggered };
}

function updateUserStats(userId, cards) {
  // Add cards to collection
  for (const card of cards) {
    const existing = db.prepare('SELECT * FROM user_cards WHERE user_id = ? AND card_id = ?').get(userId, card.id);
    if (existing) {
      db.prepare('UPDATE user_cards SET count = count + 1 WHERE user_id = ? AND card_id = ?').run(userId, card.id);
    } else {
      db.prepare('INSERT INTO user_cards (user_id, card_id) VALUES (?, ?)').run(userId, card.id);
    }
  }

  // Update collection power (sum of all card powers)
  const powerResult = db.prepare(`
    SELECT SUM(c.power * uc.count) as total_power
    FROM user_cards uc
    JOIN cards c ON c.id = uc.card_id
    WHERE uc.user_id = ?
  `).get(userId);

  const newPower = powerResult.total_power || 0;

  // Update experience and level
  const expGain = cards.reduce((sum, c) => {
    const rarityExp = { N: 5, R: 15, SR: 40, SSR: 120, UR: 300 };
    return sum + (rarityExp[c.rarity] || 5);
  }, 0);

  const user = db.prepare('SELECT level, experience FROM users WHERE id = ?').get(userId);
  let newExp = user.experience + expGain;
  let newLevel = user.level;

  // Level up formula: 100 * level^1.5 exp needed
  while (newExp >= Math.floor(100 * Math.pow(newLevel, 1.5))) {
    newExp -= Math.floor(100 * Math.pow(newLevel, 1.5));
    newLevel++;
  }

  // Update rank based on level
  let rank = 'Novice';
  if (newLevel >= 100) rank = 'Legend';
  else if (newLevel >= 75) rank = 'Grand Master';
  else if (newLevel >= 50) rank = 'Master';
  else if (newLevel >= 30) rank = 'Expert';
  else if (newLevel >= 20) rank = 'Advanced';
  else if (newLevel >= 10) rank = 'Intermediate';
  else if (newLevel >= 5) rank = 'Apprentice';

  db.prepare(`
    UPDATE users SET collection_power = ?, experience = ?, level = ?, player_rank = ?
    WHERE id = ?
  `).run(newPower, newExp, newLevel, rank, userId);
}

function checkAchievements(userId) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  const uniqueCards = db.prepare('SELECT COUNT(*) as count FROM user_cards WHERE user_id = ?').get(userId);
  const ssrCount = db.prepare(`
    SELECT COUNT(*) as count FROM user_cards uc
    JOIN cards c ON c.id = uc.card_id
    WHERE uc.user_id = ? AND c.rarity IN ('SSR', 'UR')
  `).get(userId);
  const urCount = db.prepare(`
    SELECT COUNT(*) as count FROM user_cards uc
    JOIN cards c ON c.id = uc.card_id
    WHERE uc.user_id = ? AND c.rarity = 'UR'
  `).get(userId);

  const stats = {
    total_pulls: user.total_pulls,
    unique_cards: uniqueCards.count,
    ssr_count: ssrCount.count,
    ur_count: urCount.count,
    login_streak: user.login_streak,
    level: user.level,
  };

  const unlocked = [];
  const pendingAchievements = db.prepare(`
    SELECT a.* FROM achievements a
    WHERE a.id NOT IN (SELECT achievement_id FROM user_achievements WHERE user_id = ?)
  `).all(userId);

  for (const ach of pendingAchievements) {
    const statVal = stats[ach.requirement_type] || 0;
    if (statVal >= ach.requirement_value) {
      db.prepare('INSERT OR IGNORE INTO user_achievements (user_id, achievement_id) VALUES (?, ?)').run(userId, ach.id);
      if (ach.reward_gems > 0) {
        db.prepare('UPDATE users SET gems = gems + ? WHERE id = ?').run(ach.reward_gems, userId);
        db.prepare(`INSERT INTO user_transactions (user_id, type, amount, currency, description) VALUES (?, 'achievement', ?, 'gems', ?)`).run(userId, ach.reward_gems, `Achievement: ${ach.name}`);
      }
      if (ach.reward_crystals > 0) {
        db.prepare('UPDATE users SET crystals = crystals + ? WHERE id = ?').run(ach.reward_crystals, userId);
      }
      unlocked.push(ach);
    }
  }

  return unlocked;
}

// Get all active banners
router.get('/banners', authenticateToken, (req, res) => {
  const banners = db.prepare('SELECT * FROM banners WHERE is_active = 1').all();

  const bannersWithDetails = banners.map(banner => {
    const rateUps = db.prepare(`
      SELECT c.*, bru.rate_multiplier, bru.is_featured
      FROM banner_rate_ups bru
      JOIN cards c ON c.id = bru.card_id
      WHERE bru.banner_id = ?
    `).all(banner.id);

    const pity = db.prepare('SELECT * FROM user_pity WHERE user_id = ? AND banner_id = ?')
      .get(req.user.id, banner.id);

    return { ...banner, rate_up_cards: rateUps, pity: pity || { pity_count: 0, guaranteed_count: 0 } };
  });

  res.json(bannersWithDetails);
});

// Perform single pull
router.post('/pull/single', authenticateToken, (req, res) => {
  const { banner_id } = req.body;

  const banner = db.prepare('SELECT * FROM banners WHERE id = ? AND is_active = 1').get(banner_id);
  if (!banner) return res.status(404).json({ error: 'Banner not found or inactive' });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const currency = banner.currency_type === 'gems' ? user.gems : user.crystals;

  if (currency < banner.cost_single) {
    return res.status(400).json({ error: `Not enough ${banner.currency_type}. Need ${banner.cost_single}, have ${currency}` });
  }

  // Deduct currency
  if (banner.currency_type === 'gems') {
    db.prepare('UPDATE users SET gems = gems - ? WHERE id = ?').run(banner.cost_single, user.id);
  } else {
    db.prepare('UPDATE users SET crystals = crystals - ? WHERE id = ?').run(banner.cost_single, user.id);
  }

  db.prepare(`INSERT INTO user_transactions (user_id, type, amount, currency, description) VALUES (?, 'spend', ?, ?, ?)`).run(user.id, -banner.cost_single, banner.currency_type, `Single pull: ${banner.name}`);

  // Get or create pity data
  let pityData = db.prepare('SELECT * FROM user_pity WHERE user_id = ? AND banner_id = ?').get(user.id, banner.id);

  const { card, pityCount, guaranteedCount, pityTriggered } = performSinglePull(user.id, banner, pityData, 1);

  // Update pity
  db.prepare(`
    INSERT INTO user_pity (user_id, banner_id, pity_count, guaranteed_count)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, banner_id) DO UPDATE SET pity_count = ?, guaranteed_count = ?
  `).run(user.id, banner.id, pityCount, guaranteedCount, pityCount, guaranteedCount);

  // Log history
  db.prepare(`
    INSERT INTO gacha_history (user_id, banner_id, card_id, pull_type, pull_position, pity_triggered)
    VALUES (?, ?, ?, 'single', 1, ?)
  `).run(user.id, banner.id, card.id, pityTriggered);

  // Update user total pulls
  db.prepare('UPDATE users SET total_pulls = total_pulls + 1 WHERE id = ?').run(user.id);

  // Update stats
  updateUserStats(user.id, [card]);

  // Check achievements
  const unlockedAchievements = checkAchievements(user.id);

  // Update daily missions
  db.prepare(`
    UPDATE user_daily_missions SET current_value = current_value + 1,
    completed = CASE WHEN current_value + 1 >= (SELECT requirement_value FROM daily_missions WHERE id = mission_id) THEN 1 ELSE 0 END
    WHERE user_id = ? AND date = date('now') AND mission_id IN (SELECT id FROM daily_missions WHERE mission_type = 'pull')
  `).run(user.id);

  const updatedUser = db.prepare('SELECT gems, crystals, level, experience, player_rank, collection_power, total_pulls FROM users WHERE id = ?').get(user.id);

  res.json({
    cards: [card],
    pity: { count: pityCount },
    achievements: unlockedAchievements,
    user: updatedUser,
  });
});

// Perform 10x pull
router.post('/pull/ten', authenticateToken, (req, res) => {
  const { banner_id } = req.body;

  const banner = db.prepare('SELECT * FROM banners WHERE id = ? AND is_active = 1').get(banner_id);
  if (!banner) return res.status(404).json({ error: 'Banner not found or inactive' });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const currency = banner.currency_type === 'gems' ? user.gems : user.crystals;

  if (currency < banner.cost_ten) {
    return res.status(400).json({ error: `Not enough ${banner.currency_type}. Need ${banner.cost_ten}, have ${currency}` });
  }

  // Deduct currency
  if (banner.currency_type === 'gems') {
    db.prepare('UPDATE users SET gems = gems - ? WHERE id = ?').run(banner.cost_ten, user.id);
  } else {
    db.prepare('UPDATE users SET crystals = crystals - ? WHERE id = ?').run(banner.cost_ten, user.id);
  }

  db.prepare(`INSERT INTO user_transactions (user_id, type, amount, currency, description) VALUES (?, 'spend', ?, ?, ?)`).run(user.id, -banner.cost_ten, banner.currency_type, `10x pull: ${banner.name}`);

  let pityData = db.prepare('SELECT * FROM user_pity WHERE user_id = ? AND banner_id = ?').get(user.id, banner.id);

  const pulledCards = [];
  let currentPityCount = pityData ? pityData.pity_count : 0;
  let currentGuaranteedCount = pityData ? pityData.guaranteed_count : 0;

  for (let i = 1; i <= 10; i++) {
    const result = performSinglePull(user.id, banner, {
      pity_count: currentPityCount,
      guaranteed_count: currentGuaranteedCount
    }, i);

    pulledCards.push({ ...result.card, position: i, pity_triggered: result.pityTriggered });
    currentPityCount = result.pityCount;
    currentGuaranteedCount = i === 10 ? 0 : result.guaranteedCount;

    db.prepare(`
      INSERT INTO gacha_history (user_id, banner_id, card_id, pull_type, pull_position, pity_triggered)
      VALUES (?, ?, ?, 'ten', ?, ?)
    `).run(user.id, banner.id, result.card.id, i, result.pityTriggered);
  }

  // Update pity
  db.prepare(`
    INSERT INTO user_pity (user_id, banner_id, pity_count, guaranteed_count)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, banner_id) DO UPDATE SET pity_count = ?, guaranteed_count = ?
  `).run(user.id, banner.id, currentPityCount, 0, currentPityCount, 0);

  // Update user total pulls
  db.prepare('UPDATE users SET total_pulls = total_pulls + 10 WHERE id = ?').run(user.id);

  // Update stats
  updateUserStats(user.id, pulledCards);

  // Check achievements
  const unlockedAchievements = checkAchievements(user.id);

  // Update daily missions
  db.prepare(`
    UPDATE user_daily_missions SET current_value = current_value + 10,
    completed = CASE WHEN current_value + 10 >= (SELECT requirement_value FROM daily_missions WHERE id = mission_id) THEN 1 ELSE 0 END
    WHERE user_id = ? AND date = date('now') AND mission_id IN (SELECT id FROM daily_missions WHERE mission_type = 'pull')
  `).run(user.id);

  const updatedUser = db.prepare('SELECT gems, crystals, level, experience, player_rank, collection_power, total_pulls FROM users WHERE id = ?').get(user.id);

  res.json({
    cards: pulledCards,
    pity: { count: currentPityCount },
    achievements: unlockedAchievements,
    user: updatedUser,
  });
});

// Get pull history
router.get('/history', authenticateToken, (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  const history = db.prepare(`
    SELECT gh.*, c.name, c.name_jp, c.rarity, c.element, c.image_color, b.name as banner_name
    FROM gacha_history gh
    JOIN cards c ON c.id = gh.card_id
    JOIN banners b ON b.id = gh.banner_id
    WHERE gh.user_id = ?
    ORDER BY gh.timestamp DESC
    LIMIT ? OFFSET ?
  `).all(req.user.id, limit, offset);

  const total = db.prepare('SELECT COUNT(*) as count FROM gacha_history WHERE user_id = ?').get(req.user.id);

  res.json({ history, total: total.count, page, limit });
});

// Get gacha statistics for user
router.get('/stats', authenticateToken, (req, res) => {
  const userId = req.user.id;

  const totalPulls = db.prepare('SELECT COUNT(*) as count FROM gacha_history WHERE user_id = ?').get(userId);
  const byRarity = db.prepare(`
    SELECT c.rarity, COUNT(*) as count
    FROM gacha_history gh
    JOIN cards c ON c.id = gh.card_id
    WHERE gh.user_id = ?
    GROUP BY c.rarity
  `).all(userId);

  const luckRate = db.prepare(`
    SELECT
      ROUND(100.0 * SUM(CASE WHEN c.rarity IN ('SSR','UR') THEN 1 ELSE 0 END) / COUNT(*), 2) as ssr_rate,
      ROUND(100.0 * SUM(CASE WHEN c.rarity = 'UR' THEN 1 ELSE 0 END) / COUNT(*), 2) as ur_rate
    FROM gacha_history gh
    JOIN cards c ON c.id = gh.card_id
    WHERE gh.user_id = ?
  `).get(userId);

  res.json({
    total_pulls: totalPulls.count,
    by_rarity: byRarity,
    luck_rates: luckRate,
  });
});

module.exports = router;
