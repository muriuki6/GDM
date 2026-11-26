import { useEffect, useState } from 'react';
import { Search, ArrowRight, ShieldCheck, QrCode, BadgeCheck, Recycle, Leaf, Shirt, Sparkles, Store } from 'lucide-react';
import { useCatalog, useAuth } from '@/app/api/store';
import { api } from '@/app/api/client';
import { ProductCard, INK, ksh } from './parts';

const EMOJI: Record<string, string> = { Denim: '👖', Dresses: '👗', 'Cotton Shirts': '👔', Jackets: '🧥', 'T-Shirts': '👕', Sweaters: '🧶', Trousers: '👖', Footwear: '👟', Accessories: '👜' };
interface Props { go: (s: string) => void; onProduct: (id: string) => void; onShop: (q?: string, category?: string) => void }

export function DesktopHome({ go, onProduct, onShop }: Props) {
  const { products } = useCatalog();
  const { user, requireAuth } = useAuth();
  const [q, setQ] = useState('');
  const [closet, setCloset] = useState<any>(null);
  const [impact, setImpact] = useState<any>(null);
  useEffect(() => { api('GET', '/api/impact').then(setImpact).catch(() => {}); }, []);
  useEffect(() => { if (user) api('GET', '/api/closet').then(setCloset).catch(() => setCloset(null)); else setCloset(null); }, [user]);

  const newest = [...products].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  const cats = Object.entries(products.reduce<Record<string, number>>((m, p) => ({ ...m, [p.category]: (m[p.category] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const collage = newest.slice(0, 3);

  return (
    <div>
      <style>{`@keyframes gdmFloat{0%,100%{transform:translateY(0) rotate(var(--r))}50%{transform:translateY(-12px) rotate(var(--r))}}`}</style>
      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden bg-[#0f2418]">
        <div className="absolute inset-0 opacity-90" style={{ background: 'radial-gradient(900px 500px at 78% 30%, rgba(74,144,98,.55), transparent 60%), radial-gradient(700px 420px at 8% 90%, rgba(232,176,75,.18), transparent 60%)' }} />
        <svg className="absolute -left-24 -top-24 opacity-[.07]" width="520" height="520" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="none" stroke="#fff" strokeWidth=".4" /><circle cx="50" cy="50" r="36" fill="none" stroke="#fff" strokeWidth=".4" /><circle cx="50" cy="50" r="24" fill="none" stroke="#fff" strokeWidth=".4" /></svg>
        <div className="relative max-w-[1360px] mx-auto px-8 pt-20 pb-28 grid grid-cols-[1.05fr_.95fr] gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 text-[12px] font-medium tracking-wide text-emerald-200 bg-white/10 ring-1 ring-white/15 rounded-full px-4 py-1.5"><Sparkles size={13} />Kenya's managed second-hand marketplace</span>
            <h1 className="mt-6 text-[68px] leading-[1.02] font-extrabold tracking-[-0.03em] text-white">Quality mitumba,<br /><span className="bg-gradient-to-r from-emerald-300 to-[#E8B04B] bg-clip-text text-transparent">verified &amp; trusted.</span></h1>
            <p className="mt-6 text-lg text-white/70 max-w-[520px] leading-relaxed">Every garment is graded at our quality-control hub, paid through M-Pesa escrow, and returned to the loop when its life ends.</p>
            <form onSubmit={(e) => { e.preventDefault(); onShop(q.trim()); }} className="mt-9 flex items-center gap-2 bg-white rounded-full p-2 pl-6 max-w-[560px] shadow-2xl shadow-black/30">
              <Search size={18} className="text-[#7a8a80]" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What are you looking for?" className="flex-1 h-11 bg-transparent outline-none text-[15px] placeholder:text-[#9aa8a0]" style={{ color: INK }} />
              <button className="h-11 px-7 rounded-full bg-[#2D5F3F] hover:bg-[#244e33] text-white font-semibold text-sm flex items-center gap-2 transition">Search <ArrowRight size={16} /></button>
            </form>
            <div className="mt-5 flex flex-wrap gap-2 max-w-[560px]">
              {cats.slice(0, 5).map(([c]) => <button key={c} onClick={() => onShop('', c)} className="text-[13px] text-white/80 bg-white/10 hover:bg-white/20 ring-1 ring-white/10 rounded-full px-4 py-1.5 transition">{EMOJI[c] ?? '🛍️'} {c}</button>)}
            </div>
            <div className="mt-10 flex items-center gap-6 text-white">
              <div><p className="text-3xl font-bold tracking-tight">{products.length}</p><p className="text-xs text-white/55 mt-0.5">verified items live</p></div>
              <span className="w-px h-10 bg-white/15" /><div><p className="text-3xl font-bold tracking-tight">{cats.length}</p><p className="text-xs text-white/55 mt-0.5">categories</p></div>
              {impact?.wasteDivertedKg > 0 && <><span className="w-px h-10 bg-white/15" /><div><p className="text-3xl font-bold tracking-tight">{impact.wasteDivertedKg}kg</p><p className="text-xs text-white/55 mt-0.5">returned to the Eco-Loop</p></div></>}
            </div>
          </div>
          {/* floating collage of real, newly listed items */}
          <div className="relative h-[520px]">
            {collage.map((p, i) => {
              const pos = [{ l: '2%', t: '14%', r: '-6deg', w: 240 }, { l: '34%', t: '0%', r: '4deg', w: 268 }, { l: '62%', t: '26%', r: '9deg', w: 236 }][i];
              return (
                <button key={p.id} onClick={() => onProduct(p.id)} className="absolute rounded-[28px] overflow-hidden bg-white shadow-2xl shadow-black/40 ring-4 ring-white/90 hover:z-20 hover:scale-[1.04] transition-transform text-left" style={{ left: pos.l, top: pos.t, width: pos.w, ['--r' as any]: pos.r, transform: `rotate(${pos.r})`, animation: `gdmFloat ${6 + i}s ease-in-out infinite` }}>
                  <div className="aspect-[3/4] bg-[#EEF1EC]"><img src={p.image} alt={p.name} className="w-full h-full object-cover" /></div>
                  <div className="p-3.5"><p className="text-[13px] font-semibold truncate" style={{ color: INK }}>{p.name}</p><p className="text-sm font-bold text-[#2D5F3F]">{ksh(p.price)}</p></div>
                </button>
              );
            })}
            <div className="absolute left-[4%] bottom-[2%] bg-white/95 backdrop-blur rounded-2xl px-4 py-3 shadow-2xl flex items-center gap-3"><span className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center"><ShieldCheck size={18} className="text-emerald-700" /></span><span><span className="block text-[13px] font-semibold" style={{ color: INK }}>M-Pesa escrow</span><span className="block text-[11px] text-[#7a8a80]">Held until you confirm</span></span></div>
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-8">
        {/* ───────── Trust strip ───────── */}
        <section className="-mt-10 relative z-10 grid grid-cols-4 gap-4">
          {[[ShieldCheck, 'Escrow-protected payments', 'Pay with M-Pesa; funds are released after you confirm'], [BadgeCheck, 'QC-graded at our hub', 'Every item inspected, graded A, B or C'], [QrCode, 'Digital Product Passport', 'Origin bale, fabric and service life on every item'], [Recycle, 'Return & earn EcoPoints', 'Close the loop and get store credit']].map(([Icon, t, d]: any) => (
            <div key={t} className="bg-white rounded-3xl p-6 ring-1 ring-black/5 shadow-[0_12px_32px_-16px_rgba(20,35,27,.25)]"><span className="w-11 h-11 rounded-2xl bg-[#2D5F3F]/10 flex items-center justify-center"><Icon size={20} className="text-[#2D5F3F]" /></span><p className="mt-4 font-semibold text-[15px]">{t}</p><p className="mt-1 text-[13px] text-[#6b7d72] leading-relaxed">{d}</p></div>
          ))}
        </section>

        {/* ───────── Categories ───────── */}
        <section className="mt-24">
          <div className="flex items-end justify-between"><div><p className="text-xs uppercase tracking-[0.18em] text-[#2D5F3F] font-semibold">Browse</p><h2 className="mt-2 text-4xl font-extrabold tracking-tight">Shop by category</h2></div><button onClick={() => onShop()} className="text-sm font-semibold text-[#2D5F3F] flex items-center gap-1.5 hover:gap-2.5 transition-all">All items <ArrowRight size={15} /></button></div>
          <div className="mt-8 grid grid-cols-5 gap-4">
            {cats.slice(0, 10).map(([c, n]) => (
              <button key={c} onClick={() => onShop('', c)} className="group text-left bg-white rounded-3xl p-5 ring-1 ring-black/5 hover:ring-[#2D5F3F]/40 hover:shadow-xl hover:-translate-y-0.5 transition-all">
                <span className="text-3xl">{EMOJI[c] ?? '🛍️'}</span>
                <p className="mt-6 font-semibold">{c}</p>
                <p className="text-xs text-[#7a8a80] mt-0.5 flex items-center justify-between">{n} {n === 1 ? 'item' : 'items'}<ArrowRight size={14} className="opacity-0 group-hover:opacity-100 -translate-x-1 group-hover:translate-x-0 transition-all text-[#2D5F3F]" /></p>
              </button>
            ))}
          </div>
        </section>

        {/* ───────── Fresh arrivals ───────── */}
        <section className="mt-24">
          <div className="flex items-end justify-between"><div><p className="text-xs uppercase tracking-[0.18em] text-[#2D5F3F] font-semibold">Just landed</p><h2 className="mt-2 text-4xl font-extrabold tracking-tight">Fresh bale arrivals</h2></div><button onClick={() => onShop()} className="text-sm font-semibold text-[#2D5F3F] flex items-center gap-1.5 hover:gap-2.5 transition-all">See everything <ArrowRight size={15} /></button></div>
          <div className="mt-8 grid grid-cols-4 gap-6">{newest.slice(0, 8).map((p) => <ProductCard key={p.id} p={p} onOpen={onProduct} />)}</div>
        </section>

        {/* ───────── Eco-Loop ───────── */}
        <section className="mt-24 rounded-[40px] bg-[#0f2418] text-white overflow-hidden relative">
          <div className="absolute -right-32 -bottom-32 w-[520px] h-[520px] rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="relative grid grid-cols-[1.2fr_.8fr] gap-12 p-14">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-emerald-300 font-semibold">The Eco-Loop</p>
              <h2 className="mt-3 text-4xl font-extrabold tracking-tight leading-tight">Buy it. Wear it.<br />Return it. Earn it back.</h2>
              <ol className="mt-10 grid grid-cols-2 gap-6">
                {[['Buy verified', 'Every item graded and passported'], ['Wear it', 'Track its service life in your closet'], ['Return it', 'Drop it at a GDM collection point'], ['Earn EcoPoints', '1 point = Ksh 1 off your next order']].map(([t, d], i) => (
                  <li key={t} className="flex gap-4"><span className="w-10 h-10 rounded-full bg-white/10 ring-1 ring-white/20 flex items-center justify-center text-sm font-bold flex-shrink-0">{i + 1}</span><span><span className="block font-semibold">{t}</span><span className="block text-sm text-white/60 mt-0.5">{d}</span></span></li>
                ))}
              </ol>
              <button onClick={() => go('return')} className="mt-10 h-12 px-7 rounded-full bg-white text-[#0f2418] font-semibold text-sm inline-flex items-center gap-2 hover:bg-emerald-50 transition">Start a return <ArrowRight size={16} /></button>
            </div>
            <div className="bg-white/[.07] backdrop-blur ring-1 ring-white/15 rounded-3xl p-7 self-center">
              {user ? (
                <>
                  <p className="text-sm text-white/60">Welcome back, {user.name.split(' ')[0]}</p>
                  <p className="mt-2 text-5xl font-extrabold tracking-tight">{user.pointsBalance.toLocaleString()}<span className="text-lg font-medium text-white/60 ml-2">pts</span></p>
                  <p className="text-sm text-emerald-200 mt-1">≈ {ksh(user.pointsBalance)} store credit</p>
                  <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                    {[[closet?.stats.activeItems, 'In closet'], [closet ? `${closet.stats.wasteDivertedKg}kg` : undefined, 'Saved'], [closet?.stats.itemsReturned, 'Returned']].map(([v, l]: any) => <div key={l} className="bg-white/10 rounded-2xl py-3"><p className="text-lg font-bold">{v ?? '—'}</p><p className="text-[11px] text-white/55">{l}</p></div>)}
                  </div>
                </>
              ) : (
                <>
                  <span className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center"><Leaf size={22} /></span>
                  <p className="mt-5 text-xl font-bold">Your Eco-Credits live here</p>
                  <p className="mt-2 text-sm text-white/60">Sign in to see your points, closet and returns.</p>
                  <button onClick={() => requireAuth()} className="mt-6 h-11 px-6 rounded-full bg-emerald-400 text-[#0f2418] font-semibold text-sm hover:bg-emerald-300 transition">Sign in</button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ───────── Sell ───────── */}
        <section className="mt-24 rounded-[40px] bg-gradient-to-br from-[#F3E9D2] to-[#E9D9AE] p-14 flex items-center justify-between">
          <div className="max-w-xl"><p className="text-xs uppercase tracking-[0.18em] text-[#6b4e0e] font-semibold">For traders</p><h2 className="mt-3 text-4xl font-extrabold tracking-tight text-[#3a2a05]">Sell to the whole country from your stall.</h2><p className="mt-3 text-[#5c4710]">List your stock, get it quality-checked, and be paid through escrow with a digital ledger you can show your bank.</p></div>
          <button onClick={() => go('seller')} className="h-13 px-8 py-3.5 rounded-full bg-[#3a2a05] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-black transition flex-shrink-0"><Store size={17} />Start selling</button>
        </section>
      </div>
    </div>
  );
}
