import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore, api } from '../hooks/useStore';
import toast from 'react-hot-toast';
import CardDisplay, { CardDetailModal } from '../components/CardDisplay';

const RARITY_ORDER = { UR: 5, SSR: 4, SR: 3, R: 2, N: 1 };

export default function GachaPage() {
  const { user, refreshUser } = useStore();
  const [banners, setBanners] = useState([]);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [pulling, setPulling] = useState(false);
  const [pullResults, setPullResults] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const [revealIndex, setRevealIndex] = useState(-1);
  const [selectedCard, setSelectedCard] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const audioRef = useRef(null);

  useEffect(() => {
    fetchBanners();
    fetchStats();
    api.post('/user/missions/track/view_collection').catch(() => {});
  }, []);

  const fetchBanners = async () => {
    try {
      const res = await api.get('/gacha/banners');
      setBanners(res.data);
      if (res.data.length > 0) setSelectedBanner(res.data[0]);
    } catch (err) {
      toast.error('Failed to load banners');
    }
  };

  const fetchStats = async () => {
    try {
      const res = await api.get('/gacha/stats');
      setStats(res.data);
    } catch (err) {}
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get('/gacha/history');
      setHistory(res.data.history);
    } catch (err) {}
  };

  const handlePull = async (type) => {
    if (!selectedBanner || pulling) return;

    const cost = type === 'single' ? selectedBanner.cost_single : selectedBanner.cost_ten;
    const currency = selectedBanner.currency_type === 'gems' ? user?.gems : user?.crystals;
    const icon = selectedBanner.currency_type === 'gems' ? '💎' : '🔮';

    if (!currency || currency < cost) {
      toast.error(`Not enough ${icon}! (Required: ${cost})`);
      return;
    }

    setPulling(true);
    setPullResults(null);
    setRevealIndex(-1);

    try {
      const endpoint = type === 'single' ? '/gacha/pull/single' : '/gacha/pull/ten';
      const res = await api.post(endpoint, { banner_id: selectedBanner.id });

      // Sort results by rarity (best last for reveal)
      const sortedCards = [...res.data.cards].sort((a, b) =>
        (RARITY_ORDER[a.rarity] || 0) - (RARITY_ORDER[b.rarity] || 0)
      );

      setPullResults({ ...res.data, cards: sortedCards });
      setShowResults(true);

      // Update user data
      if (res.data.user) {
        const { refreshUser } = useStore.getState();
        refreshUser();
      }

      // Reveal cards one by one
      for (let i = 0; i < sortedCards.length; i++) {
        await new Promise(r => setTimeout(r, type === 'single' ? 800 : 300));
        setRevealIndex(i);
      }

      // Check for achievements
      if (res.data.achievements?.length > 0) {
        for (const ach of res.data.achievements) {
          toast(`🏆 Achievement Unlocked: ${ach.name}! +${ach.reward_gems} 💎`, { duration: 4000 });
        }
      }

      fetchStats();
      fetchBanners();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Gacha pull failed');
    } finally {
      setPulling(false);
    }
  };

  const closePullResults = () => {
    setShowResults(false);
    setPullResults(null);
    setRevealIndex(-1);
    refreshUser();
  };

  const highestRarity = pullResults?.cards?.reduce((best, card) =>
    (RARITY_ORDER[card.rarity] || 0) > (RARITY_ORDER[best?.rarity] || 0) ? card : best, null);

  const getResultBg = () => {
    if (!highestRarity) return 'from-purple-950 to-indigo-950';
    switch (highestRarity.rarity) {
      case 'UR': return 'from-amber-950 to-yellow-950';
      case 'SSR': return 'from-purple-950 to-violet-950';
      case 'SR': return 'from-blue-950 to-indigo-950';
      default: return 'from-gray-950 to-slate-950';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="text-center">
        <h1 className="text-3xl font-black gradient-text-gold">Gacha</h1>
        <p className="text-gray-400 text-sm">Gacha Summon</p>
      </div>

      {/* Banner selector */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {banners.map(banner => (
          <button
            key={banner.id}
            onClick={() => setSelectedBanner(banner)}
            className={`flex-shrink-0 rounded-xl px-4 py-2 text-sm font-bold border transition-all ${
              selectedBanner?.id === banner.id
                ? 'border-purple-500 text-white'
                : 'border-gray-700 text-gray-400 hover:border-gray-500'
            }`}
            style={selectedBanner?.id === banner.id ? {
              background: `linear-gradient(135deg, ${banner.image_color}33, ${banner.image_color}11)`
            } : { background: 'rgba(0,0,0,0.3)' }}
          >
            {banner.banner_type === 'limited' && <span className="mr-1">⚡</span>}
            {banner.name}
          </button>
        ))}
      </div>

      {/* Selected banner */}
      {selectedBanner && (
        <motion.div
          key={selectedBanner.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl overflow-hidden border border-purple-800/40"
        >
          {/* Banner header */}
          <div
            className="relative p-6"
            style={{ background: `linear-gradient(135deg, ${selectedBanner.image_color}33, ${selectedBanner.image_color}11, #0f0a1e)` }}
          >
            <div className="absolute inset-0 opacity-20"
              style={{ background: `radial-gradient(circle at 70% 50%, ${selectedBanner.image_color}, transparent 60%)` }} />

            <div className="relative z-10">
              <div className="flex items-start justify-between">
                <div>
                  {selectedBanner.banner_type === 'limited' && (
                    <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded-full font-bold mb-2 inline-block">LIMITED</span>
                  )}
                  {selectedBanner.banner_type === 'beginner' && (
                    <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded-full font-bold mb-2 inline-block">BEGINNER</span>
                  )}
                  <h2 className="text-xl font-black text-white">{selectedBanner.name}</h2>
                  <p className="text-sm text-gray-300">{selectedBanner.name}</p>
                  <p className="text-xs text-gray-400 mt-1">{selectedBanner.description}</p>
                </div>
                <div className="text-5xl">
                  {selectedBanner.banner_type === 'limited' ? '⚡' :
                   selectedBanner.banner_type === 'beginner' ? '🌟' : '🎴'}
                </div>
              </div>
            </div>
          </div>

          {/* Rate up cards */}
          {selectedBanner.rate_up_cards?.length > 0 && (
            <div className="px-4 py-3 border-t border-white/10">
              <p className="text-xs text-gray-400 mb-2">⚡ Rate-up Cards</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {selectedBanner.rate_up_cards.map(card => (
                  <CardDisplay key={card.id} card={card} size="sm" showDetails onClick={() => setSelectedCard(card)} />
                ))}
              </div>
            </div>
          )}

          {/* Pity info */}
          <div className="px-4 py-3 border-t border-white/10 bg-black/20">
            <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
              <span>Pity Counter</span>
              <span className="text-purple-300 font-bold">
                {selectedBanner.pity?.pity_count || 0} / {selectedBanner.pity_hard}
              </span>
            </div>
            <div className="h-2 bg-black/40 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${((selectedBanner.pity?.pity_count || 0) / selectedBanner.pity_hard) * 100}%`,
                  background: 'linear-gradient(90deg, #7c3aed, #ec4899, #fbbf24)',
                }}
              />
            </div>
            <p className="text-[10px] text-gray-500 mt-1">
              Soft Pity: {selectedBanner.pity_soft} pulls | Hard Pity: {selectedBanner.pity_hard} pulls guaranteed
            </p>
          </div>

          {/* Pull buttons */}
          <div className="p-4 border-t border-white/10 space-y-3">
            {/* Single pull */}
            <button
              onClick={() => handlePull('single')}
              disabled={pulling}
              className="w-full py-4 rounded-xl font-black text-white text-base transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
            >
              {pulling ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="spinner w-5 h-5" />
                  Pulling...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <span>🎴</span>
                  Pull x1
                  <span className="text-sm font-normal opacity-70">
                    ({selectedBanner.cost_single} {selectedBanner.currency_type === 'gems' ? '💎' : '🔮'})
                  </span>
                </span>
              )}
            </button>

            {/* 10x pull */}
            <button
              onClick={() => handlePull('ten')}
              disabled={pulling}
              className="w-full py-4 rounded-xl font-black text-white text-base transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 relative overflow-hidden"
              style={{ background: 'linear-gradient(135deg, #92400e, #b45309, #d97706)' }}
            >
              {pulling ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="spinner w-5 h-5" />
                  Pulling...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <span>🎰</span>
                  Pull x10
                  <span className="text-sm font-normal opacity-70">
                    ({selectedBanner.cost_ten} {selectedBanner.currency_type === 'gems' ? '💎' : '🔮'})
                  </span>
                  <span className="ml-1 text-xs bg-red-600 px-1.5 py-0.5 rounded-full">SR Guaranteed!</span>
                </span>
              )}
            </button>
          </div>

          {/* Rates table */}
          <div className="px-4 py-3 border-t border-white/10 bg-black/20">
            <p className="text-xs text-gray-400 mb-2">📊 Rates</p>
            <div className="grid grid-cols-5 gap-1">
              {[
                { rarity: 'UR', rate: '3%', color: 'text-yellow-400' },
                { rarity: 'SSR', rate: '7%', color: 'text-purple-400' },
                { rarity: 'SR', rate: '20%', color: 'text-blue-400' },
                { rarity: 'R', rate: '30%', color: 'text-green-400' },
                { rarity: 'N', rate: '40%', color: 'text-gray-400' },
              ].map(r => (
                <div key={r.rarity} className="text-center bg-black/30 rounded-lg p-2">
                  <div className={`font-black text-xs ${r.color}`}>{r.rarity}</div>
                  <div className="text-[10px] text-gray-400">{r.rate}</div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* My stats */}
      {stats && stats.total_pulls > 0 && (
        <div className="rounded-xl border border-white/10 p-4 bg-black/20">
          <h3 className="text-sm font-bold text-gray-400 mb-3">📊 My Stats</h3>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-black/30 rounded-lg p-2">
              <div className="text-lg font-black text-white">{stats.total_pulls}</div>
              <div className="text-[10px] text-gray-400">Total Pulls</div>
            </div>
            <div className="bg-black/30 rounded-lg p-2">
              <div className="text-lg font-black text-purple-400">{stats.luck_rates?.ssr_rate || 0}%</div>
              <div className="text-[10px] text-gray-400">SSR Rate</div>
            </div>
          </div>
        </div>
      )}

      {/* History button */}
      <button
        onClick={() => { setShowHistory(!showHistory); if (!showHistory) fetchHistory(); }}
        className="w-full py-3 rounded-xl border border-white/10 text-gray-400 text-sm hover:border-purple-600/40 hover:text-white transition-colors"
      >
        📜 Pull History
      </button>

      {showHistory && history.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-black/20 overflow-hidden">
          <div className="p-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-gray-300">Recent Pull History</h3>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {history.map(h => (
              <div key={h.id} className="flex items-center gap-3 px-3 py-2 border-b border-white/5">
                <div className={`text-xs font-bold px-2 py-0.5 rounded rarity-${h.rarity}`}
                  style={{ background: `${h.image_color}33` }}>
                  {h.rarity}
                </div>
                <div className="flex-1">
                  <div className="text-sm text-white">{h.name}</div>
                  <div className="text-[10px] text-gray-500">{h.banner_name}</div>
                </div>
                <div className="text-[10px] text-gray-500">
                  {new Date(h.timestamp).toLocaleDateString('en-US')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pull results overlay */}
      <AnimatePresence>
        {showResults && pullResults && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4"
            style={{ background: `linear-gradient(135deg, ${getResultBg().replace('from-', '').replace(' to-', ', ')})` }}
          >
            {/* Background effects */}
            <div className="absolute inset-0 overflow-hidden">
              {highestRarity?.rarity === 'UR' && (
                <>
                  {[...Array(20)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute text-yellow-400 opacity-30 animate-float"
                      style={{
                        left: Math.random() * 100 + '%',
                        top: Math.random() * 100 + '%',
                        fontSize: Math.random() * 20 + 10 + 'px',
                        animationDelay: Math.random() * 2 + 's',
                      }}
                    >⭐</div>
                  ))}
                </>
              )}
            </div>

            {/* Results header */}
            <div className="relative z-10 text-center mb-6">
              {highestRarity?.rarity === 'UR' && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="text-5xl mb-2 animate-bounce"
                >🌟</motion.div>
              )}
              {highestRarity?.rarity === 'SSR' && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-4xl mb-2">✨</motion.div>
              )}
              <h2 className={`text-2xl font-black ${
                highestRarity?.rarity === 'UR' ? 'gradient-text-gold' :
                highestRarity?.rarity === 'SSR' ? 'gradient-text-purple' : 'text-white'
              }`}>
                {highestRarity?.rarity === 'UR' ? 'Ultra Rare!!!' :
                 highestRarity?.rarity === 'SSR' ? 'SSR Obtained!!' :
                 highestRarity?.rarity === 'SR' ? 'SR Obtained!' : 'Results'}
              </h2>
            </div>

            {/* Cards display */}
            <div className="relative z-10 flex flex-wrap justify-center gap-3 mb-6 max-w-lg">
              {pullResults.cards.map((card, index) => (
                <AnimatePresence key={index}>
                  {index <= revealIndex && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.3, rotateY: 180 }}
                      animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                      transition={{ type: 'spring', stiffness: 200, delay: 0.05 }}
                      onClick={() => setSelectedCard(card)}
                    >
                      <CardDisplay
                        card={card}
                        size={pullResults.cards.length === 1 ? 'xl' : 'md'}
                        showDetails
                      />
                      {card.pity_triggered && (
                        <div className="text-[9px] text-center text-yellow-400 mt-0.5">Pity!</div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              ))}
            </div>

            {/* Summary line for 10x */}
            {pullResults.cards.length > 1 && revealIndex >= pullResults.cards.length - 1 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative z-10 flex gap-2 mb-4 text-xs"
              >
                {Object.entries(
                  pullResults.cards.reduce((acc, c) => {
                    acc[c.rarity] = (acc[c.rarity] || 0) + 1;
                    return acc;
                  }, {})
                ).sort((a, b) => (RARITY_ORDER[b[0]] || 0) - (RARITY_ORDER[a[0]] || 0))
                  .map(([rarity, count]) => (
                    <span key={rarity} className={`rarity-${rarity} bg-black/40 px-2 py-1 rounded-full`}>
                      {rarity} × {count}
                    </span>
                  ))
                }
              </motion.div>
            )}

            {/* Close button */}
            {revealIndex >= pullResults.cards.length - 1 && (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={closePullResults}
                className="relative z-10 px-8 py-3 rounded-xl font-black text-white"
                style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}
              >
                Close
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Card detail modal */}
      {selectedCard && (
        <CardDetailModal card={selectedCard} onClose={() => setSelectedCard(null)} />
      )}
    </div>
  );
}
