/**
 * Vendor-side workflows used by the Seller Dashboard tabs:
 *  - NewListingForm / ListingsPanel: submit garments for QC (they go live only after a GDM QC specialist approves them)
 *  - OrdersPanel: hand paid orders over to the GDM hub ("dispatch")
 *  - PayoutsPanel: withdraw released earnings to your own M-Pesa number (B2C)
 * All figures come from the API.
 */
import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { api } from '@/app/api/client';
import { useRules } from '@/app/api/rules';

const field = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white';
const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
const STATUS_TONE: Record<string, string> = { active: 'bg-success text-white', pending_qc: 'bg-amber-500 text-white', rejected: 'bg-red-500 text-white', sold: 'bg-gray-500 text-white', reserved: 'bg-blue-500 text-white' };

// ------------------------------------------------------------------ listings
export function ListingsPanel() {
  const [items, setItems] = useState<any[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => api('GET', '/api/vendor/products').then(setItems).catch((e) => setError(errText(e))), []);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Your listings</h3>
        {!adding && <Button size="sm" onClick={() => setAdding(true)}>Add item</Button>}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {adding && <NewListingForm onDone={() => { setAdding(false); load(); }} />}
      {items && items.length === 0 && !adding && <p className="text-sm text-muted-foreground">No listings yet. Add your first item: it goes live after GDM quality control.</p>}
      <div className="grid gap-3 lg:grid-cols-2">
        {items?.map((p) => (
          <Card key={p.id}>
            <CardContent className="pt-5 flex gap-3">
              <img src={p.image} alt="" className="w-16 h-16 rounded-lg object-cover flex-shrink-0 bg-gray-100" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.category} · Grade {p.grade} · Ksh {p.price.toLocaleString()}</p>
                <Badge className={`mt-1.5 ${STATUS_TONE[p.status] ?? ''}`}>{p.status === 'pending_qc' ? 'Awaiting QC' : p.status}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function NewListingForm({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ name: '', category: '', price: '', image: '', grade: 'A', serviceLife: '', fabricType: '', origin: '', importerId: '', chest: '', length: '', shoulders: '', waist: '', defects: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string) => (e: any) => setF((p) => ({ ...p, [k]: e.target.value }));
  const num = (s: string) => (s === '' ? undefined : Number(s));

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      await api('POST', '/api/vendor/products', {
        name: f.name, category: f.category, price: num(f.price), image: f.image, grade: f.grade, serviceLife: num(f.serviceLife),
        fabricType: f.fabricType, origin: f.origin, importerId: f.importerId,
        measurements: { chest: num(f.chest), length: num(f.length), shoulders: num(f.shoulders), waist: num(f.waist) },
        defects: f.defects.split(',').map((d) => d.trim()).filter(Boolean),
      });
      onDone();
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };
  const ready = f.name && f.category && f.price && f.image && f.serviceLife && f.fabricType && f.origin && f.importerId;

  return (
    <Card className="border-2 border-primary/20">
      <CardHeader><CardTitle className="text-base">New item</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 lg:grid-cols-2">
          <label className="text-xs text-gray-600">Item name<input className={field} value={f.name} onChange={set('name')} maxLength={100} /></label>
          <label className="text-xs text-gray-600">Category<input className={field} value={f.category} onChange={set('category')} placeholder="e.g. Denim, Dresses" maxLength={50} /></label>
          <label className="text-xs text-gray-600">Price (Ksh)<input className={field} inputMode="numeric" value={f.price} onChange={set('price')} /></label>
          <label className="text-xs text-gray-600">Grade
            <select className={field} value={f.grade} onChange={set('grade')}><option>A</option><option>B</option><option>C</option></select>
          </label>
          <label className="text-xs text-gray-600">Photo link (https://…)<input className={field} value={f.image} onChange={set('image')} /></label>
          <label className="text-xs text-gray-600">Expected service life (months)<input className={field} inputMode="numeric" value={f.serviceLife} onChange={set('serviceLife')} /></label>
          <label className="text-xs text-gray-600">Fabric<input className={field} value={f.fabricType} onChange={set('fabricType')} maxLength={80} /></label>
          <label className="text-xs text-gray-600">Origin bale<input className={field} value={f.origin} onChange={set('origin')} placeholder="e.g. UK Bale #2847" maxLength={80} /></label>
          <label className="text-xs text-gray-600">Importer ID<input className={field} value={f.importerId} onChange={set('importerId')} maxLength={40} /></label>
        </div>
        <div>
          <p className="text-xs text-gray-600 mb-1">Measurements (cm), used for fit matching</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {(['chest', 'length', 'shoulders', 'waist'] as const).map((k) => (
              <input key={k} className={field} inputMode="numeric" placeholder={k} value={(f as any)[k]} onChange={set(k)} />
            ))}
          </div>
        </div>
        <label className="text-xs text-gray-600 block">Defects, comma separated (leave blank if none)<input className={field} value={f.defects} onChange={set('defects')} /></label>
        <p className="text-xs text-muted-foreground">A GDM QC specialist inspects the item, confirms the grade, service life and measurements, and issues the Digital Product Passport before it goes live.</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <Button className="flex-1" disabled={busy || !ready} onClick={submit}>{busy ? 'Submitting…' : 'Submit for QC'}</Button>
          <Button variant="outline" disabled={busy} onClick={onDone}>Cancel</Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ------------------------------------------------------------------ orders / dispatch
const ORDER_LABEL: Record<string, string> = { pending_payment: 'Awaiting payment', in_escrow: 'Paid: ready to hand over', dispatched: 'Handed to hub', delivered: 'Delivered', confirmed: 'Buyer confirmed', released: 'Paid out', disputed: 'Disputed', refunded: 'Refunded', cancelled: 'Cancelled', expired: 'Expired' };

export function OrdersPanel() {
  const [orders, setOrders] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(() => api('GET', '/api/vendor/orders').then((o) => setOrders(o.filter((x: any) => !['pending_payment', 'expired'].includes(x.status)))).catch((e) => setError(errText(e))), []);
  useEffect(() => { load(); }, [load]);
  const dispatch = async (id: string) => {
    setBusy(id); setError(null);
    try { await api('PATCH', `/api/orders/${id}/status`, { status: 'dispatched' }); await load(); } catch (e) { setError(errText(e)); } finally { setBusy(null); }
  };
  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-sm">Orders</h3>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {orders && orders.length === 0 && <p className="text-sm text-muted-foreground">No paid orders yet.</p>}
      <div className="grid gap-3 lg:grid-cols-2">
        {orders?.map((o) => (
          <Card key={o.id}>
            <CardContent className="pt-5 space-y-2">
              <div className="flex gap-3">
                <img src={o.product.image} alt="" className="w-14 h-14 rounded-lg object-cover flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{o.product.name}</p>
                  <p className="text-xs font-mono text-primary">{o.id}</p>
                  <p className="text-xs text-muted-foreground">You receive Ksh {o.vendorAmount.toLocaleString()} (after {o.commission.toLocaleString()} fee)</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline">{ORDER_LABEL[o.status] ?? o.status}</Badge>
                {o.status === 'in_escrow' && <Button size="sm" disabled={busy === o.id} onClick={() => dispatch(o.id)}>{busy === o.id ? 'Saving…' : 'Mark as handed to hub'}</Button>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ payouts
const PAYOUT_LABEL: Record<string, string> = { pending_approval: 'Awaiting approval', queued: 'Queued', processing: 'Sending…', success: 'Paid', failed: 'Failed', rejected: 'Rejected' };

export function PayoutsPanel({ available, onChanged }: { available: number; onChanged: () => void }) {
  const { value: rule } = useRules();
  const min = rule('payoutMinKes') as number | undefined;
  const [amount, setAmount] = useState('');
  const [payouts, setPayouts] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const load = useCallback(() => api('GET', '/api/vendor/payouts').then(setPayouts).catch(() => {}), []);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);

  const request = async () => {
    setBusy(true); setError(null);
    try {
      await api('POST', '/api/vendor/payouts', { amount: Number(amount) }, { 'Idempotency-Key': key });
      setAmount(''); setKey(crypto.randomUUID()); await load(); onChanged();
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  };

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Withdraw to M-Pesa</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm">Available: <strong className="text-success">Ksh {available.toLocaleString()}</strong></p>
        <div className="flex gap-2">
          <input className={field} inputMode="numeric" placeholder={min ? `Amount (min Ksh ${min})` : 'Amount'} value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} />
          <Button disabled={busy || !amount || Number(amount) > available} onClick={request}>{busy ? 'Requesting…' : 'Withdraw'}</Button>
        </div>
        <p className="text-xs text-muted-foreground">Paid to the M-Pesa number you registered with. A GDM admin approves each withdrawal first.</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {payouts.length > 0 && (
          <ul className="divide-y text-sm">
            {payouts.slice(0, 8).map((p) => (
              <li key={p.id} className="py-2 flex items-center justify-between gap-2">
                <span>Ksh {p.amount.toLocaleString()} <span className="text-xs text-muted-foreground">{new Date(p.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span></span>
                <span className="flex items-center gap-2">
                  {p.receipt && <span className="text-xs font-mono text-muted-foreground">{p.receipt}</span>}
                  <Badge variant="outline" className={p.status === 'failed' || p.status === 'rejected' ? 'border-red-400 text-red-600' : ''}>{PAYOUT_LABEL[p.status] ?? p.status}</Badge>
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
