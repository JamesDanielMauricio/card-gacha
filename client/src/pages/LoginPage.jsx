import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../hooks/useStore';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';

export default function LoginPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', email: '', password: '', display_name: '' });
  const [loading, setLoading] = useState(false);
  const { login, register } = useStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'login') {
        const data = await login(form.username, form.password);
        toast.success(`Welcome, ${data.user.display_name}!`, { icon: '🎴' });
        if (data.loginReward) {
          toast(`Login Bonus: ${data.loginReward.description}!`, { icon: '🎁', duration: 4000 });
        }
      } else {
        await register(form);
        toast.success('Account created! Got 3000 Gems & 1000 Crystals!', { icon: '🎉', duration: 5000 });
      }
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.error || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #0f0a1e 0%, #1a0f2e 50%, #0d0620 100%)' }}>

      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full opacity-10"
            style={{
              width: Math.random() * 200 + 50 + 'px',
              height: Math.random() * 200 + 50 + 'px',
              left: Math.random() * 100 + '%',
              top: Math.random() * 100 + '%',
              background: `radial-gradient(circle, ${['#a855f7', '#3b82f6', '#fbbf24', '#ec4899'][Math.floor(Math.random()*4)]}, transparent)`,
              animation: `float ${3 + Math.random() * 4}s ease-in-out ${Math.random() * 2}s infinite`,
            }}
          />
        ))}
      </div>

      {/* Cherry blossom petals */}
      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className="petal"
          style={{
            left: Math.random() * 100 + '%',
            animationDuration: 6 + Math.random() * 8 + 's',
            animationDelay: Math.random() * 5 + 's',
            fontSize: 12 + Math.random() * 8 + 'px',
          }}
        >🌸</div>
      ))}

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative w-full max-w-md mx-4"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-3">🎴</div>
          <h1 className="text-4xl font-black gradient-text-gold mb-1">Ichica Gacha</h1>
          <p className="text-purple-300 text-lg tracking-widest">ICHICA GACHA</p>
          <p className="text-gray-500 text-sm mt-2">~ Collection & Battle Card Game ~</p>
        </div>

        {/* Card */}
        <div className="bg-white/5 border border-purple-800/40 rounded-2xl p-8 backdrop-blur-sm">
          {/* Tab switcher */}
          <div className="flex rounded-xl overflow-hidden border border-purple-800/40 mb-6">
            {['login', 'register'].map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2.5 text-sm font-bold transition-all ${
                  mode === m
                    ? 'bg-purple-700 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {m === 'login' ? 'Login' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Display Name</label>
                  <input
                    type="text"
                    value={form.display_name}
                    onChange={e => setForm({ ...form, display_name: e.target.value })}
                    placeholder="Hero Name"
                    required
                    className="w-full bg-black/30 border border-purple-800/40 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    placeholder="your@email.com"
                    required
                    className="w-full bg-black/30 border border-purple-800/40 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>
              </>
            )}

            <div>
              <label className="text-xs text-gray-400 mb-1 block">Username</label>
              <input
                type="text"
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
                placeholder="username or email"
                required
                className="w-full bg-black/30 border border-purple-800/40 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>

            <div>
              <label className="text-xs text-gray-400 mb-1 block">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                required
                className="w-full bg-black/30 border border-purple-800/40 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-purple-500 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-xl font-black text-white text-lg transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: loading ? '#4f46e5' : 'linear-gradient(135deg, #7c3aed, #4f46e5)',
                boxShadow: '0 0 20px rgba(124, 58, 237, 0.4)',
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="spinner w-5 h-5" style={{ borderWidth: '2px' }} />
                  Processing...
                </span>
              ) : mode === 'login' ? 'Login' : 'Register & Start!'}
            </button>
          </form>

          {mode === 'register' && (
            <div className="mt-4 p-3 bg-purple-900/20 rounded-xl border border-purple-800/30">
              <p className="text-xs text-purple-300 text-center">
                🎁 New Player Bonus: <span className="font-bold text-yellow-400">3,000 💎 Gems</span> + <span className="font-bold text-purple-400">1,000 🔮 Crystals</span>!
              </p>
            </div>
          )}
        </div>

        {/* Features preview */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[
            { icon: '🎰', label: 'Gacha System', sub: 'Summon Cards' },
            { icon: '🏆', label: 'Ranking', sub: 'Leaderboard' },
            { icon: '🃏', label: 'Collection', sub: 'Collect Cards' },
          ].map(f => (
            <div key={f.label} className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
              <div className="text-2xl mb-1">{f.icon}</div>
              <div className="text-[10px] text-gray-300 font-medium">{f.label}</div>
              <div className="text-[9px] text-gray-500">{f.sub}</div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
