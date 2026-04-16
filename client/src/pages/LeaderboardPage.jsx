import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { api } from '../hooks/useStore';
import { useStore } from '../hooks/useStore';
import toast from 'react-hot-toast';

const CATEGORY_LABELS = {
  power: { label: 'Power', icon: '⚔', sub: 'Collection Power' },
  pulls: { label: 'Pulls', icon: '🎰', sub: 'Total Pulls' },
  level: { label: 'Level', icon: '⭐', sub: 'Level' },
  cards: { label: 'Cards', icon: '🃏', sub: 'Unique Cards' },
};

const RANK_ICONS = ['🥇', '🥈', '🥉'];

export default function LeaderboardPage() {
  const { user } = useStore();
  const [category, setCategory] = useState('power');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [profileData, setProfileData] = useState(null);

  useEffect(() => {
    fetchLeaderboard();
    api.post('/user/missions/track/view_leaderboard').catch(() => {});
  }, [category]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/leaderboard', { params: { category } });
      setData(res.data);
    } catch (err) {
      toast.error('Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  };

  const fetchProfile = async (userId) => {
    try {
      const res = await api.get(`/leaderboard/profile/${userId}`);
      setProfileData(res.data);
      setSelectedUser(userId);
    } catch (err) {}
  };

  const getCategoryValue = (player) => {
    switch (category) {
      case 'power': return player.collection_power?.toLocaleString() || '0';
      case 'pulls': return player.total_pulls?.toLocaleString() || '0';
      case 'level': return `Lv.${player.level || 1}`;
      case 'cards': return `${player.unique_cards || 0} Cards`;
      default: return '0';
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-black gradient-text-gold">Leaderboard</h1>
        <p className="text-gray-400 text-sm">Leaderboard</p>
      </div>

      {/* My rank card */}
      {data && (
        <div className="rounded-2xl p-4 border border-yellow-700/40"
          style={{ background: 'linear-gradient(135deg, #78350f33, #92400e11)' }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400">Your Rank</p>
              <div className="flex items-center gap-2">
                <span className="text-3xl font-black text-yellow-400">#{data.myRank}</span>
                <span className="text-sm text-gray-400">/ All Players</span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400">{CATEGORY_LABELS[category].label}</p>
              <p className="text-lg font-black text-white">
                {getCategoryValue(data.leaderboard.find(u => u.id === user?.id) || user || {})}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Category selector */}
      <div className="grid grid-cols-4 gap-2">
        {Object.entries(CATEGORY_LABELS).map(([key, val]) => (
          <button
            key={key}
            onClick={() => setCategory(key)}
            className={`rounded-xl p-2.5 text-center border transition-all ${
              category === key
                ? 'border-yellow-500 bg-yellow-900/30 text-yellow-300'
                : 'border-white/10 text-gray-400 hover:border-white/20 hover:text-gray-300'
            }`}
          >
            <div className="text-xl">{val.icon}</div>
            <div className="text-[10px] font-bold mt-1">{val.label}</div>
          </button>
        ))}
      </div>

      {/* Top 3 podium */}
      {!loading && data?.leaderboard.length >= 3 && (
        <div className="flex items-end justify-center gap-3 py-4">
          {/* 2nd */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-full border-2 border-gray-400 flex items-center justify-center text-3xl bg-gray-800/50 mb-2">
              {data.leaderboard[1].avatar_color
                ? <div style={{ background: data.leaderboard[1].avatar_color, borderRadius: '50%', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>👤</div>
                : '👤'}
            </div>
            <div className="text-2xl">🥈</div>
            <div className="text-xs text-gray-300 font-bold text-center max-w-16 truncate">{data.leaderboard[1].display_name}</div>
            <div className="text-[10px] text-gray-500">{getCategoryValue(data.leaderboard[1])}</div>
            <div className="h-16 w-20 rounded-t-lg bg-gray-600/40 border border-gray-600/60 mt-1 flex items-center justify-center">
              <span className="text-gray-400 font-black">2</span>
            </div>
          </motion.div>

          {/* 1st */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0 }}
            className="flex flex-col items-center"
          >
            <div className="w-20 h-20 rounded-full border-2 border-yellow-400 flex items-center justify-center text-3xl bg-yellow-900/30 mb-2 glow-gold">
              👤
            </div>
            <div className="text-3xl">🥇</div>
            <div className="text-sm text-yellow-300 font-bold text-center max-w-20 truncate">{data.leaderboard[0].display_name}</div>
            <div className="text-xs text-yellow-400 font-bold">{getCategoryValue(data.leaderboard[0])}</div>
            <div className="h-24 w-24 rounded-t-lg bg-yellow-800/30 border border-yellow-700/60 mt-1 flex items-center justify-center">
              <span className="text-yellow-400 font-black text-xl">1</span>
            </div>
          </motion.div>

          {/* 3rd */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col items-center"
          >
            <div className="w-14 h-14 rounded-full border-2 border-amber-600 flex items-center justify-center text-2xl bg-amber-900/30 mb-2">
              👤
            </div>
            <div className="text-2xl">🥉</div>
            <div className="text-xs text-amber-300 font-bold text-center max-w-14 truncate">{data.leaderboard[2].display_name}</div>
            <div className="text-[10px] text-gray-500">{getCategoryValue(data.leaderboard[2])}</div>
            <div className="h-12 w-18 rounded-t-lg bg-amber-900/20 border border-amber-800/50 mt-1 flex items-center justify-center">
              <span className="text-amber-600 font-black">3</span>
            </div>
          </motion.div>
        </div>
      )}

      {/* Full rankings list */}
      {loading ? (
        <div className="flex justify-center py-8">
          <div className="spinner" />
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 overflow-hidden">
          <div className="bg-black/40 px-4 py-2 border-b border-white/10 flex text-xs text-gray-400 font-bold">
            <div className="w-10">Rank</div>
            <div className="flex-1">Player</div>
            <div className="w-24 text-right">{CATEGORY_LABELS[category].label}</div>
          </div>

          <div className="divide-y divide-white/5">
            {data?.leaderboard.map((player, index) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                onClick={() => fetchProfile(player.id)}
                className={`flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-white/5 transition-colors ${
                  player.id === user?.id ? 'bg-purple-900/20 border-l-2 border-purple-500' : ''
                }`}
              >
                {/* Rank number */}
                <div className="w-8 text-center">
                  {index < 3
                    ? <span className="text-lg">{RANK_ICONS[index]}</span>
                    : <span className="text-sm font-bold text-gray-500">#{index + 1}</span>
                  }
                </div>

                {/* Avatar */}
                <div
                  className="w-9 h-9 rounded-full border flex items-center justify-center text-sm flex-shrink-0"
                  style={{
                    background: player.avatar_color ? `${player.avatar_color}33` : '#1f2937',
                    borderColor: player.avatar_color || '#374151'
                  }}
                >
                  {player.avatar_rarity ? (
                    <span className={`rarity-${player.avatar_rarity}`}>
                      {player.avatar_rarity === 'UR' ? '⭐' : player.avatar_rarity === 'SSR' ? '✨' : '🃏'}
                    </span>
                  ) : '👤'}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white truncate">{player.display_name}</span>
                    {player.id === user?.id && <span className="text-[9px] text-purple-400 bg-purple-900/30 px-1 rounded">YOU</span>}
                  </div>
                  <div className="text-[10px] text-gray-500">{player.player_rank} • Lv.{player.level}</div>
                </div>

                {/* Value */}
                <div className="text-right">
                  <div className="text-sm font-black text-white">{getCategoryValue(player)}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Player profile modal */}
      {selectedUser && profileData && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" onClick={() => { setSelectedUser(null); setProfileData(null); }}>
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative w-full max-w-md rounded-2xl border border-purple-800/40 overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #1a0f2e, #0f0a1e)' }}
            onClick={e => e.stopPropagation()}
          >
            <button onClick={() => { setSelectedUser(null); setProfileData(null); }} className="absolute top-3 right-3 text-gray-400 hover:text-white">✕</button>

            {/* Profile header */}
            <div className="p-6 border-b border-white/10">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-purple-900/40 border-2 border-purple-500 flex items-center justify-center text-3xl">
                  👤
                </div>
                <div>
                  <h3 className="font-black text-white text-lg">{profileData.user.display_name}</h3>
                  <div className="text-sm text-purple-300">{profileData.user.player_rank}</div>
                  <div className="text-xs text-gray-400">Lv.{profileData.user.level} • {profileData.user.unique_cards} Cards</div>
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 p-4 border-b border-white/10">
              {[
                { label: 'Power', value: profileData.user.collection_power?.toLocaleString() },
                { label: 'Total Pulls', value: profileData.user.total_pulls?.toLocaleString() },
                { label: 'Login Streak', value: profileData.user.login_streak + ' days' },
              ].map(s => (
                <div key={s.label} className="bg-black/30 rounded-xl p-3 text-center">
                  <div className="font-black text-white text-sm">{s.value}</div>
                  <div className="text-[10px] text-gray-400">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Rarity breakdown */}
            <div className="p-4 border-b border-white/10">
              <p className="text-xs text-gray-400 mb-2">Rarity Holdings</p>
              <div className="flex gap-2">
                {profileData.rarity_breakdown.map(r => (
                  <div key={r.rarity} className={`flex-1 text-center bg-black/30 rounded-lg p-2`}>
                    <div className={`font-black text-xs rarity-${r.rarity}`}>{r.rarity}</div>
                    <div className="text-white text-xs font-bold">{r.count}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Achievements */}
            {profileData.achievements.length > 0 && (
              <div className="p-4">
                <p className="text-xs text-gray-400 mb-2">Recent Achievements</p>
                <div className="flex flex-wrap gap-1.5">
                  {profileData.achievements.slice(0, 8).map(a => (
                    <div key={a.id} className="flex items-center gap-1 bg-black/30 rounded-full px-2 py-1 text-[10px] border border-white/10" title={a.description}>
                      <span>{a.icon}</span>
                      <span className="text-gray-300">{a.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}
