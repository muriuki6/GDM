import { useEffect, useState, useCallback } from 'react';
import { api } from '@/app/api/client';
import { ArrowLeft, CheckCircle, Circle, Package, Truck, MapPin, Phone, MessageCircle, Clock, ChevronRight, Leaf } from 'lucide-react';

interface OrderTrackingProps {
  orderId?: string;
  onBack: () => void;
  onContactSeller?: () => void;
}

const fmt = (iso?: string | null) => iso ? new Date(iso).toLocaleString('en-KE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Pending';
const STATUS_LABEL: Record<string, string> = {
  pending_payment: 'Awaiting payment', in_escrow: 'Held in Escrow', dispatched: 'Held in Escrow', delivered: 'Held in Escrow',
  confirmed: 'Release scheduled', released: 'Released to seller', disputed: 'Under review', refunded: 'Refunded', expired: 'Expired', cancelled: 'Cancelled',
};

export function OrderTracking({ orderId, onBack, onContactSeller }: OrderTrackingProps) {
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    if (!orderId) return;
    try { setOrder(await api('GET', `/api/orders/${orderId}`)); setError(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load order'); }
  }, [orderId]);
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const act = async (path: string, body: unknown = {}) => {
    setBusy(true); setError(null);
    try { setOrder(await api('POST', `/api/orders/${orderId}/${path}`, body)); setReporting(false); }
    catch (e) { setError(e instanceof Error ? e.message : 'Action failed'); }
    finally { setBusy(false); }
  };

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm text-gray-600">{error ?? 'Loading your order…'}</p>
        <button onClick={onBack} className="px-4 py-2 rounded-xl bg-primary text-white text-sm">Back</button>
      </div>
    );
  }

  const base = [
    { id: 1, title: 'Order Confirmed', desc: 'Payment secured in M-Pesa Escrow', at: order.paidAt },
    { id: 2, title: 'Handed to GDM Hub', desc: `${order.seller.name} dispatched your item`, at: order.dispatchedAt },
    { id: 3, title: 'Delivered', desc: 'Delivered to you by GDM', at: order.deliveredAt },
    { id: 4, title: 'You Confirmed', desc: 'Order Satisfactory: escrow release scheduled', at: order.confirmedAt },
    { id: 5, title: 'Escrow Released', desc: 'Seller has been paid', at: order.releasedAt },
  ];
  // A skipped stage (e.g. delivered straight from escrow) counts as done once a later stage is done.
  const lastDone = base.reduce((m, st, i) => (st.at ? i : m), -1);
  const steps = base.map((st, i) => ({ id: st.id, title: st.title, desc: st.desc, time: fmt(st.at), done: i <= lastDone, current: i === lastDone && lastDone < base.length - 1,
    note: i === lastDone && order.status === 'disputed' ? 'Dispute open: GDM is reviewing' : undefined }));
  const doneCount = steps.filter(st => st.done).length;
  const pct = Math.round((order.commission / order.price) * 100);
  const escrowInfo = {
    total: `Ksh ${order.amountDue.toLocaleString()}`,
    sellerPayout: `Ksh ${order.vendorAmount.toLocaleString()}`,
    gdmCommission: `Ksh ${order.commission.toLocaleString()}`,
    status: STATUS_LABEL[order.status] ?? order.status,
    releaseOn: order.releaseAt ? fmt(order.releaseAt) : 'You confirm delivery',
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24 lg:[&>*:not(:first-child)]:max-w-3xl lg:[&>*:not(:first-child)]:mx-auto lg:[&>*:not(:first-child)]:w-full">
      {/* Header */}
      <div className="bg-primary px-5 pt-5 pb-6 relative overflow-hidden">
        <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/5" />
        <button onClick={onBack} className="flex items-center gap-2 text-white/70 mb-4 hover:text-white transition-colors">
          <ArrowLeft size={18} />
          <span style={{ fontSize: '13px' }}>Back</span>
        </button>
        <p className="text-green-200" style={{ fontSize: '12px' }}>Order Tracking</p>
        <p className="text-white mb-1" style={{ fontSize: '18px', fontWeight: 700 }}>#{orderId}</p>
        <p className="text-green-200" style={{ fontSize: '12px' }}>Placed today · Vintage Denim Jacket</p>

        {/* Progress bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-green-200" style={{ fontSize: '11px' }}>Delivery progress</p>
            <p className="text-white" style={{ fontSize: '11px', fontWeight: 600 }}>{doneCount}/{steps.length} steps</p>
          </div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all"
              style={{ width: `${(doneCount / steps.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* ETA Card */}
      <div className="px-5 -mt-4 mb-5">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center flex-shrink-0">
            <Truck size={22} className="text-amber-500" />
          </div>
          <div className="flex-1">
            <p className="text-gray-500" style={{ fontSize: '11px' }}>Order status</p>
            <p className="text-gray-900" style={{ fontSize: '17px', fontWeight: 700 }}>{escrowInfo.status}</p>
            <p className="text-gray-400" style={{ fontSize: '11px' }}>{order.product.name} · {order.seller.name}</p>
          </div>
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
        </div>
      </div>

      {/* Order Timeline */}
      <div className="px-5 mb-5">
        <p className="text-gray-900 mb-3" style={{ fontSize: '15px', fontWeight: 600 }}>Order Timeline</p>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {steps.map((step, idx) => (
            <div key={step.id} className={`flex gap-4 p-4 ${idx < steps.length - 1 ? 'border-b border-gray-50' : ''} ${step.current ? 'bg-primary/5' : ''}`}>
              {/* Icon */}
              <div className="flex flex-col items-center">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                  step.done
                    ? step.current
                      ? 'bg-primary text-white'
                      : 'bg-emerald-100 text-emerald-600'
                    : 'bg-gray-100 text-gray-300'
                }`}>
                  {step.done
                    ? step.current
                      ? <Clock size={14} className="text-white" />
                      : <CheckCircle size={15} className="text-emerald-600" />
                    : <Circle size={14} />
                  }
                </div>
                {idx < steps.length - 1 && (
                  <div className={`w-0.5 flex-1 mt-1 ${step.done ? 'bg-emerald-200' : 'bg-gray-100'}`} style={{ minHeight: '16px' }} />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 pb-1">
                <div className="flex items-start justify-between">
                  <p className={`${step.current ? 'text-primary' : step.done ? 'text-gray-900' : 'text-gray-400'}`} style={{ fontSize: '13px', fontWeight: step.current ? 600 : 500 }}>
                    {step.title}
                  </p>
                  {step.current && (
                    <span className="bg-primary text-white rounded-lg px-2 py-0.5" style={{ fontSize: '9px', fontWeight: 600 }}>NOW</span>
                  )}
                </div>
                <p className={`mt-0.5 ${step.done ? 'text-gray-500' : 'text-gray-300'}`} style={{ fontSize: '11px' }}>{step.desc}</p>
                {step.note && (
                  <div className="mt-1.5 bg-primary/10 rounded-lg px-2 py-1">
                    <p className="text-primary" style={{ fontSize: '10px', fontWeight: 500 }}>{step.note}</p>
                  </div>
                )}
                <p className={`mt-1 ${step.done ? 'text-gray-400' : 'text-gray-200'}`} style={{ fontSize: '10px' }}>{step.time}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {error && <p className="px-5 mb-3 text-sm text-red-600">{error}</p>}

      {order.status === 'delivered' && (
        <div className="px-5 mb-5">
          <button
            disabled={busy}
            onClick={() => act('confirm')}
            className="w-full bg-primary text-white py-3.5 rounded-2xl shadow-lg disabled:opacity-60"
            style={{ fontWeight: 600, fontSize: '14px' }}
          >
            Confirm “Order Satisfactory”
          </button>
          <p className="text-gray-400 text-center mt-1.5" style={{ fontSize: '10px' }}>The seller is paid 24 hours after you confirm.</p>
        </div>
      )}

      {/* M-Pesa Escrow Info */}
      <div className="px-5 mb-5">
        <p className="text-gray-900 mb-3" style={{ fontSize: '15px', fontWeight: 600 }}>M-Pesa Escrow</p>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <Leaf size={18} className="text-green-600" />
            </div>
            <div>
              <p className="text-gray-900" style={{ fontSize: '13px', fontWeight: 600 }}>Payment Protected</p>
              <p className="text-green-600" style={{ fontSize: '11px' }}>Funds held safely until delivery</p>
            </div>
          </div>
          <div className="space-y-2">
            {[
              { label: 'Total Paid', value: escrowInfo.total, highlight: true },
              { label: `Seller Payout (${100 - pct}%)`, value: escrowInfo.sellerPayout, highlight: false },
              { label: `GDM Commission (${pct}%)`, value: escrowInfo.gdmCommission, highlight: false },
              { label: 'Status', value: escrowInfo.status, badge: true },
              { label: 'Releases when', value: escrowInfo.releaseOn, highlight: false },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-b-0">
                <p className="text-gray-500" style={{ fontSize: '12px' }}>{row.label}</p>
                {row.badge ? (
                  <span className="bg-amber-100 text-amber-700 rounded-lg px-2 py-0.5" style={{ fontSize: '11px', fontWeight: 600 }}>
                    {row.value}
                  </span>
                ) : (
                  <p className={row.highlight ? 'text-primary' : 'text-gray-700'} style={{ fontSize: '13px', fontWeight: row.highlight ? 700 : 500 }}>
                    {row.value}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Contact Seller */}
      <div className="px-5 mb-2 space-y-2.5">
        <p className="text-gray-900" style={{ fontSize: '15px', fontWeight: 600 }}>Need Help?</p>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onContactSeller}
            className="flex items-center justify-center gap-2 bg-white border border-gray-200 rounded-2xl py-3.5 active:scale-95 transition-transform shadow-sm"
            style={{ fontWeight: 500, fontSize: '13px' }}
          >
            <Phone size={16} className="text-primary" />
            <span className="text-gray-700">Call Seller</span>
          </button>
          <button className="flex items-center justify-center gap-2 bg-primary text-white rounded-2xl py-3.5 active:scale-95 transition-transform shadow-sm" style={{ fontWeight: 500, fontSize: '13px' }}>
            <MessageCircle size={16} />
            <span>Chat</span>
          </button>
        </div>
        {reporting && (
          <div className="bg-white border border-gray-200 rounded-2xl p-3 space-y-2">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value.slice(0, 500))}
              placeholder="Tell us what is wrong with the item…"
              className="w-full border border-gray-200 rounded-xl p-2 text-sm"
              rows={3}
            />
            <button
              disabled={busy || reason.trim().length < 5}
              onClick={() => act('dispute', { reason })}
              className="w-full bg-red-500 text-white py-2.5 rounded-xl text-sm disabled:opacity-50"
            >
              Submit issue
            </button>
          </div>
        )}
        <button
          onClick={() => ['delivered', 'confirmed'].includes(order.status) ? setReporting((r) => !r) : setError('Issues can be reported after delivery and before the seller is paid.')}
          className="w-full flex items-center justify-between bg-white border border-gray-200 rounded-2xl px-4 py-3.5 active:scale-95 transition-transform shadow-sm">
          <span className="text-gray-700" style={{ fontSize: '13px', fontWeight: 500 }}>Report an issue with this order</span>
          <ChevronRight size={15} className="text-gray-400" />
        </button>
      </div>
    </div>
  );
}
