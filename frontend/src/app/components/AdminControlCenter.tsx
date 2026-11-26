import { useEffect, useState, useCallback } from 'react';
import { api } from '@/app/api/client';
import { useAuth } from '@/app/api/store';
import { AdminOps } from '@/app/components/AdminOps';
import { ArrowLeft, MapPin, AlertCircle, TrendingUp, Leaf, Clock, CheckCircle, Package } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface AdminControlCenterProps {
  onBack: () => void;
}

export function AdminControlCenter({ onBack }: AdminControlCenterProps) {
  const { user, requireAuth } = useAuth();
  const [ov, setOv] = useState<any>(null);
  const [qc, setQc] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [o, q] = await Promise.all([api('GET', '/api/admin/overview'), api('GET', '/api/admin/qc')]);
      setOv(o); setQc(q); setError(null);
    } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { if (user?.role === 'admin') load(); }, [user, load]);

  // QC Hub decision: approving issues the item's Digital Product Passport and makes it visible in the shop.
  const review = async (id: string, decision: 'approve' | 'reject') => {
    const note = decision === 'reject' ? window.prompt('Reason for rejection (shown to the vendor):') : null;
    if (decision === 'reject' && !note) return;
    const score = decision === 'approve' ? Number(window.prompt('Transparency score (0-100):', '85')) : 0;
    if (decision === 'approve' && !(score >= 0 && score <= 100)) return;
    setBusyId(id);
    try { await api('POST', `/api/admin/products/${id}/review`, { decision, note, transparencyScore: score, kebsCertified: decision === 'approve' }); await load(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusyId(null); }
  };

  if (!user || user.role !== 'admin' || !ov) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm text-slate-300">{error ?? (!user ? 'Sign in with an admin account.' : user.role !== 'admin' ? 'Restricted to GDM operations staff.' : 'Loading operations data…')}</p>
        {!user && <button onClick={() => requireAuth()} className="px-4 py-2 rounded-lg bg-blue-600 text-sm">Sign in</button>}
        <button onClick={onBack} className="px-4 py-2 rounded-lg bg-slate-700 text-sm">Back</button>
      </div>
    );
  }
  const wasteData = ov.wasteByMonth.map((m: any) => ({ month: m.month.slice(5), waste: m.kg }));
  const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
  return (
    <div className="min-h-screen bg-slate-900 text-white pb-24">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 px-5 py-4 border-b border-blue-700">
        <div className="flex items-center gap-3 mb-2">
          <button onClick={onBack} className="p-1.5 hover:bg-white/10 rounded-full">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold">GDM Admin Control Center</h1>
            <p className="text-sm text-blue-200">Real-time Operations Dashboard</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          <span className="text-blue-200">Live data</span>
        </div>
      </div>

      <div className="px-5 md:px-8 py-4 space-y-4 md:space-y-0 md:grid md:grid-cols-2 md:gap-4 md:items-start md:[&>*:first-child]:col-span-2">
        {/* Top Metrics */}
        <div className="grid grid-cols-4 gap-2">
          <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg p-3 shadow-lg">
            <p className="text-xs text-green-50 mb-1">Total Waste</p>
            <p className="text-2xl font-bold">{ov.impact.wasteDivertedKg}kg</p>
            <p className="text-xs text-green-50 mt-0.5">Diverted</p>
          </div>
          <div className="bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg p-3 shadow-lg">
            <p className="text-xs text-blue-50 mb-1">Active</p>
            <p className="text-2xl font-bold">{ov.vendors}</p>
            <p className="text-xs text-blue-50 mt-0.5">Vendors</p>
          </div>
          <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg p-3 shadow-lg">
            <p className="text-xs text-amber-50 mb-1">Pending</p>
            <p className="text-2xl font-bold">{ov.pendingQcItems}</p>
            <p className="text-xs text-amber-50 mt-0.5">QC Items</p>
          </div>
          <div className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg p-3 shadow-lg">
            <p className="text-xs text-purple-50 mb-1">Points</p>
            <p className="text-2xl font-bold">{k(ov.impact.pointsOutstanding)}</p>
            <p className="text-xs text-purple-50 mt-0.5">To Redeem</p>
          </div>
        </div>

        {/* QC Hub Queue */}
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-white flex items-center gap-2">
              <Clock className="text-amber-400" size={18} />
              QC Hub Queue
            </h2>
            <span className="text-xs text-slate-400">{qc.length} awaiting</span>
          </div>
          
          <div className="space-y-2">
            {qc.length === 0 && <p className="text-sm text-slate-400">Nothing waiting for inspection.</p>}
            {qc.map((item) => (
              <div key={item.id} className="flex items-center justify-between bg-slate-900 p-3 rounded border border-slate-700 gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={item.image} alt="" className="w-10 h-10 rounded object-cover flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{item.name}</p>
                    <p className="text-xs text-slate-400 truncate">{item.vendor?.name} • Grade {item.grade} • Ksh {item.price}</p>
                  </div>
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button disabled={busyId === item.id} onClick={() => review(item.id, 'approve')} className="px-2 py-1 bg-green-600 rounded text-xs disabled:opacity-50">Approve</button>
                  <button disabled={busyId === item.id} onClick={() => review(item.id, 'reject')} className="px-2 py-1 bg-red-600 rounded text-xs disabled:opacity-50">Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Operations: deliveries, disputes, payouts, finance */}
        <AdminOps onChanged={load} />

        {/* Circular Loop Tracker */}
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 shadow-xl">
          <h2 className="font-bold text-white mb-3 flex items-center gap-2">
            <Leaf className="text-green-400" size={18} />
            Circular Loop Tracker
          </h2>
          
          <div className="grid grid-cols-2 gap-3">
            {/* Items Near Expiry */}
            <div className="bg-gradient-to-br from-orange-900/40 to-red-900/40 rounded-lg p-3 border border-orange-700/50">
              <div className="flex items-start justify-between mb-2">
                <AlertCircle className="text-orange-400" size={20} />
                <span className="px-2 py-0.5 bg-orange-500/30 text-orange-200 text-xs rounded-full font-medium">
                  Alert
                </span>
              </div>
              <p className="text-xs text-orange-200 mb-1">Items Near Expiry</p>
              <p className="text-3xl font-bold text-orange-300">{ov.circular.nearExpiry30d}</p>
              <p className="text-xs text-orange-200 mt-1">Next 30 days</p>
            </div>

            {/* Points to Redeem */}
            <div className="bg-gradient-to-br from-purple-900/40 to-pink-900/40 rounded-lg p-3 border border-purple-700/50">
              <div className="flex items-start justify-between mb-2">
                <TrendingUp className="text-purple-400" size={20} />
                <span className="px-2 py-0.5 bg-purple-500/30 text-purple-200 text-xs rounded-full font-medium">
                  Active
                </span>
              </div>
              <p className="text-xs text-purple-200 mb-1">Points to Redeem</p>
              <p className="text-3xl font-bold text-purple-300">{k(ov.impact.pointsOutstanding)}</p>
              <p className="text-xs text-purple-200 mt-1">Pending rewards</p>
            </div>
          </div>
        </div>

        {/* Sustainability Metric */}
        <div className="bg-gradient-to-br from-green-900/50 to-emerald-900/50 rounded-lg p-4 border border-green-700/50 shadow-xl">
          <div className="flex items-center gap-2 mb-3">
            <Leaf className="text-green-400" size={20} />
            <h2 className="font-bold text-white">Environmental Impact</h2>
          </div>
          
          <div className="mb-3">
            <p className="text-sm text-green-200 mb-2">Garment weight returned through the Eco-Loop (estimated)</p>
            <div className="flex items-baseline gap-2">
              <p className="text-4xl font-bold text-green-300">{ov.impact.wasteDivertedKg}kg</p>
            </div>
          </div>

          {/* Waste Trend Chart */}
          <div className="bg-slate-900/50 rounded-lg p-3 border border-green-700/30">
            <p className="text-xs text-green-200 mb-2">6-Month Trend</p>
            <ResponsiveContainer width="100%" height={100}>
              <AreaChart data={wasteData}>
                <defs>
                  <linearGradient id="colorWaste" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="month" stroke="#94a3b8" style={{ fontSize: '10px' }} />
                <YAxis stroke="#94a3b8" style={{ fontSize: '10px' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                  labelStyle={{ color: '#e2e8f0' }}
                />
                <Area type="monotone" dataKey="waste" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorWaste)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Impact Stats */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="text-center">
              <p className="text-lg font-bold text-green-300">{ov.impact.itemsReturned}</p>
              <p className="text-xs text-green-200">Items Returned</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-green-300">{ov.circular.returnRatePct}%</p>
              <p className="text-xs text-green-200">Return Rate</p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-green-300">{ov.users}</p>
              <p className="text-xs text-green-200">Active Users</p>
            </div>
          </div>
        </div>

        {/* System Alerts */}
        <div className="bg-slate-800 rounded-lg p-4 border border-slate-700 shadow-xl">
          <h2 className="font-bold text-white mb-3 flex items-center gap-2">
            <AlertCircle className="text-yellow-400" size={18} />
            System Alerts
          </h2>
          <div className="space-y-2">
            {ov.pendingQcItems > 0 && (
              <div className="flex items-start gap-2 bg-yellow-500/10 p-2 rounded border border-yellow-500/30">
                <AlertCircle className="text-yellow-400 flex-shrink-0 mt-0.5" size={14} />
                <div>
                  <p className="text-xs font-medium text-yellow-200">QC queue</p>
                  <p className="text-xs text-yellow-300/70">{ov.pendingQcItems} items pending inspection</p>
                </div>
              </div>
            )}
            {ov.openDisputes > 0 && (
              <div className="flex items-start gap-2 bg-red-500/10 p-2 rounded border border-red-500/30">
                <AlertCircle className="text-red-400 flex-shrink-0 mt-0.5" size={14} />
                <div>
                  <p className="text-xs font-medium text-red-200">Open disputes</p>
                  <p className="text-xs text-red-300/70">{ov.openDisputes} orders need a decision (escrow is frozen)</p>
                </div>
              </div>
            )}
            {ov.pendingQcItems === 0 && ov.openDisputes === 0 && (
              <div className="flex items-start gap-2 bg-green-500/10 p-2 rounded border border-green-500/30">
                <CheckCircle className="text-green-400 flex-shrink-0 mt-0.5" size={14} />
                <p className="text-xs font-medium text-green-200">No alerts: queue clear, no open disputes</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
