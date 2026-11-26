import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Search, Leaf, ShoppingBag, LogOut, ChevronDown, Package, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/app/api/store';
import { INK } from './parts';

interface Props { screen: string; go: (s: string) => void; onSearch: (q: string) => void; onTrack: () => void; children: ReactNode }

export function DesktopShell({ screen, go, onSearch, onTrack, children }: Props) {
  const { user, logout, requireAuth } = useAuth();
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setMenu(false); }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f); }, []);

  const nav = [
    { id: 'dashboard', label: 'Home' }, { id: 'browse', label: 'Shop' }, { id: 'return', label: 'Eco-Loop' }, { id: 'impact', label: 'Impact' },
    { id: user?.role === 'admin' ? 'admin' : 'seller', label: user?.role === 'admin' ? 'Operations' : 'Sell on GDM' },
  ];
  const active = screen === 'product' || screen === 'fit' ? 'browse' : screen === 'admin' ? 'admin' : screen;

  return (
    <div className="min-h-screen bg-[#FAF8F3]" style={{ color: INK }}>
      <header className="sticky top-0 z-40 bg-[#FAF8F3]/85 backdrop-blur-xl border-b border-black/5">
        <div className="max-w-[1360px] mx-auto px-8 h-[76px] flex items-center gap-4 xl:gap-8">
          <button onClick={() => go('dashboard')} className="flex items-center gap-3 flex-shrink-0">
            <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#2D5F3F] to-[#163a28] flex items-center justify-center shadow-lg shadow-emerald-900/20"><Leaf size={22} className="text-white" /></span>
            <span className="text-left leading-tight"><span className="block text-[19px] font-extrabold tracking-tight">GDM</span><span className="block text-[10px] uppercase tracking-[0.18em] text-[#6b7d72]">Gikomba Digital Marketplace</span></span>
          </button>
          <nav className="flex items-center gap-1 ml-4">
            {nav.map((n) => (
              <button key={n.id} onClick={() => go(n.id)} className={`relative px-3.5 xl:px-4 py-2 rounded-full text-[14px] font-medium whitespace-nowrap transition-colors ${active === n.id ? 'text-[#2D5F3F] bg-[#2D5F3F]/10' : 'text-[#4b5d52] hover:text-[#14231b] hover:bg-black/5'}`}>{n.label}</button>
            ))}
          </nav>
          <form className="ml-auto relative w-[220px] xl:w-[300px]" onSubmit={(e) => { e.preventDefault(); onSearch(q.trim()); }}>
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#7a8a80]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search denim, jackets, sellers…" className="w-full h-11 pl-10 pr-4 rounded-full bg-white ring-1 ring-black/10 focus:ring-2 focus:ring-[#2D5F3F]/40 outline-none text-sm placeholder:text-[#9aa8a0]" />
          </form>
          {user && (
            <button onClick={() => go('return')} title="Your EcoPoints" className="flex items-center gap-2 h-11 px-4 whitespace-nowrap rounded-full bg-[#F3E9D2] text-[#6b4e0e] text-sm font-semibold hover:brightness-95 transition">
              <Leaf size={15} />{user.pointsBalance.toLocaleString()} pts
            </button>
          )}
          <button onClick={onTrack} title="Track your latest order" className="w-11 h-11 rounded-full bg-white ring-1 ring-black/10 flex items-center justify-center hover:ring-black/25 transition"><Package size={18} /></button>
          <div ref={ref} className="relative">
            {user ? (
              <>
                <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 h-11 pl-1.5 pr-3 rounded-full bg-white ring-1 ring-black/10 hover:ring-black/25 transition">
                  <span className="w-8 h-8 rounded-full bg-[#2D5F3F] text-white text-sm font-bold flex items-center justify-center">{user.name[0]?.toUpperCase()}</span>
                  <ChevronDown size={14} className="text-[#6b7d72]" />
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white ring-1 ring-black/10 shadow-2xl p-2">
                    <div className="px-3 py-3 border-b border-black/5">
                      <p className="font-semibold text-sm">{user.name}</p>
                      <p className="text-xs text-[#7a8a80]">+{user.phone}</p>
                      <span className="inline-block mt-2 text-[10px] uppercase tracking-wider bg-[#2D5F3F]/10 text-[#2D5F3F] px-2 py-0.5 rounded-full font-semibold">{user.role}</span>
                    </div>
                    <button onClick={() => { setMenu(false); logout(); go('dashboard'); }} className="w-full flex items-center gap-2 px-3 py-2.5 mt-1 rounded-xl text-sm text-red-600 hover:bg-red-50"><LogOut size={15} />Sign out</button>
                  </div>
                )}
              </>
            ) : (
              <button onClick={() => requireAuth()} className="h-11 px-6 rounded-full bg-[#14231b] text-white text-sm font-semibold hover:bg-black transition shadow-lg shadow-black/10">Sign in</button>
            )}
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="mt-24 bg-[#0f2418] text-white/70">
        <div className="max-w-[1360px] mx-auto px-8 py-14 grid grid-cols-4 gap-12">
          <div className="col-span-2">
            <div className="flex items-center gap-3 text-white"><span className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center"><Leaf size={20} /></span><span className="text-xl font-extrabold tracking-tight">GDM</span></div>
            <p className="mt-4 max-w-md text-sm leading-relaxed">Kenya's managed second-hand clothing marketplace. Every item is quality-checked at our hub, paid through M-Pesa escrow, and carries a Digital Product Passport.</p>
            <p className="mt-6 flex items-center gap-2 text-xs text-white/50"><ShieldCheck size={14} />Payments are held in escrow until you confirm your order.</p>
          </div>
          <div><p className="text-white font-semibold text-sm mb-4">Marketplace</p><ul className="space-y-2.5 text-sm"><li><button onClick={() => go('browse')} className="hover:text-white">Shop all</button></li><li><button onClick={() => go('impact')} className="hover:text-white">Our impact</button></li><li><button onClick={onTrack} className="hover:text-white">Track an order</button></li></ul></div>
          <div><p className="text-white font-semibold text-sm mb-4">Circular economy</p><ul className="space-y-2.5 text-sm"><li><button onClick={() => go('return')} className="hover:text-white">Return &amp; earn EcoPoints</button></li><li><button onClick={() => go('seller')} className="hover:text-white">Sell on GDM</button></li></ul></div>
        </div>
        <div className="border-t border-white/10"><div className="max-w-[1360px] mx-auto px-8 py-5 text-xs text-white/40 flex justify-between"><span>© {new Date().getFullYear()} Gikomba Digital Marketplace</span><span>Nairobi, Kenya</span></div></div>
      </footer>
    </div>
  );
}
