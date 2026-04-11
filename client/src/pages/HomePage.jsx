import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore, api } from '../hooks/useStore';
import { motion } from 'framer-motion';

export default function HomePage() {
  const { user, refreshUser } = useStore();
  const [loginCalendar, setLoginCalendar] = useState(null);
  const [missions, setMissions] = useState([]);

  useEffect(() => {
    fetchData();
    api.post('/user/missions/track/login').catch(() => {});
  }, []);

  const fetchData = async () => {
    try {
      const [calRes, missRes] = await Promise.all([
        api.get('/user/login-calendar'),
        api.get('/user/missions'),
      ]);
      setLoginCalendar(calRes.data);
      setMissions(missRes.data.slice(0, 3));
    } catch (err) {}
  };

  const expPercent = user
    ? Math.floor((user.experience / Math.floor(100 * Math.pow(user.level, 1.5))) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative rounded-2xl overflow-hidden p-6 border border-purple-800/40"
        style={{ background: 'linear-gradient(135deg, #1a0f2e, #2d1b69)' }}
      >
        <div className="absolute inset-0 opacity-20"
          style={{ background: 'radial-gradient(circle at 80% 50%, #a855f7, transparent 60%)' }} />

        <div className="relative z-10">
          <p className="text-purple-300 text-sm mb-1">おかえりなさい</p>
          <h1 className="text-2xl font-black text-white">{user?.display_name} <span className="text-purple-400">様</span></h1>
          <div className="flex items-center gap-4 mt-3">
            <div className="text-sm text-gray-300">
              Lv.<span className="font-black text-white text-xl">{user?.level}</span>
              <span className="text-gray-400 ml-1">{user?.player_rank}</span>
            </div>
            <div className="flex-1 max-w-48">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>EXP</span>
                <span>{user?.experience} / {Math.floor(100 * Math.pow(user?.level || 1, 1.5))}</span>
              </div>
              <div className="h-2 bg-black/40 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: expPercent + '%', background: 'linear-gradient(90deg, #7c3aed, #a855f7)' }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="absolute top-4 right-6 text-5xl opacity-30">🎴</div>
      </motion.div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: '⚔', label: '戦力', labelEn: 'Power', value: (user?.collection_power || 0).toLocaleString(), color: 'from-red-900 to-rose-900', border: 'border-red-700/30' },
          { icon: '🎴', label: '引いた数', labelEn: 'Total Pulls', value: (user?.total_pulls || 0).toLocaleString(), color: 'from-purple-900 to-violet-900', border: 'border-purple-700/30' },
          { icon: '🔥', label: 'ログイン', labelEn: 'Login Streak', value: (user?.login_streak || 0) + '日', color: 'from-orange-900 to-amber-900', border: 'border-orange-700/30' },
        ].map(stat => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`rounded-xl bg-gradient-to-br ${stat.color} border ${stat.border} p-3 text-center`}
          >
            <div className="text-2xl mb-1">{stat.icon}</div>
            <div className="text-lg font-black text-white">{stat.value}</div>
            <div className="text-[10px] text-gray-400">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-bold text-gray-400 mb-3 flex items-center gap-2">
          <span>⚡</span> クイックアクション
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Link to="/gacha">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="rounded-xl p-4 border border-purple-700/50 text-center cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #2d1b69, #4c1d95)' }}
            >
              <div className="text-3xl mb-2">🎰</div>
              <div className="font-black text-white">ガチャを引く</div>
              <div className="text-xs text-purple-300">Pull Now</div>
            </motion.div>
          </Link>
          <Link to="/shop">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="rounded-xl p-4 border border-yellow-700/50 text-center cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #78350f, #92400e)' }}
            >
              <div className="text-3xl mb-2">💎</div>
              <div className="font-black text-white">ショップ</div>
              <div className="text-xs text-yellow-300">Gem Shop</div>
            </motion.div>
          </Link>
        </div>
      </div>

      {/* Login calendar */}
      {loginCalendar && (
        <div className="rounded-2xl border border-purple-800/40 p-4" style={{ background: 'rgba(26, 15, 46, 0.8)' }}>
          <h2 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
            <span>📅</span> ログインカレンダー
            <span className="ml-auto text-purple-400">{loginCalendar.streak}日連続</span>
          </h2>

          <div className="grid grid-cols-7 gap-1">
            {[1, 2, 3, 4, 5, 6, 7].map(day => {
              const reward = loginCalendar.rewards.find(r => r.day === day);
              const isCurrent = day === loginCalendar.currentDay;
              const isPast = day < loginCalendar.currentDay;

              return (
                <div
                  key={day}
                  className={`rounded-lg p-1.5 text-center text-[10px] border transition-all ${
                    isCurrent
                      ? 'border-yellow-500 bg-yellow-900/30 scale-105'
                      : isPast
                      ? 'border-green-800/40 bg-green-900/20 opacity-60'
                      : 'border-white/10 bg-white/5'
                  }`}
                >
                  <div className="font-bold text-[9px] text-gray-400 mb-0.5">Day {day}</div>
                  {reward ? (
                    <>
                      <div className="text-base leading-none">
                        {reward.reward_type === 'gems' ? '💎' :
                         reward.reward_type === 'crystals' ? '🔮' :
                         reward.reward_type === 'ticket_single' ? '🎫' :
                         reward.reward_type === 'ticket_ten' ? '🎟️' : '⭐'}
                      </div>
                      <div className="text-[8px] text-yellow-300 font-bold">{reward.amount}</div>
                    </>
                  ) : (
                    <div className="text-base leading-none">🎁</div>
                  )}
                  {isPast && <div className="text-green-400">✓</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Today's missions preview */}
      {missions.length > 0 && (
        <div className="rounded-2xl border border-purple-800/40 p-4" style={{ background: 'rgba(26, 15, 46, 0.8)' }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-gray-300 flex items-center gap-2">
              <span>📋</span> デイリーミッション
            </h2>
            <Link to="/missions" className="text-xs text-purple-400 hover:text-purple-300">全て見る →</Link>
          </div>

          <div className="space-y-2">
            {missions.map(m => (
              <div key={m.id} className={`flex items-center gap-3 p-2 rounded-lg border ${m.completed ? 'border-green-800/40 bg-green-900/10' : 'border-white/10 bg-white/5'}`}>
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs border ${m.completed ? 'border-green-500 bg-green-500' : 'border-gray-600'}`}>
                  {m.completed ? '✓' : ''}
                </div>
                <div className="flex-1">
                  <div className="text-xs font-medium text-white">{m.name}</div>
                  <div className="text-[10px] text-gray-500">{m.description}</div>
                </div>
                {m.reward_gems > 0 && (
                  <div className="text-xs text-yellow-400">+{m.reward_gems}💎</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Banner preview */}
      <div className="rounded-2xl overflow-hidden border border-purple-800/40 p-4 text-center"
        style={{ background: 'linear-gradient(135deg, #2d1b69, #1e1b4b)' }}>
        <div className="text-4xl mb-2">🐉</div>
        <h3 className="font-black text-white">天龍降臨バナー開催中！</h3>
        <p className="text-xs text-purple-300 mb-3">Celestial Dragon Emperor × 3 rate-up!</p>
        <Link to="/gacha">
          <button className="px-6 py-2 rounded-xl font-bold text-white text-sm"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>
            今すぐ引く！
          </button>
        </Link>
      </div>
    </div>
  );
}
