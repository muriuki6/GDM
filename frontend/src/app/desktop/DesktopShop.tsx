import { useMemo, useState } from 'react';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { useCatalog, CatalogState } from '@/app/api/store';
import { ProductCard, INK } from './parts';

interface Props { initialQuery?: string; initialCategory?: string; onProduct: (id: string) => void }
const SORTS = [['newest', 'Newest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low']] as const;

export function DesktopShop({ initialQuery = '', initialCategory = 'All', onProduct }: Props) {
  const { products } = useCatalog();
  const [q, setQ] = useState(initialQuery);
  const [cat, setCat] = useState(initialCategory || 'All');
  const [grades, setGrades] = useState<string[]>([]);
  const [eco, setEco] = useState(false);
  const [min, setMin] = useState(''); const [max, setMax] = useState('');
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>('newest');

  const cats = useMemo(() => Object.entries(products.reduce<Record<string, number>>((m, p) => ({ ...m, [p.category]: (m[p.category] ?? 0) + 1 }), {})).sort(), [products]);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const out = products.filter((p) => (cat === 'All' || p.category === cat) && (!grades.length || grades.includes(p.grade)) && (!eco || p.isEcoCertified)
      && (!min || p.price >= Number(min)) && (!max || p.price <= Number(max)) && (!s || `${p.name} ${p.category} ${p.fabricType} ${p.vendor?.name ?? ''}`.toLowerCase().includes(s)));
    return out.sort((a, b) => sort === 'price_asc' ? a.price - b.price : sort === 'price_desc' ? b.price - a.price : (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  }, [products, q, cat, grades, eco, min, max, sort]);
  const dirty = q || cat !== 'All' || grades.length || eco || min || max;
  const clear = () => { setQ(''); setCat('All'); setGrades([]); setEco(false); setMin(''); setMax(''); };

  return (
    <CatalogState>
      <div className="max-w-[1360px] mx-auto px-8 pt-12 pb-8">
        <p className="text-xs uppercase tracking-[0.18em] text-[#2D5F3F] font-semibold">Marketplace</p>
        <div className="flex items-end justify-between"><h1 className="mt-2 text-5xl font-extrabold tracking-tight">{cat === 'All' ? 'All items' : cat}</h1>
          <label className="flex items-center gap-2 text-sm text-[#4b5d52]">Sort<select value={sort} onChange={(e) => setSort(e.target.value as any)} className="h-10 rounded-full bg-white ring-1 ring-black/10 px-4 text-sm outline-none">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        </div>
        <div className="mt-10 grid grid-cols-[270px_1fr] gap-10 items-start">
          <aside className="sticky top-[100px] bg-white rounded-3xl p-6 ring-1 ring-black/5 space-y-7">
            <div className="flex items-center justify-between"><p className="font-semibold flex items-center gap-2"><SlidersHorizontal size={16} />Filters</p>{dirty ? <button onClick={clear} className="text-xs text-[#2D5F3F] font-semibold flex items-center gap-1"><X size={12} />Clear</button> : null}</div>
            <div className="relative"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7a8a80]" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F4F2EC] outline-none text-sm focus:ring-2 focus:ring-[#2D5F3F]/30" style={{ color: INK }} /></div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#7a8a80] mb-3 font-semibold">Category</p>
              <ul className="space-y-1">
                {[['All', products.length] as const, ...cats].map(([c, n]) => (
                  <li key={c}><button onClick={() => setCat(c)} className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition ${cat === c ? 'bg-[#2D5F3F] text-white font-semibold' : 'hover:bg-[#F4F2EC]'}`}><span>{c}</span><span className={`text-xs ${cat === c ? 'text-white/70' : 'text-[#9aa8a0]'}`}>{n}</span></button></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#7a8a80] mb-3 font-semibold">Grade</p>
              <div className="flex gap-2">{['A', 'B', 'C'].map((g) => <button key={g} onClick={() => setGrades((x) => x.includes(g) ? x.filter((y) => y !== g) : [...x, g])} className={`flex-1 h-10 rounded-xl text-sm font-semibold ring-1 transition ${grades.includes(g) ? 'bg-[#14231b] text-white ring-[#14231b]' : 'ring-black/10 hover:ring-black/30'}`}>{g}</button>)}</div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#7a8a80] mb-3 font-semibold">Price (Ksh)</p>
              <div className="flex items-center gap-2"><input value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} placeholder="Min" className="w-full h-10 px-3 rounded-xl bg-[#F4F2EC] text-sm outline-none" /><span className="text-[#9aa8a0]">–</span><input value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} placeholder="Max" className="w-full h-10 px-3 rounded-xl bg-[#F4F2EC] text-sm outline-none" /></div>
            </div>
            <label className="flex items-center justify-between cursor-pointer"><span className="text-sm font-medium">Eco-certified only</span><input type="checkbox" checked={eco} onChange={(e) => setEco(e.target.checked)} className="w-5 h-5 accent-[#2D5F3F]" /></label>
          </aside>
          <section>
            <p className="text-sm text-[#6b7d72] mb-5">{list.length} {list.length === 1 ? 'item' : 'items'}</p>
            {list.length === 0 ? (
              <div className="bg-white rounded-3xl p-16 text-center ring-1 ring-black/5"><p className="text-xl font-bold">Nothing matches those filters</p><p className="text-sm text-[#6b7d72] mt-2">Try a different category or clear the filters.</p><button onClick={clear} className="mt-6 h-11 px-6 rounded-full bg-[#14231b] text-white text-sm font-semibold">Clear filters</button></div>
            ) : (
              <div className="grid grid-cols-3 gap-6">{list.map((p) => <ProductCard key={p.id} p={p} onOpen={onProduct} />)}</div>
            )}
          </section>
        </div>
      </div>
    </CatalogState>
  );
}
