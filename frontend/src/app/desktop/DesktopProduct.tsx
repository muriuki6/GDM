import { useEffect, useState } from 'react';
import { ChevronRight, ShieldCheck, Recycle, BadgeCheck, Ruler, MapPin, Leaf, Hourglass, ScanLine, ArrowLeft } from 'lucide-react';
import { useCatalog } from '@/app/api/store';
import { useRules } from '@/app/api/rules';
import { api } from '@/app/api/client';
import { ProductCard, GradeChip, INK, ksh } from './parts';

interface Props { productId: string; onBack: () => void; onOpen: (id: string) => void; onBuy: () => void; onFit: () => void }

export function DesktopProduct({ productId, onBack, onOpen, onBuy, onFit }: Props) {
  const { products, loading } = useCatalog();
  const { value, provisional } = useRules();
  const p = products.find((x) => x.id === productId);
  const [tab, setTab] = useState<'details' | 'passport'>('details');
  const [passport, setPassport] = useState<any>(null);
  useEffect(() => { setPassport(null); if (productId) api('GET', `/api/products/${productId}/passport`).then(setPassport).catch(() => {}); }, [productId]);

  if (!p) return (
    <div className="max-w-[1360px] mx-auto px-8 py-32 text-center"><p className="text-lg text-[#6b7d72]">{loading ? 'Loading item…' : 'This item is no longer available.'}</p><button onClick={onBack} className="mt-6 h-11 px-6 rounded-full bg-[#14231b] text-white text-sm font-semibold">Back to shop</button></div>
  );
  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);
  const apparel = !['Accessories', 'Footwear'].includes(p.category);
  const hours = value('escrowReleaseHours') as number | undefined;

  return (
    <div className="max-w-[1360px] mx-auto px-8 pt-8 pb-8">
      <nav className="flex items-center gap-2 text-sm text-[#6b7d72]">
        <button onClick={onBack} className="flex items-center gap-1.5 hover:text-[#14231b]"><ArrowLeft size={15} />Shop</button><ChevronRight size={14} /><span>{p.category}</span><ChevronRight size={14} /><span className="text-[#14231b] font-medium truncate">{p.name}</span>
      </nav>

      <div className="mt-8 grid grid-cols-[1.05fr_.95fr] gap-14 items-start">
        {/* gallery */}
        <div className="sticky top-[100px]">
          <div className="relative rounded-[36px] overflow-hidden bg-[#EEF1EC] aspect-[4/5] ring-1 ring-black/5 shadow-[0_30px_60px_-30px_rgba(20,35,27,.4)]">
            <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
            <div className="absolute top-5 left-5 flex gap-2"><GradeChip grade={p.grade} />{p.isEcoCertified && <span className="bg-white/90 backdrop-blur text-emerald-700 text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1"><Leaf size={11} />Eco-certified</span>}</div>
            <div className="absolute bottom-5 left-5 right-5 bg-white/90 backdrop-blur-md rounded-2xl p-4 flex items-center gap-3"><ScanLine size={20} className="text-[#2D5F3F]" /><div className="text-sm"><p className="font-semibold">GDM verified &amp; QC approved</p><p className="text-xs text-[#6b7d72]">Inspected at our quality-control hub before listing</p></div></div>
          </div>
        </div>

        {/* details + purchase */}
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#2D5F3F] font-semibold">{p.category}</p>
          <h1 className="mt-2 text-[44px] leading-[1.08] font-extrabold tracking-tight">{p.name}</h1>
          {p.vendor && <p className="mt-3 flex items-center gap-2 text-sm text-[#4b5d52]"><span className="w-7 h-7 rounded-full bg-[#2D5F3F] text-white text-xs font-bold flex items-center justify-center">{p.vendor.name[0]}</span>{p.vendor.name}{p.vendor.isPro && <span className="flex items-center gap-1 text-[11px] bg-[#F3E9D2] text-[#6b4e0e] font-semibold px-2 py-0.5 rounded-full"><BadgeCheck size={12} />GDM Pro</span>}<span className="flex items-center gap-1 text-[#8a998f]"><MapPin size={13} />{p.vendor.location}</span></p>}

          <div className="mt-8 rounded-[28px] bg-white ring-1 ring-black/5 shadow-[0_20px_50px_-24px_rgba(20,35,27,.35)] p-7">
            <div className="flex items-baseline justify-between"><p className="text-4xl font-extrabold tracking-tight text-[#2D5F3F]">{ksh(p.price)}</p><p className="text-xs text-[#8a998f]">one-of-a-kind item</p></div>
            <button onClick={onBuy} className="mt-6 w-full h-14 rounded-2xl bg-[#2D5F3F] hover:bg-[#244e33] text-white font-semibold text-[15px] flex items-center justify-center gap-2.5 shadow-xl shadow-emerald-900/25 active:scale-[.99] transition"><ShieldCheck size={19} />Buy with M-Pesa escrow</button>
            {apparel && <button onClick={onFit} className="mt-3 w-full h-12 rounded-2xl ring-1 ring-black/10 hover:ring-black/30 text-sm font-semibold flex items-center justify-center gap-2 transition"><Ruler size={16} />Will it fit me?</button>}
            <ul className="mt-6 space-y-3 text-[13px] text-[#4b5d52]">
              <li className="flex gap-3"><ShieldCheck size={17} className="text-[#2D5F3F] flex-shrink-0 mt-0.5" /><span>Your payment is held in escrow{hours ? `; the seller is paid ${hours} hours after you confirm delivery` : ''}.</span></li>
              <li className="flex gap-3"><Hourglass size={17} className="text-[#2D5F3F] flex-shrink-0 mt-0.5" /><span>Service life <strong>{p.serviceLife} months</strong>, counted from delivery.</span></li>
              <li className="flex gap-3"><Recycle size={17} className="text-[#2D5F3F] flex-shrink-0 mt-0.5" /><span>Earn up to <strong>{p.returnPointsEstimate ?? 0} EcoPoints</strong> when you return it{provisional('returnPointsRate') ? ' (provisional rate)' : ''}.</span></li>
            </ul>
          </div>

          <div className="mt-10">
            <div className="flex gap-8 border-b border-black/10">{(['details', 'passport'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`pb-3 text-sm font-semibold -mb-px border-b-2 transition ${tab === t ? 'border-[#2D5F3F] text-[#14231b]' : 'border-transparent text-[#8a998f] hover:text-[#14231b]'}`}>{t === 'details' ? 'Details' : 'Digital Passport'}</button>)}</div>
            {tab === 'details' ? (
              <div className="mt-6 space-y-6">
                <p className="text-[15px] leading-relaxed text-[#4b5d52]">{p.fabricType} garment from {p.origin}. Inspected, graded {p.grade} and measured at the GDM quality-control hub.</p>
                {Object.keys(p.measurements).length > 0 && (
                  <div><p className="text-xs uppercase tracking-wider text-[#8a998f] font-semibold mb-3">Measurements</p><div className="grid grid-cols-4 gap-3">{Object.entries(p.measurements).map(([k, v]) => <div key={k} className="bg-[#F4F2EC] rounded-2xl p-4 text-center"><p className="text-lg font-bold">{v as number}<span className="text-xs font-medium text-[#8a998f]"> cm</span></p><p className="text-[11px] capitalize text-[#6b7d72] mt-0.5">{k}</p></div>)}</div></div>
                )}
                <div><p className="text-xs uppercase tracking-wider text-[#8a998f] font-semibold mb-2">Condition</p>{p.defects.length ? <ul className="list-disc pl-5 text-sm text-[#4b5d52] space-y-1">{p.defects.map((d: string) => <li key={d}>{d}</li>)}</ul> : <p className="text-sm text-[#4b5d52]">No defects recorded.</p>}</div>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-3">
                {passport ? ([['Passport ID', passport.passportId], ['Origin bale', passport.originBale], ['Importer ID', passport.importerId], ['Fabric', passport.fabricType], ['Predicted service life', `${passport.predictedServiceLifeMonths} months`], ['Transparency score', `${passport.transparencyScore}/100`], ['KEBS certified', passport.kebsCertified ? 'Yes' : 'Not recorded']] as const).map(([k, v]) => <div key={k} className="bg-[#F4F2EC] rounded-2xl p-4"><p className="text-[11px] uppercase tracking-wider text-[#8a998f]">{k}</p><p className="mt-1 font-semibold text-sm break-all">{v}</p></div>) : <p className="text-sm text-[#8a998f]">Loading passport…</p>}
              </div>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24"><h2 className="text-3xl font-extrabold tracking-tight">You may also like</h2><div className="mt-8 grid grid-cols-4 gap-6">{related.map((r) => <ProductCard key={r.id} p={r} onOpen={onOpen} />)}</div></section>
      )}
    </div>
  );
}
