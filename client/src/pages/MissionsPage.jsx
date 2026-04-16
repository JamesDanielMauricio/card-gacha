import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { api } from '../hooks/useStore';
import { useStore } from '../hooks/useStore';
import toast from 'react-hot-toast';

export default function MissionsPage() {
  const { refreshUser } = useStore();
  const [missions, setMissions] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [loginCalendar, setLoginCalendar] = useState(null);
  const [tab, setTab] = useState('daily');
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(null);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [mRes, aRes, cRes] = await Promise.all([
        api.get('/user/missions'),
        api.get('/user/achievements'),
        api.get('/user/login-calendar'),
      ]);
      setMissions(mRes.data);
      setAchievements(aRes.data);
      setLoginCalendar(cRes.data);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const claimMission = async (missionId) => {
    setClaiming(missionId);
    try {
      const res = await api.post(`/user/missions/${missionId}/complete`);
      if (res.data.completed) {
        toast.success('Mission complete! Reward claimed!', { icon: '🎉' });
        fetchAll();
        refreshUser();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'An error occurred');
    } finally {
      setClaiming(null);
    }
  };

  const completedMissions = missions.filter(m => m.completed).length;
  const totalMissions = missions.length;
  const earnedAchievements = achievements.filter(a => a.earned).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-black text-white">Missions</h1>
        <p className="text-gray-400 text-sm">Missions & Achievements</p>
      </div>

      {/* Tab */}
      <div className="flex rounded-xl overflow-hidden border border-purple-800/40">
        {[
          { key: 'daily', label: 'Daily', icon: '📋' },
          { key: 'achievements', label: 'Achievements', icon: '🏆' },
          { key: 'calendar', label: 'Calendar', icon: '📅' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 py-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1 ${
              tab === t.key ? 'bg-purple-700 text-white' : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="spinner" />
        </div>
      ) : (
        <>
          {/* Daily missions */}
          {tab === 'daily' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm text-gray-400">Today's Missions</h2>
                <span className="text-xs font-bold text-purple-300">
                  {completedMissions}/{totalMissions} Completed
                </span>
              </div>

              {/* Progress bar */}
              <div className="h-2 bg-black/40 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${(completedMissions / totalMissions) * 100}%`,
                    background: 'linear-gradient(90deg, #7c3aed, #10b981)',
                  }}
                />
              </div>

              {missions.map((m, i) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={`rounded-xl border p-4 transition-all ${
                    m.completed
                      ? 'border-green-800/40 bg-green-900/10'
                      : 'border-white/10 bg-black/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {/* Checkbox */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 flex-shrink-0 ${
                      m.completed ? 'border-green-500 bg-green-500/20 text-green-400' : 'border-gray-600'
                    }`}>
                      {m.completed ? '✓' : ''}
                    </div>

                    {/* Mission info */}
                    <div className="flex-1">
                      <div className="font-bold text-sm text-white">{m.name}</div>
                      <div className="text-xs text-gray-400">{m.description}</div>

                      {/* Progress */}
                      {!m.completed && m.requirement_value > 1 && (
                        <div className="mt-1.5">
                          <div className="flex justify-between text-[10px] text-gray-500 mb-0.5">
                            <span>Progress</span>
                            <span>{m.current_value}/{m.requirement_value}</span>
                          </div>
                          <div className="h-1 bg-black/40 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full bg-purple-500"
                              style={{ width: `${(m.current_value / m.requirement_value) * 100}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Rewards */}
                    <div className="flex-shrink-0 text-right">
                      {m.reward_gems > 0 && (
                        <div className="text-xs text-yellow-400">+{m.reward_gems} 💎</div>
                      )}
                      {m.reward_crystals > 0 && (
                        <div className="text-xs text-purple-400">+{m.reward_crystals} 🔮</div>
                      )}
                      {m.reward_exp > 0 && (
                        <div className="text-xs text-blue-400">+{m.reward_exp} EXP</div>
                      )}
                    </div>

                    {/* Claim button */}
                    {!m.completed && m.current_value >= m.requirement_value && (
                      <button
                        onClick={() => claimMission(m.id)}
                        disabled={claiming === m.id}
                        className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 transition-colors"
                      >
                        Claim
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Achievements */}
          {tab === 'achievements' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm text-gray-400">Achievements</h2>
                <span className="text-xs font-bold text-purple-300">
                  {earnedAchievements}/{achievements.length} Earned
                </span>
              </div>

              {['legendary', 'gold', 'silver', 'bronze'].map(tier => {
                const tierAchievements = achievements.filter(a => a.rarity === tier);
                if (tierAchievements.length === 0) return null;

                const tierColors = {
                  legendary: 'from-yellow-800 to-amber-900',
                  gold: 'from-yellow-900 to-yellow-800',
                  silver: 'from-gray-700 to-gray-800',
                  bronze: 'from-orange-900 to-amber-950',
                };
                const tierLabels = { legendary: 'Legendary', gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };

                return (
                  <div key={tier}>
                    <h3 className={`text-xs font-bold text-gray-400 mb-2 uppercase`}>{tierLabels[tier]}</h3>
                    <div className="space-y-2">
                      {tierAchievements.map((a, i) => (
                        <motion.div
                          key={a.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.04 }}
                          className={`rounded-xl border p-3 flex items-center gap-3 ${
                            a.earned
                              ? `bg-gradient-to-r ${tierColors[tier]} border-opacity-50 ${tier === 'legendary' ? 'border-yellow-500/60' : tier === 'gold' ? 'border-yellow-600/40' : tier === 'silver' ? 'border-gray-500/40' : 'border-orange-700/40'}`
                              : 'border-white/10 bg-black/20 opacity-50'
                          }`}
                        >
                          <div className="text-3xl flex-shrink-0">
                            {a.earned ? a.icon : '🔒'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-sm text-white">{a.name}</div>
                            <div className="text-[10px] text-gray-400">{a.description}</div>
                            <div className="text-[10px] text-gray-500">{a.description}</div>
                          </div>
                          <div className="flex-shrink-0 text-right">
                            {a.reward_gems > 0 && (
                              <div className="text-xs text-yellow-400">+{a.reward_gems} 💎</div>
                            )}
                            {a.reward_title && (
                              <div className="text-[10px] text-purple-400">Title: {a.reward_title}</div>
                            )}
                            {a.earned && (
                              <div className="text-[10px] text-green-400 mt-1">
                                {new Date(a.completed_at).toLocaleDateString('en-US')}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Login calendar */}
          {tab === 'calendar' && loginCalendar && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-white">Login Calendar</h2>
                  <p className="text-xs text-gray-400">Log in daily to earn rewards!</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-orange-400">{loginCalendar.streak} days</div>
                  <div className="text-xs text-gray-400">Login Streak</div>
                </div>
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-5 gap-2">
                {loginCalendar.rewards.map(reward => {
                  const isCurrent = reward.day === loginCalendar.currentDay;
                  const isPast = reward.day < loginCalendar.currentDay;
                  const icon = {
                    gems: '💎',
                    crystals: '🔮',
                    ticket_single: '🎫',
                    ticket_ten: '🎟️',
                    ticket_ssr: '⭐',
                  }[reward.reward_type] || '🎁';

                  return (
                    <motion.div
                      key={reward.day}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: reward.day * 0.02 }}
                      className={`rounded-xl p-3 text-center border transition-all ${
                        isCurrent
                          ? 'border-yellow-500 bg-yellow-900/30 scale-105 glow-gold'
                          : isPast
                          ? 'border-green-800/40 bg-green-900/20'
                          : 'border-white/10 bg-black/20'
                      }`}
                    >
                      <div className="text-[10px] font-bold text-gray-400 mb-1">Day {reward.day}</div>
                      <div className="text-2xl mb-1">{icon}</div>
                      <div className={`text-xs font-bold ${isCurrent ? 'text-yellow-300' : 'text-gray-300'}`}>
                        {reward.amount}
                      </div>
                      {isPast && (
                        <div className="text-green-400 text-xs mt-1">✓</div>
                      )}
                      {isCurrent && (
                        <div className="text-yellow-400 text-[9px] mt-1 font-bold">Today!</div>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-purple-800/40 p-4 bg-black/20">
                <p className="text-sm text-gray-300">
                  <span className="text-orange-400 font-bold">🔥 {loginCalendar.streak} day login streak!</span>
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Log in every day to unlock the next day's rewards. Streak resets if you miss a day.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
