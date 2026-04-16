import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useStore, api } from '../hooks/useStore';
import toast from 'react-hot-toast';
import { CardDetailModal } from '../components/CardDisplay';

export default function ProfilePage() {
  const { user, refreshUser } = useStore();
  const [profile, setProfile] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState('');
  const [selectedCard, setSelectedCard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    try {
      const res = await api.get(`/leaderboard/profile/${user.id}`);
      setProfile(res.data);
    } catch (err) {} finally {
      setLoading(false);
    }
  };

  const handleUpdateName = async () => {
    if (!newName.trim()) return;
    try {
      await api.put('/user/profile', { display_name: newName });
      toast.success('Display name updated!');
      refreshUser();
      setEditingName(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'An error occurred');
    }
  };

  const expPercent = user
    ? Math.min(100, Math.floor((user.experience / Math.floor(100 * Math.pow(user.level, 1.5))) * 100))
    : 0;

  const RANK_COLORS = {
    Legend: '#fbbf24',
    'Grand Master': '#c084fc',
    Master: '#60a5fa',
    Expert: '#34d399',
    Advanced: '#fb923c',
    Intermediate: '#94a3b8',
    Apprentice: '#71717a',
    Novice: '#6b7280',
  };

  const rankColor = RANK_COLORS[user?.player_rank] || '#6b7280';

  return (
    <div className="space-y-4 max-w-lg mx-auto">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-black text-white">Profile</h1>
        <p className="text-gray-400 text-sm">Profile</p>
      </div>

      {/* Profile card */}
      <div className="rounded-2xl border border-purple-800/40 overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #1a0f2e, #0f0a1e)' }}>

        {/* Banner */}
        <div className="h-20 relative" style={{ background: `linear-gradient(135deg, ${rankColor}33, #1a0f2e)` }}>
          <div className="absolute inset-0 opacity-20 stars-bg" />
        </div>

        {/* Avatar */}
        <div className="relative px-6 pb-6">
          <div className="flex items-end gap-4 -mt-10">
            <div
              className="w-20 h-20 rounded-2xl border-4 border-purple-700 flex items-center justify-center text-3xl flex-shrink-0"
              style={{ background: `linear-gradient(135deg, ${rankColor}33, #1a0f2e)` }}
            >
              {profile?.top_cards?.[0] ? (
                <span className="text-2xl">{['🔥','💧','💨','🌿','⚡','✨','🌑'][Math.floor(Math.random()*7)]}</span>
              ) : '👤'}
            </div>
            <div className="flex-1 min-w-0 pb-1">
              <div className="flex items-center gap-2">
                {editingName ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      autoFocus
                      value={newName}
                      onChange={e => setNewName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleUpdateName()}
                      className="bg-black/40 border border-purple-600 rounded-lg px-2 py-1 text-white text-sm flex-1 focus:outline-none"
                      placeholder={user?.display_name}
                    />
                    <button onClick={handleUpdateName} className="text-green-400 text-xs hover:text-green-300">✓</button>
                    <button onClick={() => setEditingName(false)} className="text-red-400 text-xs hover:text-red-300">✕</button>
                  </div>
                ) : (
                  <>
                    <h2 className="text-xl font-black text-white truncate">{user?.display_name}</h2>
                    <button onClick={() => { setEditingName(true); setNewName(user?.display_name || ''); }}
                      className="text-gray-500 hover:text-gray-300 text-xs">✏️</button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ background: rankColor + '33', border: `1px solid ${rankColor}66`, color: rankColor }}>
                  {user?.player_rank}
                </span>
                <span className="text-xs text-gray-400">@{user?.username}</span>
              </div>
            </div>
          </div>

          {/* Level & EXP */}
          <div className="mt-4">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-bold text-white">Level {user?.level}</span>
              <span className="text-gray-400 text-xs">{user?.experience} / {Math.floor(100 * Math.pow(user?.level || 1, 1.5))} EXP</span>
            </div>
            <div className="h-3 bg-black/40 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{
                  width: expPercent + '%',
                  background: `linear-gradient(90deg, ${rankColor}88, ${rankColor})`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'Total Power', value: (user?.collection_power || 0).toLocaleString(), icon: '⚔', color: 'border-red-700/30' },
          { label: 'Total Pulls', value: (user?.total_pulls || 0).toLocaleString(), icon: '🎰', color: 'border-purple-700/30' },
          { label: 'Unique Cards', value: profile?.user?.unique_cards || 0, icon: '🃏', color: 'border-blue-700/30' },
          { label: 'Login Days', value: (user?.total_login_days || 0) + ' days', icon: '📅', color: 'border-green-700/30' },
          { label: 'Login Streak', value: (user?.login_streak || 0) + ' days', icon: '🔥', color: 'border-orange-700/30' },
          { label: 'Achievements', value: profile?.achievements?.length || 0, icon: '🏆', color: 'border-yellow-700/30' },
        ].map(s => (
          <div key={s.label} className={`rounded-xl bg-black/30 border ${s.color} p-3 flex items-center gap-3`}>
            <span className="text-2xl">{s.icon}</span>
            <div>
              <div className="font-black text-white">{s.value}</div>
              <div className="text-[10px] text-gray-400">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Rarity breakdown */}
      {profile?.rarity_breakdown.length > 0 && (
        <div className="rounded-2xl border border-white/10 p-4 bg-black/20">
          <h3 className="text-sm font-bold text-gray-300 mb-3">Rarity Breakdown</h3>
          <div className="flex gap-2">
            {['UR', 'SSR', 'SR', 'R', 'N'].map(rarity => {
              const rb = profile.rarity_breakdown.find(r => r.rarity === rarity);
              return (
                <div key={rarity} className={`flex-1 rounded-xl p-2 text-center bg-black/30 border border-rarity-${rarity.toLowerCase()}`}>
                  <div className={`font-black text-xs rarity-${rarity}`}>{rarity}</div>
                  <div className="text-white font-bold text-sm">{rb?.count || 0}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top cards */}
      {profile?.top_cards.length > 0 && (
        <div className="rounded-2xl border border-white/10 p-4 bg-black/20">
          <h3 className="text-sm font-bold text-gray-300 mb-3">Top 6 Cards</h3>
          <div className="grid grid-cols-3 gap-2">
            {profile.top_cards.map(card => (
              <div
                key={card.id}
                onClick={() => setSelectedCard(card)}
                className={`rounded-xl p-2 text-center bg-black/30 border border-rarity-${card.rarity.toLowerCase()} cursor-pointer hover:scale-105 transition-transform`}
              >
                <div className="text-2xl mb-1">
                  {{'Fire':'🔥','Water':'💧','Wind':'💨','Earth':'🌿','Thunder':'⚡','Light':'✨','Dark':'🌑'}[card.element] || '✦'}
                </div>
                <div className={`text-[9px] font-bold rarity-${card.rarity}`}>{card.rarity}</div>
                <div className="text-[9px] text-gray-300 truncate">{card.name}</div>
                <div className="text-[9px] text-gray-500">{card.power.toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent achievements */}
      {profile?.achievements.length > 0 && (
        <div className="rounded-2xl border border-white/10 p-4 bg-black/20">
          <h3 className="text-sm font-bold text-gray-300 mb-3">Recent Achievements</h3>
          <div className="space-y-2">
            {profile.achievements.slice(0, 5).map(a => (
              <div key={a.id} className="flex items-center gap-3 rounded-xl bg-black/30 p-2.5">
                <span className="text-2xl">{a.icon}</span>
                <div className="flex-1">
                  <div className="text-sm font-bold text-white">{a.name}</div>
                  <div className="text-[10px] text-gray-500">{a.description}</div>
                </div>
                <div className="text-[10px] text-gray-500">
                  {new Date(a.completed_at).toLocaleDateString('en-US')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Account info */}
      <div className="rounded-2xl border border-white/10 p-4 bg-black/20">
        <h3 className="text-sm font-bold text-gray-300 mb-3">Account Info</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">Email</span>
            <span className="text-white">{user?.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Registered</span>
            <span className="text-white">{user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US') : '-'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Last Login</span>
            <span className="text-white">{user?.last_login ? new Date(user.last_login).toLocaleString('en-US') : '-'}</span>
          </div>
        </div>
      </div>

      {selectedCard && <CardDetailModal card={selectedCard} onClose={() => setSelectedCard(null)} />}
    </div>
  );
}
