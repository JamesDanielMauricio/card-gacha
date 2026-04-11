import React from 'react';

const RARITY_COLORS = {
  N: { bg: 'from-gray-700 to-gray-800', border: 'border-gray-500', text: 'text-gray-300', star: '⬜', glow: '' },
  R: { bg: 'from-emerald-800 to-green-900', border: 'border-emerald-500', text: 'text-emerald-300', star: '🟩', glow: '' },
  SR: { bg: 'from-blue-800 to-indigo-900', border: 'border-blue-500', text: 'text-blue-300', star: '🟦', glow: 'glow-blue' },
  SSR: { bg: 'from-purple-800 to-violet-900', border: 'border-purple-500', text: 'text-purple-300', star: '🟪', glow: 'glow-purple card-ssr' },
  UR: { bg: 'from-yellow-700 to-amber-900', border: 'border-yellow-500', text: 'text-yellow-300', star: '⭐', glow: 'glow-gold card-ur' },
};

const ELEMENT_ICONS = {
  Fire: '🔥', Water: '💧', Wind: '💨', Earth: '🌿',
  Thunder: '⚡', Light: '✨', Dark: '🌑',
};

const RARITY_STARS = { N: 1, R: 2, SR: 3, SSR: 4, UR: 5 };

export default function CardDisplay({ card, size = 'md', showDetails = false, owned = true, onClick }) {
  const colors = RARITY_COLORS[card.rarity] || RARITY_COLORS.N;
  const stars = RARITY_STARS[card.rarity] || 1;

  const sizeClasses = {
    sm: 'w-24 h-36',
    md: 'w-32 h-48',
    lg: 'w-48 h-72',
    xl: 'w-64 h-96',
  };

  return (
    <div
      className={`relative rounded-xl border-2 ${colors.border} ${colors.glow} bg-gradient-to-b ${colors.bg} overflow-hidden cursor-pointer transition-all duration-300 hover:scale-105 hover:-translate-y-1 ${sizeClasses[size]} ${!owned ? 'opacity-40 grayscale' : ''}`}
      onClick={onClick}
      style={{ minWidth: sizeClasses[size].split(' ')[0].replace('w-', '') + 'rem' }}
    >
      {/* Card art area */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
        {/* Background pattern */}
        <div
          className="absolute inset-0 opacity-30"
          style={{
            background: `radial-gradient(circle at 50% 40%, ${card.image_color}88, transparent 70%)`,
          }}
        />

        {/* Element symbol large */}
        <div className="text-5xl sm:text-6xl opacity-50 mt-2">
          {ELEMENT_ICONS[card.element] || '✦'}
        </div>
      </div>

      {/* Top info */}
      <div className="absolute top-1 left-1 right-1 flex justify-between items-start">
        <div
          className="rounded-md px-1.5 py-0.5 text-[9px] font-bold text-white"
          style={{ background: card.image_color + 'dd' }}
        >
          {card.rarity}
        </div>
        <div className="text-[9px] bg-black/50 rounded px-1">
          {ELEMENT_ICONS[card.element]}
        </div>
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-0 left-0 right-0 p-1.5" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.9))' }}>
        {/* Stars */}
        <div className="flex gap-0.5 mb-0.5">
          {Array.from({ length: stars }).map((_, i) => (
            <span key={i} className="text-[8px] leading-none">⭐</span>
          ))}
        </div>

        {/* Name */}
        <div className={`text-[10px] font-bold ${colors.text} leading-tight`} style={{ fontSize: size === 'sm' ? '8px' : '10px' }}>
          {card.name_jp || card.name}
        </div>

        {showDetails && (
          <>
            <div className="text-[8px] text-gray-400 leading-tight mt-0.5 truncate">{card.name}</div>
            <div className={`text-[9px] font-bold ${colors.text} mt-0.5`}>⚔ {card.power.toLocaleString()}</div>
          </>
        )}
      </div>

      {/* UR special overlay */}
      {card.rarity === 'UR' && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-yellow-400 to-transparent animate-pulse" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-yellow-400 to-transparent animate-pulse" />
        </div>
      )}
    </div>
  );
}

export function CardDetailModal({ card, onClose }) {
  if (!card) return null;

  const colors = RARITY_COLORS[card.rarity] || RARITY_COLORS.N;
  const stars = RARITY_STARS[card.rarity] || 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

      <div
        className={`relative max-w-sm w-full rounded-2xl border-2 ${colors.border} ${colors.glow} overflow-hidden`}
        style={{ background: `linear-gradient(135deg, #1a0f2e, ${card.image_color}22)` }}
        onClick={e => e.stopPropagation()}
      >
        {/* Close button */}
        <button onClick={onClose} className="absolute top-3 right-3 z-10 text-gray-400 hover:text-white text-xl">✕</button>

        {/* Card art */}
        <div className="relative h-48 flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 50%, ${card.image_color}44, transparent 70%)` }} />
          <div className="text-8xl">{ELEMENT_ICONS[card.element] || '✦'}</div>

          {card.rarity === 'UR' && (
            <div className="absolute inset-0 animate-pulse" style={{ background: 'linear-gradient(45deg, transparent 30%, rgba(251,191,36,0.15) 50%, transparent 70%)' }} />
          )}
        </div>

        {/* Card info */}
        <div className="p-4">
          {/* Rarity badge */}
          <div className="flex items-center gap-2 mb-2">
            <span
              className="px-3 py-1 rounded-full text-xs font-black text-white"
              style={{ background: card.image_color }}
            >
              {card.rarity}
            </span>
            <span className="text-sm text-gray-400">{card.element} • {card.card_type}</span>
          </div>

          {/* Stars */}
          <div className="flex gap-1 mb-2">
            {Array.from({ length: stars }).map((_, i) => <span key={i}>⭐</span>)}
          </div>

          {/* Name */}
          <h2 className={`text-xl font-black mb-0.5 ${colors.text}`}>{card.name_jp}</h2>
          <p className="text-sm text-gray-400 mb-3">{card.name}</p>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              { label: '⚔ ATK', val: card.attack },
              { label: '🛡 DEF', val: card.defense },
              { label: '✨ MAG', val: card.magic },
            ].map(stat => (
              <div key={stat.label} className="bg-black/30 rounded-lg p-2 text-center">
                <div className="text-xs text-gray-400">{stat.label}</div>
                <div className={`font-bold text-sm ${colors.text}`}>{stat.val.toLocaleString()}</div>
              </div>
            ))}
          </div>

          {/* Total power */}
          <div className="bg-black/30 rounded-lg p-2 mb-3 flex justify-between">
            <span className="text-gray-400 text-sm">総戦力 / Total Power</span>
            <span className={`font-black ${colors.text}`}>{card.power.toLocaleString()}</span>
          </div>

          {/* Skill */}
          {card.skill_name && (
            <div className="bg-black/40 rounded-lg p-3 mb-3 border border-white/10">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-yellow-400">⚡</span>
                <span className={`font-bold text-sm ${colors.text}`}>{card.skill_name}</span>
              </div>
              <p className="text-xs text-gray-300">{card.skill_desc}</p>
            </div>
          )}

          {/* Lore */}
          {card.lore && (
            <p className="text-xs text-gray-500 italic border-t border-white/10 pt-3">{card.lore}</p>
          )}
        </div>
      </div>
    </div>
  );
}
