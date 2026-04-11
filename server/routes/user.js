const express = require('express');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get daily missions
router.get('/missions', authenticateToken, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const userId = req.user.id;

  // Ensure missions exist for today
  const allMissions = db.prepare('SELECT * FROM daily_missions').all();

  for (const mission of allMissions) {
    db.prepare(`
      INSERT OR IGNORE INTO user_daily_missions (user_id, mission_id, current_value, completed, date)
      VALUES (?, ?, 0, 0, ?)
    `).run(userId, mission.id, today);
  }

  const userMissions = db.prepare(`
    SELECT dm.*, udm.current_value, udm.completed, udm.completed_at
    FROM user_daily_missions udm
    JOIN daily_missions dm ON dm.id = udm.mission_id
    WHERE udm.user_id = ? AND udm.date = ?
  `).all(userId, today);

  res.json(userMissions);
});

// Complete a mission (for missions that need manual completion)
router.post('/missions/:missionId/complete', authenticateToken, (req, res) => {
  const { missionId } = req.params;
  const today = new Date().toISOString().split('T')[0];
  const userId = req.user.id;

  const userMission = db.prepare(`
    SELECT udm.*, dm.*
    FROM user_daily_missions udm
    JOIN daily_missions dm ON dm.id = udm.mission_id
    WHERE udm.user_id = ? AND udm.mission_id = ? AND udm.date = ?
  `).get(userId, missionId, today);

  if (!userMission) return res.status(404).json({ error: 'Mission not found' });
  if (userMission.completed) return res.status(400).json({ error: 'Mission already completed' });

  const newValue = userMission.current_value + 1;
  const completed = newValue >= userMission.requirement_value ? 1 : 0;

  db.prepare(`
    UPDATE user_daily_missions
    SET current_value = ?, completed = ?, completed_at = CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE NULL END
    WHERE user_id = ? AND mission_id = ? AND date = ?
  `).run(newValue, completed, completed, userId, missionId, today);

  if (completed) {
    if (userMission.reward_gems > 0) {
      db.prepare('UPDATE users SET gems = gems + ? WHERE id = ?').run(userMission.reward_gems, userId);
      db.prepare(`INSERT INTO user_transactions (user_id, type, amount, currency, description) VALUES (?, 'mission', ?, 'gems', ?)`).run(userId, userMission.reward_gems, `Mission: ${userMission.name}`);
    }
    if (userMission.reward_crystals > 0) {
      db.prepare('UPDATE users SET crystals = crystals + ? WHERE id = ?').run(userMission.reward_crystals, userId);
    }
    if (userMission.reward_exp > 0) {
      db.prepare('UPDATE users SET experience = experience + ? WHERE id = ?').run(userMission.reward_exp, userId);
    }

    // Check "Complete 3 missions" achievement
    const completedToday = db.prepare(`
      SELECT COUNT(*) as count FROM user_daily_missions
      WHERE user_id = ? AND date = ? AND completed = 1
    `).get(userId, today);

    if (completedToday.count >= 3) {
      db.prepare(`
        UPDATE user_daily_missions
        SET current_value = ?, completed = 1, completed_at = CURRENT_TIMESTAMP
        WHERE user_id = ? AND date = ? AND mission_id IN (
          SELECT id FROM daily_missions WHERE mission_type = 'missions_complete'
        ) AND completed = 0
      `).run(completedToday.count, userId, today);
    }
  }

  const updatedUser = db.prepare('SELECT gems, crystals, experience, level FROM users WHERE id = ?').get(userId);

  res.json({ success: true, completed, user: updatedUser });
});

// Mark special missions complete (login, view collection, etc.)
router.post('/missions/track/:type', authenticateToken, (req, res) => {
  const { type } = req.params;
  const today = new Date().toISOString().split('T')[0];
  const userId = req.user.id;

  const missions = db.prepare(`
    SELECT udm.*, dm.*
    FROM user_daily_missions udm
    JOIN daily_missions dm ON dm.id = udm.mission_id
    WHERE udm.user_id = ? AND udm.date = ? AND dm.mission_type = ? AND udm.completed = 0
  `).all(userId, today, type);

  for (const mission of missions) {
    const newValue = mission.current_value + 1;
    const completed = newValue >= mission.requirement_value ? 1 : 0;

    db.prepare(`
      UPDATE user_daily_missions
      SET current_value = ?, completed = ?, completed_at = CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE NULL END
      WHERE user_id = ? AND mission_id = ? AND date = ?
    `).run(newValue, completed, completed, userId, mission.mission_id, today);

    if (completed) {
      if (mission.reward_gems > 0) {
        db.prepare('UPDATE users SET gems = gems + ? WHERE id = ?').run(mission.reward_gems, userId);
      }
      if (mission.reward_crystals > 0) {
        db.prepare('UPDATE users SET crystals = crystals + ? WHERE id = ?').run(mission.reward_crystals, userId);
      }
    }
  }

  res.json({ success: true });
});

// Get achievements
router.get('/achievements', authenticateToken, (req, res) => {
  const userId = req.user.id;

  const all = db.prepare('SELECT * FROM achievements ORDER BY rarity DESC, requirement_value ASC').all();
  const earned = db.prepare('SELECT achievement_id, completed_at FROM user_achievements WHERE user_id = ?').all(userId);

  const earnedMap = {};
  for (const e of earned) {
    earnedMap[e.achievement_id] = e.completed_at;
  }

  const achievements = all.map(a => ({
    ...a,
    earned: !!earnedMap[a.id],
    completed_at: earnedMap[a.id] || null,
  }));

  res.json(achievements);
});

// Get login reward calendar
router.get('/login-calendar', authenticateToken, (req, res) => {
  const userId = req.user.id;
  const user = db.prepare('SELECT login_streak, total_login_days FROM users WHERE id = ?').get(userId);
  const rewards = db.prepare('SELECT * FROM login_rewards ORDER BY day ASC').all();

  const currentDay = ((user.login_streak - 1) % 30) + 1;

  res.json({ rewards, currentDay, streak: user.login_streak, totalDays: user.total_login_days });
});

// Update display name
router.put('/profile', authenticateToken, (req, res) => {
  const { display_name } = req.body;
  if (!display_name || display_name.trim().length < 2) {
    return res.status(400).json({ error: 'Display name must be at least 2 characters' });
  }

  db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(display_name.trim(), req.user.id);
  res.json({ success: true });
});

module.exports = router;
