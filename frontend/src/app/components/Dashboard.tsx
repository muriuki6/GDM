import { useState, useEffect } from 'react';
import { Bell, User, ShoppingCart, Leaf, ChevronRight, CheckCircle, Star, Flame, Clock, ArrowRight, Package, TrendingUp, Recycle } from 'lucide-react';
import { useCatalog, useAuth } from '@/app/api/store';
import { api } from '@/app/api/client';

interface DashboardProps {
  onProductClick: (productId?: string) => void;
  onScanClick: () => void;
  onBrowseClick?: () => void;
  onSellerView?: () => void;
  onAdminView?: () => void;
  cartCount?: number;
  onCartClick?: () => void;
  onHelpClick?: () => void;
  onAccountClick?: () => void;
  onImpactClick?: () => void;
  onTrackOrder?: () => void;
}

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

const CATEGORY_EMOJI: Record<string, string> = { Denim: '👖', Dresses: '👗', 'Cotton Shirts': '👔', Jackets: '🧥', 'T-Shirts': '👕', Sweaters: '🧶', Trousers: '👖', Footwear: '👟', Accessories: '👜' };

function timeAgo(iso?: string): string {
  if (!iso) return 'new';
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)}h ago`;
  return `${Math.round(mins / 1440)}d ago`;
}

export function Dashboard({
  onProductClick,
  onScanClick,
  onBrowseClick,
  cartCount = 0,
  onCartClick,
  onImpactClick,
  onTrackOrder,
  onHelpClick,
  onAccountClick,
}: DashboardProps) {
  const { products } = useCatalog();
  const { user } = useAuth();
  const [stats, setStats] = useState<{ activeItems: number; wasteDivertedKg: number; itemsReturned: number } | null>(null);
  const [wardrobe, setWardrobe] = useState<{ id: string; productId: string; name: string; image: string; daysLeft: number; totalDays: number }[]>([]);
  useEffect(() => {
    if (!user) { setWardrobe([]); setStats(null); return; }
    api('GET', '/api/closet')
      .then((r) => { setStats(r.stats); return r; })
      .then((r) => setWardrobe(r.items.filter((i: any) => i.status === 'active').map((i: any) => ({
        id: i.id, productId: i.product.id, name: i.product.name, image: i.product.image, daysLeft: i.daysRemaining, totalDays: i.totalDays,
      }))))
      .catch(() => { setWardrobe([]); setStats(null); });
  }, [user]);
  // Real lifecycle alerts: garments within 30 days of the end of their service life
  const notifCount = wardrobe.filter((w) => w.daysLeft <= 30).length;

  const freshArrivals = [...products]
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
    .slice(0, 8)
    .map((p) => ({ id: p.id, name: p.name, price: p.price, image: p.image, ago: timeAgo(p.createdAt), baleOrigin: p.origin, isHot: p.grade === 'A' && p.price < 600 }));
  const counts = products.reduce<Record<string, number>>((m, p) => ({ ...m, [p.category]: (m[p.category] ?? 0) + 1 }), {});
  const trending = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([name, count]) => ({ name, count, emoji: CATEGORY_EMOJI[name] ?? '🛍️' }));

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-primary px-5 pt-5 pb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
              <Leaf size={17} className="text-primary" />
            </div>
            <div>
              <p className="text-white/60 leading-none" style={{ fontSize: '10px', letterSpacing: '0.08em' }}>GIKOMBA DIGITAL</p>
              <p className="text-white leading-tight" style={{ fontSize: '14px', fontWeight: 600 }}>Marketplace</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onCartClick}
              className="relative p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors"
            >
              <ShoppingCart size={19} className="text-white" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-400 rounded-full flex items-center justify-center text-white" style={{ fontSize: '9px', fontWeight: 700 }}>
                  {cartCount}
                </span>
              )}
            </button>
            <button
              onClick={onScanClick}
              title={notifCount > 0 ? `${notifCount} garment(s) near the end of their service life` : 'No new alerts'}
              aria-label="Service-life alerts"
              className="relative p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors"
            >
              <Bell size={19} className="text-white" />
              {notifCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-amber-400 rounded-full flex items-center justify-center text-white" style={{ fontSize: '9px', fontWeight: 700 }}>
                  {notifCount}
                </span>
              )}
            </button>
            <button
              onClick={onAccountClick}
              aria-label={user ? 'Account' : 'Sign in'}
              title={user ? user.name : 'Sign in'}
              className="relative p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors"
            >
              <User size={19} className="text-white" />
            </button>
          </div>
        </div>

        {/* Greeting */}
        <div className="mb-4">
          <p className="text-green-200" style={{ fontSize: '13px' }}>{user ? `${greeting()}, ${user.name.split(' ')[0]} 👋` : 'Welcome to GDM 👋'}</p>
          <p className="text-white" style={{ fontSize: '19px', fontWeight: 600, lineHeight: 1.3 }}>
            What are you shopping<br />for today?
          </p>
        </div>

        {/* Eco Credit Card */}
        <div className="bg-white/10 rounded-2xl p-4 border border-white/10">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-200" style={{ fontSize: '11px' }}>Your Eco-Credits</p>
              <p className="text-white" style={{ fontSize: '26px', fontWeight: 700 }}>
                {user ? user.pointsBalance.toLocaleString() : '—'} <span style={{ fontSize: '14px', fontWeight: 400 }}>pts</span>
              </p>
              <p className="text-green-200 mt-0.5" style={{ fontSize: '11px' }}>{user ? `≈ Ksh ${user.pointsBalance.toLocaleString()} store credit` : 'Sign in to see your Eco-Credits'}</p>
            </div>
            <div className="text-right">
              <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-1.5">
                <Leaf size={24} className="text-green-200" />
              </div>
              
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-3 gap-3">
            <div className="text-center">
              <p className="text-white" style={{ fontSize: '16px', fontWeight: 700 }}>{stats ? stats.activeItems : '—'}</p>
              <p className="text-green-200" style={{ fontSize: '10px' }}>Active Items</p>
            </div>
            <div className="text-center border-x border-white/10">
              <p className="text-white" style={{ fontSize: '16px', fontWeight: 700 }}>{stats ? `${stats.wasteDivertedKg}kg` : '—'}</p>
              <p className="text-green-200" style={{ fontSize: '10px' }}>Waste Saved</p>
            </div>
            <div className="text-center">
              <p className="text-white" style={{ fontSize: '16px', fontWeight: 700 }}>{stats ? stats.itemsReturned : '—'}</p>
              <p className="text-green-200" style={{ fontSize: '10px' }}>Items Returned</p>
            </div>
          </div>
        </div>
      </div>

      <div className="md:grid md:grid-cols-2 md:gap-x-4 md:px-3 md:items-start">
      {/* Quick Actions */}
      <div className="px-5 py-4 grid grid-cols-4 gap-3 md:col-span-full md:max-w-xl">
        {[
          { label: 'Browse All', icon: Package, action: onBrowseClick, bg: 'bg-primary/10', color: 'text-primary' },
          { label: 'Scan QR', icon: Recycle, action: onScanClick, bg: 'bg-emerald-50', color: 'text-emerald-600' },
          { label: 'My Impact', icon: TrendingUp, action: onImpactClick, bg: 'bg-blue-50', color: 'text-blue-600' },
          { label: 'Track Order', icon: ChevronRight, action: () => onTrackOrder?.(), bg: 'bg-amber-50', color: 'text-amber-600' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={item.action}
              className="flex flex-col items-center gap-2 active:scale-95 transition-transform"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${item.bg}`}>
                <Icon size={20} className={item.color} />
              </div>
              <span className="text-gray-600 leading-tight text-center" style={{ fontSize: '10px' }}>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Fresh Bale Arrivals */}
      <div className="mb-5 md:col-span-full">
        <div className="px-5 flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <h2 className="text-gray-900" style={{ fontSize: '15px', fontWeight: 600 }}>Fresh Bale Arrivals</h2>
          </div>
          <button
            onClick={onBrowseClick}
            className="text-primary flex items-center gap-1"
            style={{ fontSize: '12px', fontWeight: 500 }}
          >
            See all <ChevronRight size={13} />
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 px-5 scrollbar-none">
          {freshArrivals.map((item) => (
            <button
              key={item.id}
              onClick={() => onProductClick(item.id)}
              className="flex-shrink-0 w-36 bg-white rounded-xl overflow-hidden border border-gray-100 shadow-sm active:scale-95 transition-transform text-left"
            >
              <div className="relative h-36 bg-gray-100">
                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                {item.isHot && (
                  <div className="absolute top-2 left-2 bg-red-500 text-white rounded-lg px-2 py-0.5 flex items-center gap-1">
                    <Flame size={10} />
                    <span style={{ fontSize: '9px', fontWeight: 600 }}>HOT</span>
                  </div>
                )}
                <div className="absolute top-2 right-2 bg-white/90 rounded-lg px-1.5 py-0.5 flex items-center gap-1">
                  <Clock size={9} className="text-gray-500" />
                  <span style={{ fontSize: '9px' }} className="text-gray-600">{item.ago}</span>
                </div>
              </div>
              <div className="p-2.5">
                <p className="text-gray-900 truncate" style={{ fontSize: '11px', fontWeight: 600 }}>{item.name}</p>
                <p className="text-primary" style={{ fontSize: '13px', fontWeight: 700 }}>Ksh {item.price}</p>
                <p className="text-gray-400 truncate" style={{ fontSize: '9px' }}>{item.baleOrigin}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Trending Categories */}
      <div className="px-5 mb-5">
        <h2 className="text-gray-900 mb-3" style={{ fontSize: '15px', fontWeight: 600 }}>Trending Now</h2>
        <div className="space-y-2">
          {trending.map((cat) => (
            <button
              key={cat.name}
              onClick={onBrowseClick}
              className="w-full flex items-center gap-3 bg-white rounded-xl px-4 py-3 border border-gray-100 shadow-sm active:scale-98 transition-transform"
            >
              <span style={{ fontSize: '18px' }}>{cat.emoji}</span>
              <div className="flex-1 text-left">
                <p className="text-gray-900" style={{ fontSize: '13px', fontWeight: 500 }}>{cat.name}</p>
                <p className="text-gray-400" style={{ fontSize: '11px' }}>{cat.count} items available</p>
              </div>
              <ChevronRight size={14} className="text-gray-300" />
            </button>
          ))}
        </div>
      </div>

      {/* My Wardrobe (real closet items; hidden until the user has received a purchase) */}
      {wardrobe.length > 0 && (
      <div className="px-5 mb-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-gray-900" style={{ fontSize: '15px', fontWeight: 600 }}>My Wardrobe</h2>
          <button className="text-primary" style={{ fontSize: '12px', fontWeight: 500 }}>View All</button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-5 px-5 scrollbar-none">
          {wardrobe.map((item, idx) => {
            const pct = Math.round((item.daysLeft / item.totalDays) * 100);
            const color = pct > 50 ? 'bg-primary' : pct > 20 ? 'bg-amber-400' : 'bg-red-400';
            return (
              <button
                key={idx}
                onClick={() => onProductClick(item.productId)}
                className="flex-shrink-0 w-36 bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm active:scale-95 transition-transform text-left"
              >
                <div className="h-32 bg-gray-100">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="p-2.5">
                  <p className="text-gray-900 truncate mb-2" style={{ fontSize: '11px', fontWeight: 600 }}>{item.name}</p>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-gray-500" style={{ fontSize: '10px' }}>Life remaining</span>
                    <span className="text-gray-700" style={{ fontSize: '10px', fontWeight: 600 }}>{pct}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      )}

      {/* Scan CTA */}
      <div className="px-5 mb-5">
        <button
          onClick={onScanClick}
          className="w-full bg-primary text-white py-4 rounded-2xl flex items-center justify-center gap-3 shadow-lg active:scale-95 transition-transform"
          style={{ fontWeight: 600, fontSize: '15px' }}
        >
          <Recycle size={20} />
          Scan QR to Return & Earn EcoPoints
          <ArrowRight size={18} />
        </button>
      </div>

      {/* Impact Teaser */}
      <div className="px-5 mb-2">
        <button
          onClick={onImpactClick}
          className="w-full bg-gradient-to-r from-emerald-600 to-primary rounded-2xl p-4 text-left relative overflow-hidden active:scale-95 transition-transform"
        >
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/5 rounded-full" />
          <div className="absolute right-6 -bottom-4 w-16 h-16 bg-white/5 rounded-full" />
          <div className="flex items-center gap-2 mb-1">
            <Star size={14} className="text-yellow-300" />
            <p className="text-white/80" style={{ fontSize: '11px', fontWeight: 500, letterSpacing: '0.05em' }}>GDM IMPACT & VISION</p>
          </div>
          <p className="text-white" style={{ fontSize: '16px', fontWeight: 600, lineHeight: 1.3 }}>
            See how your purchases<br />drive real change
          </p>
          <div className="flex items-center gap-1.5 mt-3">
            <span className="text-green-200" style={{ fontSize: '12px' }}>View full report</span>
            <ArrowRight size={13} className="text-green-200" />
          </div>
        </button>
      </div>
      </div>
    </div>
  );
}
