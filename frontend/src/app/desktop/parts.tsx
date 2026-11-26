import { Leaf, BadgeCheck } from 'lucide-react';
import type { Product } from '@/app/types';

export const INK = '#14231b';
export const ksh = (n: number) => `Ksh ${n.toLocaleString()}`;

export function GradeChip({ grade }: { grade: string }) {
  const tone = grade === 'A' ? 'bg-emerald-500' : grade === 'B' ? 'bg-amber-500' : 'bg-orange-500';
  return <span className={`${tone} text-white text-[11px] font-semibold tracking-wide px-2.5 py-1 rounded-full`}>Grade {grade}</span>;
}

/** Premium product card used on the desktop home and shop. */
export function ProductCard({ p, onOpen }: { p: Product; onOpen: (id: string) => void }) {
  return (
    <button onClick={() => onOpen(p.id)} className="group text-left rounded-3xl bg-white ring-1 ring-black/5 shadow-[0_1px_2px_rgba(20,35,27,.04),0_8px_24px_-12px_rgba(20,35,27,.12)] hover:shadow-[0_2px_4px_rgba(20,35,27,.06),0_24px_48px_-16px_rgba(20,35,27,.25)] hover:-translate-y-1 transition-all duration-300 overflow-hidden">
      <div className="relative aspect-[4/5] bg-[#EEF1EC] overflow-hidden">
        <img src={p.image} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
        <div className="absolute top-3 left-3 flex gap-1.5"><GradeChip grade={p.grade} />{p.isEcoCertified && <span className="bg-white/90 backdrop-blur text-emerald-700 text-[11px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1"><Leaf size={11} />Eco</span>}</div>
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <span className="absolute bottom-3 right-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all bg-white text-[13px] font-semibold px-3.5 py-1.5 rounded-full shadow">View item</span>
      </div>
      <div className="p-4">
        <p className="text-[11px] uppercase tracking-[0.12em] text-[#7a8a80]">{p.category}</p>
        <p className="mt-1 font-semibold text-[15px] leading-snug truncate" style={{ color: INK }}>{p.name}</p>
        <div className="mt-2 flex items-end justify-between">
          <p className="text-lg font-bold text-[#2D5F3F]">{ksh(p.price)}</p>
          <p className="text-[11px] text-[#7a8a80] flex items-center gap-1 truncate max-w-[55%]">{p.vendor?.isPro && <BadgeCheck size={13} className="text-[#2D5F3F] flex-shrink-0" />}<span className="truncate">{p.vendor?.name}</span></p>
        </div>
      </div>
    </button>
  );
}
