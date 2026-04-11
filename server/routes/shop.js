const express = require('express');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get shop items
router.get('/', authenticateToken, (req, res) => {
  const items = db.prepare('SELECT * FROM shop_items ORDER BY is_featured DESC, price_usd ASC').all();
  res.json(items);
});

// Simulate purchase (in real app this would connect to payment processor)
router.post('/purchase', authenticateToken, (req, res) => {
  const { item_id } = req.body;

  const item = db.prepare('SELECT * FROM shop_items WHERE id = ?').get(item_id);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  // In production: verify payment with Stripe/App Store/Google Play
  // For demo: simulate successful purchase

  const userId = req.user.id;
  const totalAmount = item.amount + item.bonus_amount;

  let updateField;
  switch (item.item_type) {
    case 'gems':
      updateField = 'gems';
      db.prepare('UPDATE users SET gems = gems + ? WHERE id = ?').run(totalAmount, userId);
      break;
    case 'crystals':
      updateField = 'crystals';
      db.prepare('UPDATE users SET crystals = crystals + ? WHERE id = ?').run(totalAmount, userId);
      break;
    case 'ticket_single':
      // Add to inventory (simplified: just give gems equivalent)
      db.prepare('UPDATE users SET gems = gems + 160 WHERE id = ?').run(userId);
      updateField = 'gems (ticket)';
      break;
    case 'ticket_ten':
      db.prepare('UPDATE users SET gems = gems + 1500 WHERE id = ?').run(userId);
      updateField = 'gems (10x ticket)';
      break;
    case 'ticket_ssr':
      db.prepare('UPDATE users SET gems = gems + 500 WHERE id = ?').run(userId);
      updateField = 'gems (SSR ticket)';
      break;
    case 'monthly_pass':
      // Add 30 days of 60 gems/day = 1800 + 300 crystals bonus
      db.prepare('UPDATE users SET gems = gems + 1800, crystals = crystals + 300 WHERE id = ?').run(userId);
      updateField = 'monthly pass';
      break;
    default:
      return res.status(400).json({ error: 'Unknown item type' });
  }

  db.prepare(`INSERT INTO user_transactions (user_id, type, amount, currency, description) VALUES (?, 'purchase', ?, ?, ?)`).run(userId, totalAmount, item.item_type, `Purchased: ${item.name}`);

  const updatedUser = db.prepare('SELECT gems, crystals FROM users WHERE id = ?').get(userId);

  res.json({
    success: true,
    message: `Successfully purchased ${item.name}!`,
    item,
    user: updatedUser,
  });
});

// Get transaction history
router.get('/transactions', authenticateToken, (req, res) => {
  const transactions = db.prepare(`
    SELECT * FROM user_transactions
    WHERE user_id = ?
    ORDER BY timestamp DESC
    LIMIT 50
  `).all(req.user.id);

  res.json(transactions);
});

module.exports = router;
