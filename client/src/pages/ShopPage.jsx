import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../hooks/useStore';
import { useStore } from '../hooks/useStore';
import toast from 'react-hot-toast';

const ITEM_TYPE_COLORS = {
  gems: 'from-yellow-900 to-amber-900',
  crystals: 'from-purple-900 to-violet-900',
  ticket_single: 'from-blue-900 to-indigo-900',
  ticket_ten: 'from-indigo-900 to-purple-900',
  ticket_ssr: 'from-orange-900 to-red-900',
  monthly_pass: 'from-emerald-900 to-teal-900',
};

export default function ShopPage() {
  const { user, refreshUser } = useStore();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(null);
  const [confirmItem, setConfirmItem] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [showTx, setShowTx] = useState(false);

  useEffect(() => {
    fetchItems();
    api.post('/user/missions/track/visit_shop').catch(() => {});
  }, []);

  const fetchItems = async () => {
    try {
      const res = await api.get('/shop');
      setItems(res.data);
    } catch (err) {
      toast.error('Failed to load shop');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (item) => {
    setPurchasing(item.id);
    setConfirmItem(null);

    try {
      const res = await api.post('/shop/purchase', { item_id: item.id });
      toast.success(`Purchased ${item.name}!`, { icon: item.icon, duration: 3000 });
      refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Purchase failed');
    } finally {
      setPurchasing(null);
    }
  };

  const fetchTransactions = async () => {
    try {
      const res = await api.get('/shop/transactions');
      setTransactions(res.data);
    } catch (err) {}
  };

  const gemItems = items.filter(i => i.item_type === 'gems');
  const crystalItems = items.filter(i => i.item_type === 'crystals');
  const ticketItems = items.filter(i => i.item_type.startsWith('ticket'));
  const passItems = items.filter(i => i.item_type === 'monthly_pass');
  const featuredItems = items.filter(i => i.is_featured);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-black gradient-text-gold">Shop</h1>
        <p className="text-gray-400 text-sm">Gem Shop</p>
      </div>

      {/* Currency display */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl p-3 border border-yellow-700/40 flex items-center gap-3"
          style={{ background: 'linear-gradient(135deg, #78350f33, #92400e11)' }}>
          <span className="text-3xl">💎</span>
          <div>
            <div className="font-black text-yellow-300 text-xl">{(user?.gems || 0).toLocaleString()}</div>
            <div className="text-xs text-gray-400">Gems (Premium)</div>
          </div>
        </div>
        <div className="rounded-xl p-3 border border-purple-700/40 flex items-center gap-3"
          style={{ background: 'linear-gradient(135deg, #4c1d9533, #6d28d911)' }}>
          <span className="text-3xl">🔮</span>
          <div>
            <div className="font-black text-purple-300 text-xl">{(user?.crystals || 0).toLocaleString()}</div>
            <div className="text-xs text-gray-400">Crystals (Free)</div>
          </div>
        </div>
      </div>

      {/* Featured */}
      {featuredItems.length > 0 && (
        <div>
          <h2 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
            <span>🔥</span> Featured Items
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {featuredItems.map(item => (
              <ShopItem key={item.id} item={item} onBuy={() => setConfirmItem(item)} purchasing={purchasing === item.id} featured />
            ))}
          </div>
        </div>
      )}

      {/* Gem packs */}
      <div>
        <h2 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
          <span>💎</span> Gem パック
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {gemItems.map(item => (
            <ShopItem key={item.id} item={item} onBuy={() => setConfirmItem(item)} purchasing={purchasing === item.id} />
          ))}
        </div>
      </div>

      {/* Crystals */}
      <div>
        <h2 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
          <span>🔮</span> Crystal パック
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {crystalItems.map(item => (
            <ShopItem key={item.id} item={item} onBuy={() => setConfirmItem(item)} purchasing={purchasing === item.id} />
          ))}
        </div>
      </div>

      {/* Tickets */}
      <div>
        <h2 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
          <span>🎫</span> Tickets
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ticketItems.map(item => (
            <ShopItem key={item.id} item={item} onBuy={() => setConfirmItem(item)} purchasing={purchasing === item.id} />
          ))}
        </div>
      </div>

      {/* Monthly pass */}
      {passItems.length > 0 && (
        <div>
          <h2 className="text-sm font-bold text-gray-300 mb-3 flex items-center gap-2">
            <span>👑</span> Monthly Pass
          </h2>
          <div className="space-y-3">
            {passItems.map(item => (
              <ShopItem key={item.id} item={item} onBuy={() => setConfirmItem(item)} purchasing={purchasing === item.id} fullWidth />
            ))}
          </div>
        </div>
      )}

      {/* Transaction history */}
      <button
        onClick={() => { setShowTx(!showTx); if (!showTx) fetchTransactions(); }}
        className="w-full py-3 rounded-xl border border-white/10 text-gray-400 text-sm hover:border-purple-600/40 hover:text-white transition-colors"
      >
        📜 Purchase History
      </button>

      {showTx && (
        <div className="rounded-xl border border-white/10 bg-black/20 overflow-hidden">
          <div className="p-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-gray-300">Transaction History</h3>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {transactions.length === 0 ? (
              <div className="p-4 text-center text-gray-500 text-sm">No transactions yet</div>
            ) : transactions.map(tx => (
              <div key={tx.id} className="flex items-center gap-3 px-3 py-2 border-b border-white/5">
                <div className={`text-xs font-bold px-2 py-0.5 rounded ${tx.amount > 0 ? 'text-green-400 bg-green-900/30' : 'text-red-400 bg-red-900/30'}`}>
                  {tx.amount > 0 ? '+' : ''}{tx.amount}
                </div>
                <div className="flex-1">
                  <div className="text-xs text-white">{tx.description}</div>
                  <div className="text-[10px] text-gray-500">{tx.currency}</div>
                </div>
                <div className="text-[10px] text-gray-500">
                  {new Date(tx.timestamp).toLocaleDateString('en-US')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Purchase confirmation modal */}
      <AnimatePresence>
        {confirmItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={() => setConfirmItem(null)}
          >
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm rounded-2xl border border-purple-800/40 p-6"
              style={{ background: 'linear-gradient(135deg, #1a0f2e, #0f0a1e)' }}
              onClick={e => e.stopPropagation()}
            >
              <h3 className="text-xl font-black text-white mb-2 text-center">{confirmItem.icon} {confirmItem.name}</h3>
              <p className="text-gray-400 text-sm text-center mb-4">{confirmItem.description}</p>

              <div className="bg-black/30 rounded-xl p-4 mb-4 text-center">
                <div className="text-3xl font-black text-yellow-400">${confirmItem.price_usd}</div>
                {confirmItem.bonus_amount > 0 && (
                  <div className="text-xs text-green-400 mt-1">
                    +{confirmItem.bonus_amount} Bonus!
                  </div>
                )}
              </div>

              <div className="text-xs text-center text-gray-500 mb-4">
                * This is a demo. No real charges will be made.
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmItem(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-700 text-gray-400 font-bold hover:border-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handlePurchase(confirmItem)}
                  className="flex-1 py-3 rounded-xl font-black text-white"
                  style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
                >
                  Purchase!
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ShopItem({ item, onBuy, purchasing, featured, fullWidth }) {
  const gradientBg = ITEM_TYPE_COLORS[item.item_type] || 'from-gray-900 to-slate-900';

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`relative rounded-xl border overflow-hidden ${
        featured ? 'border-yellow-600/60' : 'border-white/10'
      } ${fullWidth ? 'col-span-full' : ''}`}
      style={{ background: `linear-gradient(135deg, #1a0f2e, #0f0a1e)` }}
    >
      {featured && (
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-yellow-600 via-yellow-400 to-yellow-600" />
      )}
      {item.is_featured && (
        <div className="absolute top-2 right-2 text-[9px] bg-yellow-600 text-white px-1.5 py-0.5 rounded-full font-bold">
          Popular
        </div>
      )}

      <div className={`bg-gradient-to-br ${gradientBg} p-4`}>
        <div className="flex items-start gap-3">
          <div className="text-4xl flex-shrink-0">{item.icon}</div>
          <div className="flex-1 min-w-0">
            <div className="font-black text-white text-sm">{item.name}</div>
            <div className="text-xs text-gray-300">{item.name}</div>
            <div className="text-[10px] text-gray-400 mt-0.5 truncate">{item.description}</div>
          </div>
        </div>

        {item.bonus_amount > 0 && (
          <div className="mt-2 text-xs text-green-400 bg-green-900/20 rounded px-2 py-1">
            ✨ Bonus +{item.bonus_amount}
          </div>
        )}
      </div>

      <div className="p-3 flex items-center justify-between">
        <div className="text-lg font-black text-yellow-400">${item.price_usd}</div>
        <button
          onClick={onBuy}
          disabled={purchasing}
          className="px-4 py-2 rounded-xl font-bold text-white text-sm transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}
        >
          {purchasing ? 'Processing...' : 'Buy'}
        </button>
      </div>
    </motion.div>
  );
}
