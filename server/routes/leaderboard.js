const express = require('express');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get leaderboard by category
router.get('/', authenticateToken, (req, res) => {
  const { category = 'power', limit = 50 } = req.query;

  let orderField;
  switch (category) {
    case 'power': orderField = 'collection_power'; break;
    case 'pulls': orderField = 'total_pulls'; break;
    case 'level': orderField = 'level'; break;
    case 'cards': orderField = 'unique_cards'; break;
    default: orderField = 'collection_power';
  }

  let query;
  if (category === 'cards') {
    query = db.prepare(`
      SELECT u.id, u.username, u.display_name, u.player_rank, u.level, u.avatar_card_id,
             u.collection_power, u.total_pulls, u.level,
             COUNT(uc.card_id) as unique_cards,
             c.name as avatar_name, c.rarity as avatar_rarity, c.image_color as avatar_color
      FROM users u
      LEFT JOIN user_cards uc ON uc.user_id = u.id
      LEFT JOIN cards c ON c.id = u.avatar_card_id
      GROUP BY u.id
      ORDER BY unique_cards DESC
      LIMIT ?
    `).all(parseInt(limit));
  } else {
    query = db.prepare(`
      SELECT u.id, u.username, u.display_name, u.player_rank, u.level, u.avatar_card_id,
             u.collection_power, u.total_pulls, u.level,
             COUNT(uc.card_id) as unique_cards,
             c.name as avatar_name, c.rarity as avatar_rarity, c.image_color as avatar_color
      FROM users u
      LEFT JOIN user_cards uc ON uc.user_id = u.id
      LEFT JOIN cards c ON c.id = u.avatar_card_id
      GROUP BY u.id
      ORDER BY u.${orderField} DESC
      LIMIT ?
    `).all(parseInt(limit));
  }

  // Add rank position
  const leaderboard = query.map((user, index) => ({
    ...user,
    rank_position: index + 1,
  }));

  // Get current user's rank
  const userId = req.user.id;
  let myRank = leaderboard.findIndex(u => u.id === userId) + 1;
  if (myRank === 0) {
    // User not in top 50, find their position
    if (category === 'cards') {
      const myPos = db.prepare(`
        SELECT COUNT(*) + 1 as position FROM (
          SELECT user_id, COUNT(*) as unique_cards FROM user_cards GROUP BY user_id
        ) sub
        WHERE unique_cards > (SELECT COUNT(*) FROM user_cards WHERE user_id = ?)
      `).get(userId);
      myRank = myPos.position;
    } else {
      const myPos = db.prepare(`
        SELECT COUNT(*) + 1 as position FROM users
        WHERE ${orderField} > (SELECT ${orderField} FROM users WHERE id = ?)
      `).get(userId);
      myRank = myPos.position;
    }
  }

  res.json({ leaderboard, myRank, category });
});

// Get user's detailed stats for profile
router.get('/profile/:userId', authenticateToken, (req, res) => {
  const { userId } = req.params;

  const user = db.prepare(`
    SELECT u.id, u.username, u.display_name, u.player_rank, u.level, u.experience,
           u.collection_power, u.total_pulls, u.login_streak, u.total_login_days,
           u.avatar_card_id, u.created_at,
           c.name as avatar_name, c.rarity as avatar_rarity, c.image_color as avatar_color
    FROM users u
    LEFT JOIN cards c ON c.id = u.avatar_card_id
    WHERE u.id = ?
  `).get(userId);

  if (!user) return res.status(404).json({ error: 'User not found' });

  const uniqueCards = db.prepare('SELECT COUNT(*) as count FROM user_cards WHERE user_id = ?').get(userId);
  const rarityBreakdown = db.prepare(`
    SELECT c.rarity, COUNT(*) as count
    FROM user_cards uc
    JOIN cards c ON c.id = uc.card_id
    WHERE uc.user_id = ?
    GROUP BY c.rarity
  `).all(userId);

  const achievements = db.prepare(`
    SELECT a.*, ua.completed_at
    FROM user_achievements ua
    JOIN achievements a ON a.id = ua.achievement_id
    WHERE ua.user_id = ?
    ORDER BY ua.completed_at DESC
  `).all(userId);

  const topCards = db.prepare(`
    SELECT c.*, uc.count
    FROM user_cards uc
    JOIN cards c ON c.id = uc.card_id
    WHERE uc.user_id = ?
    ORDER BY c.power DESC
    LIMIT 6
  `).all(userId);

  res.json({
    user: { ...user, unique_cards: uniqueCards.count },
    rarity_breakdown: rarityBreakdown,
    achievements,
    top_cards: topCards,
  });
});

module.exports = router;
