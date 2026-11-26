/**
 * Admin / GDM operations panels (dark theme to match the Admin Control Center):
 *  Deliveries: mark paid orders delivered (starts the buyer's service-life countdown and escrow clock)
 *  Disputes:   resolve in favour of the buyer (refund via M-Pesa B2C) or the vendor (release escrow)
 *  Payouts:    approve / reject / retry vendor withdrawals and refunds
 *  Finance:    reconciliation report + reverse a payment Safaricom has reversed
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/app/api/client';

const card = 'bg-slate-800 rounded-lg p-4 border border-slate-700 shadow-xl';
const row = 'flex items-center justify-between gap-2 bg-slate-900 p-3 rounded border border-slate-700';
const btn = (tone: string) => `px-2.5 py-1 rounded text-xs disabled:opacity-50 ${tone}`;
const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');
const ksh = (n: number) => `Ksh ${n.toLocaleString()}`;

export function AdminOps({ onChanged }: { onChanged: () => void }) {
  const [tab, setTab] = useState<'deliveries' | 'disputes' | 'payouts' | 'finance'>('deliveries');
  const [orders, setOrders] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [recon, setRecon] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [o, p, r] = await Promise.all([api('GET', '/api/admin/orders'), api('GET', '/api/admin/payouts'), api('GET', '/api/admin/reconciliation')]);
      setOrders(o); setPayouts(p); setRecon(r); setError(null);
    } catch (e) { setError(errText(e)); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const act = async (id: string, fn: () => Promise<unknown>) => {
    setBusy(id); setError(null);
    try { await fn(); await load(); onChanged(); } catch (e) { setError(errText(e)); } finally { setBusy(null); }
  };

  const toDeliver = orders.filter((o) => ['in_escrow', 'dispatched'].includes(o.status));
  const disputes = orders.filter((o) => o.status === 'disputed');
  const payoutQueue = payouts.filter((p) => ['pending_approval', 'failed', 'processing', 'queued'].includes(p.status));
  const tabs = [
    { id: 'deliveries' as const, label: 'Deliveries', n: toDeliver.length },
    { id: 'disputes' as const, label: 'Disputes', n: disputes.length },
    { id: 'payouts' as const, label: 'Payouts', n: payoutQueue.filter((p) => ['pending_approval', 'failed'].includes(p.status)).length },
    { id: 'finance' as const, label: 'Finance', n: recon && !recon.ok ? 1 : 0 },
  ];

  return (
    <div className={card}>
      <div className="grid grid-cols-4 gap-1 mb-3 bg-slate-900 p-1 rounded-lg">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`py-1.5 rounded text-xs font-medium ${tab === t.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}>
            {t.label}{t.n > 0 && <span className="ml-1 px-1.5 rounded-full bg-amber-500 text-[10px] text-white">{t.n}</span>}
          </button>
        ))}
      </div>
      {error && <p className="text-xs text-red-300 mb-2">{error}</p>}

      {tab === 'deliveries' && (
        <div className="space-y-2">
          {toDeliver.length === 0 && <p className="text-sm text-slate-400">No paid orders waiting for delivery.</p>}
          {toDeliver.map((o) => (
            <div key={o.id} className={row}>
              <div className="min-w-0">
                <p className="text-sm text-white truncate">{o.product.name}</p>
                <p className="text-xs text-slate-400 truncate"><span className="font-mono">{o.id}</span> · {o.seller.name} · {o.status === 'dispatched' ? 'at hub' : 'awaiting hand-over'}</p>
              </div>
              <button disabled={busy === o.id} className={btn('bg-green-600')} onClick={() => act(o.id, () => api('PATCH', `/api/orders/${o.id}/status`, { status: 'delivered' }))}>Mark delivered</button>
            </div>
          ))}
        </div>
      )}

      {tab === 'disputes' && (
        <div className="space-y-2">
          {disputes.length === 0 && <p className="text-sm text-slate-400">No open disputes.</p>}
          {disputes.map((o) => (
            <div key={o.id} className="bg-slate-900 p-3 rounded border border-red-500/40 space-y-2">
              <div>
                <p className="text-sm text-white">{o.product.name} <span className="text-xs font-mono text-slate-400">{o.id}</span></p>
                <p className="text-xs text-red-200">“{o.disputeReason}”</p>
                <p className="text-xs text-slate-400">Buyer paid {ksh(o.amountDue)} · vendor share {ksh(o.vendorAmount)} held</p>
              </div>
              <div className="flex gap-2">
                <button disabled={busy === o.id} className={btn('bg-red-600')} onClick={() => window.confirm(`Refund ${ksh(o.amountDue)} to the buyer's M-Pesa?`) && act(o.id, () => api('POST', `/api/admin/orders/${o.id}/resolve`, { resolution: 'refund' }))}>Refund buyer</button>
                <button disabled={busy === o.id} className={btn('bg-green-600')} onClick={() => window.confirm('Release the escrow to the vendor?') && act(o.id, () => api('POST', `/api/admin/orders/${o.id}/resolve`, { resolution: 'release' }))}>Release to vendor</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'payouts' && (
        <div className="space-y-2">
          {payoutQueue.length === 0 && <p className="text-sm text-slate-400">No payouts need attention.</p>}
          {payoutQueue.map((p) => (
            <div key={p.id} className={row}>
              <div className="min-w-0">
                <p className="text-sm text-white">{ksh(p.amount)} <span className="text-xs text-slate-400">{p.kind === 'refund' ? `refund · ${p.orderId}` : 'vendor withdrawal'}</span></p>
                <p className="text-xs text-slate-400 truncate">to {p.phone} · {p.status.replace('_', ' ')}{p.resultDesc ? ` · ${p.resultDesc}` : ''}</p>
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                {p.status === 'pending_approval' && <>
                  <button disabled={busy === p.id} className={btn('bg-green-600')} onClick={() => act(p.id, () => api('POST', `/api/admin/payouts/${p.id}/approve`, {}))}>Approve</button>
                  <button disabled={busy === p.id} className={btn('bg-red-600')} onClick={() => { const note = window.prompt('Reason for rejecting:'); if (note) act(p.id, () => api('POST', `/api/admin/payouts/${p.id}/reject`, { note })); }}>Reject</button>
                </>}
                {p.status === 'failed' && <button disabled={busy === p.id} className={btn('bg-amber-600')} onClick={() => act(p.id, () => api('POST', `/api/admin/payouts/${p.id}/retry`, {}))}>Retry</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'finance' && recon && (
        <div className="space-y-3 text-sm">
          <div className={`p-3 rounded border ${recon.ok ? 'border-green-500/40 bg-green-500/10 text-green-200' : 'border-amber-500/40 bg-amber-500/10 text-amber-200'}`}>
            {recon.ok ? 'Books reconcile: M-Pesa receipts match orders.' : 'Needs attention: see the items below.'}
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[['Received', recon.totals.receivedKes], ['Expected', recon.totals.expectedKes], ['Paid out', recon.totals.paidOutKes]].map(([l, v]) => (
              <div key={l as string} className="bg-slate-900 rounded p-2"><p className="text-xs text-slate-400">{l}</p><p className="text-white font-semibold">{ksh(v as number)}</p></div>
            ))}
          </div>
          {([['stalePending', 'Payments stuck pending'], ['moneyWithoutOrder', 'Money received, order not live'], ['orderWithoutPayment', 'Paid orders with no settled payment'], ['duplicates', 'Duplicate payments'], ['refundsOwed', 'Refunds still owed'], ['payoutsStuck', 'Payouts stuck sending'], ['payoutsFailed', 'Failed payouts']] as const).map(([k, label]) =>
            recon[k].length > 0 && (
              <div key={k}>
                <p className="text-xs text-amber-300 mb-1">{label} ({recon[k].length})</p>
                {recon[k].slice(0, 5).map((x: any, i: number) => <p key={i} className="text-xs text-slate-300 font-mono truncate">{x.orderId ?? x.id} · {ksh(x.amount)}</p>)}
              </div>
            ))}
          <div className="flex flex-wrap gap-2 pt-1">
            <button disabled={busy === 'recon'} className={btn('bg-blue-600')} onClick={() => act('recon', () => api('POST', '/api/admin/reconciliation/run', {}))}>Re-check pending M-Pesa payments</button>
            <button className={btn('bg-slate-600')} onClick={() => { const id = window.prompt('Order ID whose payment Safaricom reversed:'); if (!id) return; const reason = window.prompt('Reason / reversal reference:'); if (reason) act('rev', () => api('POST', `/api/admin/orders/${id.trim()}/reverse-payment`, { reason })); }}>Record reversed payment</button>
          </div>
        </div>
      )}
    </div>
  );
}
