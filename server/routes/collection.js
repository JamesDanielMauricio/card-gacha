const express = require('express');
const { db } = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get user's card collection
router.get('/', authenticateToken, (req, res) => {
  const { rarity, element, sort = 'power', order = 'desc', page = 1, limit = 30 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let whereClause = 'WHERE uc.user_id = ?';
  const params = [req.user.id];

  if (rarity) {
    whereClause += ' AND c.rarity = ?';
    params.push(rarity);
  }
  if (element) {
    whereClause += ' AND c.element = ?';
    params.push(element);
  }

  const validSorts = { power: 'c.power', rarity: 'c.rarity', name: 'c.name', count: 'uc.count', obtained: 'uc.obtained_at' };
  const sortCol = validSorts[sort] || 'c.power';
  const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

  const cards = db.prepare(`
    SELECT c.*, uc.count, uc.is_favorite, uc.obtained_at
    FROM user_cards uc
    JOIN cards c ON c.id = uc.card_id
    ${whereClause}
    ORDER BY ${sortCol} ${sortOrder}
    LIMIT ? OFFSET ?
  `).all(...params, parseInt(limit), offset);

  const totalResult = db.prepare(`
    SELECT COUNT(*) as count FROM user_cards uc
    JOIN cards c ON c.id = uc.card_id
    ${whereClause}
  `).get(...params);

  // Get rarity summary
  const summary = db.prepare(`
    SELECT c.rarity, COUNT(*) as unique_count, SUM(uc.count) as total_count
    FROM user_cards uc
    JOIN cards c ON c.id = uc.card_id
    WHERE uc.user_id = ?
    GROUP BY c.rarity
  `).all(req.user.id);

  res.json({ cards, total: totalResult.count, page: parseInt(page), limit: parseInt(limit), summary });
});

// Toggle favorite
router.post('/:cardId/favorite', authenticateToken, (req, res) => {
  const { cardId } = req.params;

  const card = db.prepare('SELECT * FROM user_cards WHERE user_id = ? AND card_id = ?').get(req.user.id, cardId);
  if (!card) return res.status(404).json({ error: 'Card not in collection' });

  const newFav = card.is_favorite ? 0 : 1;
  db.prepare('UPDATE user_cards SET is_favorite = ? WHERE user_id = ? AND card_id = ?').run(newFav, req.user.id, cardId);

  res.json({ is_favorite: newFav });
});

// Set avatar card
router.post('/:cardId/avatar', authenticateToken, (req, res) => {
  const { cardId } = req.params;

  const card = db.prepare('SELECT * FROM user_cards WHERE user_id = ? AND card_id = ?').get(req.user.id, cardId);
  if (!card) return res.status(404).json({ error: 'Card not in collection' });

  db.prepare('UPDATE users SET avatar_card_id = ? WHERE id = ?').run(cardId, req.user.id);

  res.json({ success: true });
});

// Get all cards (for pokedex/gallery view)
router.get('/all', authenticateToken, (req, res) => {
  const allCards = db.prepare('SELECT * FROM cards ORDER BY rarity DESC, power DESC').all();
  const userCards = db.prepare('SELECT card_id, count FROM user_cards WHERE user_id = ?').all(req.user.id);

  const ownedMap = {};
  for (const uc of userCards) {
    ownedMap[uc.card_id] = uc.count;
  }

  const cards = allCards.map(card => ({
    ...card,
    owned: ownedMap[card.id] ? true : false,
    owned_count: ownedMap[card.id] || 0,
  }));

  res.json(cards);
});

module.exports = router;
