const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../database');
const { JWT_SECRET, authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { username, email, password, display_name } = req.body;

    if (!username || !email || !password || !display_name) {
      return res.status(400).json({ error: 'All fields required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
    if (existingUser) {
      return res.status(409).json({ error: 'Username or email already taken' });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const result = db.prepare(`
      INSERT INTO users (username, email, password_hash, display_name, gems, crystals)
      VALUES (?, ?, ?, ?, 3000, 1000)
    `).run(username, email, password_hash, display_name);

    // Give starter gems and log transaction
    db.prepare(`
      INSERT INTO user_transactions (user_id, type, amount, currency, description)
      VALUES (?, 'bonus', 3000, 'gems', 'Welcome bonus gems')
    `).run(result.lastInsertRowid);

    db.prepare(`
      INSERT INTO user_transactions (user_id, type, amount, currency, description)
      VALUES (?, 'bonus', 1000, 'crystals', 'Welcome bonus crystals')
    `).run(result.lastInsertRowid);

    const token = jwt.sign({ id: result.lastInsertRowid, username }, JWT_SECRET, { expiresIn: '7d' });

    const user = db.prepare('SELECT id, username, email, display_name, gems, crystals, level, player_rank, total_pulls, collection_power, login_streak, avatar_card_id FROM users WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(username, username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Handle daily login
    const today = new Date().toISOString().split('T')[0];
    const lastLogin = user.last_login ? new Date(user.last_login).toISOString().split('T')[0] : null;

    let loginReward = null;
    let newStreak = user.login_streak;
    let newTotalDays = user.total_login_days;

    if (lastLogin !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (lastLogin === yesterdayStr) {
        newStreak = user.login_streak + 1;
      } else {
        newStreak = 1;
      }
      newTotalDays = user.total_login_days + 1;

      // Get login reward for streak day (cycle through 30 days)
      const rewardDay = ((newStreak - 1) % 30) + 1;
      loginReward = db.prepare('SELECT * FROM login_rewards WHERE day = ?').get(rewardDay);

      if (!loginReward) {
        // Find nearest reward day
        loginReward = db.prepare('SELECT * FROM login_rewards WHERE day <= ? ORDER BY day DESC LIMIT 1').get(rewardDay);
      }

      // Apply login reward
      if (loginReward) {
        if (loginReward.reward_type === 'gems') {
          db.prepare('UPDATE users SET gems = gems + ? WHERE id = ?').run(loginReward.amount, user.id);
        } else if (loginReward.reward_type === 'crystals') {
          db.prepare('UPDATE users SET crystals = crystals + ? WHERE id = ?').run(loginReward.amount, user.id);
        }
      }

      db.prepare(`
        UPDATE users SET last_login = CURRENT_TIMESTAMP, login_streak = ?, total_login_days = ?
        WHERE id = ?
      `).run(newStreak, newTotalDays, user.id);

      // Check login streak achievements
      const streakAchievements = db.prepare(`
        SELECT a.* FROM achievements a
        WHERE a.requirement_type = 'login_streak' AND a.requirement_value <= ?
        AND a.id NOT IN (SELECT achievement_id FROM user_achievements WHERE user_id = ?)
      `).all(newStreak, user.id);

      for (const ach of streakAchievements) {
        db.prepare('INSERT OR IGNORE INTO user_achievements (user_id, achievement_id) VALUES (?, ?)').run(user.id, ach.id);
        if (ach.reward_gems > 0) {
          db.prepare('UPDATE users SET gems = gems + ? WHERE id = ?').run(ach.reward_gems, user.id);
        }
      }
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });

    const updatedUser = db.prepare('SELECT id, username, email, display_name, gems, crystals, level, player_rank, total_pulls, collection_power, login_streak, total_login_days, avatar_card_id FROM users WHERE id = ?').get(user.id);

    res.json({ token, user: updatedUser, loginReward });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', authenticateToken, (req, res) => {
  const user = db.prepare('SELECT id, username, email, display_name, gems, crystals, level, experience, player_rank, total_pulls, collection_power, login_streak, total_login_days, avatar_card_id, created_at, last_login FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

module.exports = router;
