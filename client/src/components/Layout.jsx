import React, { useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useStore } from '../hooks/useStore';

const navItems = [
  { to: '/', label: 'ホーム', labelEn: 'Home', icon: '🏯' },
  { to: '/gacha', label: 'ガチャ', labelEn: 'Gacha', icon: '🎰' },
  { to: '/collection', label: 'コレクション', labelEn: 'Collection', icon: '🃏' },
  { to: '/missions', label: 'ミッション', labelEn: 'Missions', icon: '📋' },
  { to: '/leaderboard', label: 'ランキング', labelEn: 'Ranking', icon: '🏆' },
  { to: '/shop', label: 'ショップ', labelEn: 'Shop', icon: '💎' },
  { to: '/profile', label: 'プロフィール', labelEn: 'Profile', icon: '👤' },
];

export default function Layout() {
  const { user, logout } = useStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(180deg, #0f0a1e 0%, #1a0f2e 50%, #0f0a1e 100%)' }}>
      {/* Top bar */}
      <header className="sticky top-0 z-50 border-b border-purple-900/50" style={{ background: 'rgba(15, 10, 30, 0.95)', backdropFilter: 'blur(10px)' }}>
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎴</span>
            <div>
              <div className="text-lg font-black gradient-text-gold leading-none">一花ガチャ</div>
              <div className="text-xs text-purple-400">ICHICA GACHA</div>
            </div>
          </div>

          {/* Currency display */}
          {user && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-yellow-900/30 border border-yellow-700/40 rounded-full px-3 py-1">
                <span className="text-base">💎</span>
                <span className="text-yellow-300 font-bold text-sm">{(user.gems || 0).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1.5 bg-purple-900/30 border border-purple-700/40 rounded-full px-3 py-1">
                <span className="text-base">🔮</span>
                <span className="text-purple-300 font-bold text-sm">{(user.crystals || 0).toLocaleString()}</span>
              </div>
              <div className="hidden sm:flex items-center gap-2 bg-indigo-900/30 border border-indigo-700/40 rounded-full px-3 py-1">
                <span className="text-xs text-indigo-300">Lv.{user.level}</span>
                <span className="text-xs text-gray-400">{user.player_rank}</span>
              </div>
            </div>
          )}

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="text-xs text-gray-500 hover:text-red-400 transition-colors px-2 py-1 rounded border border-transparent hover:border-red-800/50"
          >
            ログアウト
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        <Outlet />
      </main>

      {/* Bottom navigation */}
      <nav className="sticky bottom-0 z-50 border-t border-purple-900/50" style={{ background: 'rgba(15, 10, 30, 0.98)', backdropFilter: 'blur(10px)' }}>
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-around py-1">
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 px-2 py-2 rounded-xl transition-all duration-200 min-w-[50px] ${
                    isActive ? 'nav-item-active text-purple-300' : 'text-gray-500 hover:text-gray-300'
                  }`
                }
              >
                <span className="text-xl leading-none">{item.icon}</span>
                <span className="text-[9px] leading-none font-medium hidden sm:block">{item.label}</span>
                <span className="text-[9px] leading-none font-medium sm:hidden">{item.labelEn}</span>
              </NavLink>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}
