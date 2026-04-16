import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../hooks/useStore';
import toast from 'react-hot-toast';
import CardDisplay, { CardDetailModal } from '../components/CardDisplay';

const RARITIES = ['All', 'UR', 'SSR', 'SR', 'R', 'N'];
const ELEMENTS = ['All', 'Fire', 'Water', 'Wind', 'Earth', 'Thunder', 'Light', 'Dark'];

export default function CollectionPage() {
  const [mode, setMode] = useState('owned'); // owned, all
  const [cards, setCards] = useState([]);
  const [allCards, setAllCards] = useState([]);
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCard, setSelectedCard] = useState(null);
  const [filter, setFilter] = useState({ rarity: 'All', element: 'All', sort: 'power', order: 'desc' });

  useEffect(() => {
    fetchCards();
    api.post('/user/missions/track/view_collection').catch(() => {});
  }, [filter]);

  useEffect(() => {
    if (mode === 'all') fetchAllCards();
  }, [mode]);

  const fetchCards = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.rarity !== 'All') params.rarity = filter.rarity;
      if (filter.element !== 'All') params.element = filter.element;
      params.sort = filter.sort;
      params.order = filter.order;

      const res = await api.get('/collection', { params });
      setCards(res.data.cards);
      setSummary(res.data.summary);
    } catch (err) {
      toast.error('Failed to load collection');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllCards = async () => {
    setLoading(true);
    try {
      const res = await api.get('/collection/all');
      setAllCards(res.data);
    } catch (err) {} finally {
      setLoading(false);
    }
  };

  const toggleFavorite = async (cardId) => {
    try {
      await api.post(`/collection/${cardId}/favorite`);
      setCards(prev => prev.map(c =>
        c.id === cardId ? { ...c, is_favorite: c.is_favorite ? 0 : 1 } : c
      ));
    } catch (err) {
      toast.error('Failed to update favorite');
    }
  };

  const setAvatar = async (cardId) => {
    try {
      await api.post(`/collection/${cardId}/avatar`);
      toast.success('Avatar updated!');
    } catch (err) {}
  };

  const totalPower = cards.reduce((sum, c) => sum + c.power * c.count, 0);
  const totalCards = cards.reduce((sum, c) => sum + c.count, 0);

  const displayedCards = mode === 'all'
    ? allCards.filter(c => (filter.rarity === 'All' || c.rarity === filter.rarity) && (filter.element === 'All' || c.element === filter.element))
    : cards;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-black gradient-text-purple">Collection</h1>
        <p className="text-gray-400 text-sm">Card Collection</p>
      </div>

      {/* Mode toggle */}
      <div className="flex rounded-xl overflow-hidden border border-purple-800/40">
        {[
          { key: 'owned', label: 'Owned Cards', icon: '🃏' },
          { key: 'all', label: 'All Cards', icon: '📚' },
        ].map(m => (
          <button
            key={m.key}
            onClick={() => setMode(m.key)}
            className={`flex-1 py-2.5 text-sm font-bold transition-all flex items-center justify-center gap-1 ${
              mode === m.key ? 'bg-purple-700 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span>{m.icon}</span>
            <span>{m.label}</span>
          </button>
        ))}
      </div>

      {/* Summary stats */}
      {mode === 'owned' && (
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: 'Total', value: totalCards, icon: '🃏' },
            { label: 'Types', value: cards.length, icon: '📚' },
            { label: 'Power', value: totalPower.toLocaleString(), icon: '⚔' },
            { label: 'UR Count', value: summary.find(s => s.rarity === 'UR')?.unique_count || 0, icon: '⭐' },
          ].map(s => (
            <div key={s.label} className="bg-black/30 border border-white/10 rounded-xl p-2 text-center">
              <div className="text-lg">{s.icon}</div>
              <div className="font-black text-white text-sm">{s.value}</div>
              <div className="text-[10px] text-gray-400">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Rarity summary */}
      {mode === 'owned' && summary.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {['UR', 'SSR', 'SR', 'R', 'N'].map(rarity => {
            const s = summary.find(s => s.rarity === rarity);
            if (!s) return null;
            return (
              <div key={rarity}
                className={`flex-shrink-0 rounded-lg px-3 py-1.5 text-center border border-rarity-${rarity.toLowerCase()} bg-black/30`}>
                <div className={`font-black text-xs rarity-${rarity}`}>{rarity}</div>
                <div className="text-white text-xs font-bold">{s.unique_count}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Filters */}
      <div className="space-y-2">
        {/* Rarity filter */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {RARITIES.map(r => (
            <button
              key={r}
              onClick={() => setFilter(f => ({ ...f, rarity: r }))}
              className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-full border font-bold transition-all ${
                filter.rarity === r
                  ? r === 'All' ? 'border-purple-500 bg-purple-500/20 text-purple-300' : `border-rarity-${r.toLowerCase()} bg-black/40 rarity-${r}`
                  : 'border-gray-700 text-gray-400'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Element filter */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {ELEMENTS.map(e => (
            <button
              key={e}
              onClick={() => setFilter(f => ({ ...f, element: e }))}
              className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-full border font-bold transition-all ${
                filter.element === e ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300' : 'border-gray-700 text-gray-400'
              }`}
            >
              {e}
            </button>
          ))}
        </div>

        {/* Sort */}
        <div className="flex gap-2 items-center text-xs">
          <span className="text-gray-400">Sort:</span>
          {[
            { key: 'power', label: 'Power' },
            { key: 'rarity', label: 'Rarity' },
            { key: 'name', label: 'Name' },
          ].map(s => (
            <button
              key={s.key}
              onClick={() => setFilter(f => ({ ...f, sort: s.key, order: f.sort === s.key && f.order === 'desc' ? 'asc' : 'desc' }))}
              className={`px-2 py-1 rounded-lg border transition-all ${
                filter.sort === s.key ? 'border-purple-500 text-purple-300' : 'border-gray-700 text-gray-400'
              }`}
            >
              {s.label} {filter.sort === s.key ? (filter.order === 'desc' ? '↓' : '↑') : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Cards grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="spinner" />
        </div>
      ) : displayedCards.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <div className="text-5xl mb-3">🃏</div>
          <p>{mode === 'owned' ? 'No cards yet. Try pulling the Gacha!' : 'No cards found'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
          {displayedCards.map((card, i) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.02 }}
              className="relative group"
            >
              <CardDisplay
                card={card}
                size="md"
                showDetails
                owned={mode === 'owned' || card.owned}
                onClick={() => setSelectedCard(card)}
              />

              {/* Count badge */}
              {mode === 'owned' && card.count > 1 && (
                <div className="absolute top-1 right-1 bg-indigo-600 rounded-full w-5 h-5 flex items-center justify-center text-[10px] font-bold text-white border border-indigo-400">
                  {card.count > 9 ? '9+' : card.count}
                </div>
              )}

              {/* Not owned overlay */}
              {mode === 'all' && !card.owned && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-black/60 rounded-lg px-2 py-1 text-[9px] text-gray-400">Not Owned</div>
                </div>
              )}

              {/* Favorite button */}
              {mode === 'owned' && (
                <button
                  onClick={e => { e.stopPropagation(); toggleFavorite(card.id); }}
                  className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity text-base"
                >
                  {card.is_favorite ? '❤️' : '🤍'}
                </button>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Card detail modal */}
      {selectedCard && (
        <CardDetailModal
          card={selectedCard}
          onClose={() => setSelectedCard(null)}
        />
      )}
    </div>
  );
}
