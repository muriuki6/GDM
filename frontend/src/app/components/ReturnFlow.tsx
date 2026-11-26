/**
 * Return flow ("Scan" tab): pick a garment from your closet, confirm the drop-off, earn EcoPoints.
 * Everything shown (eligibility, points, fee) is computed by the API from the approved/provisional business rules.
 */
import { useEffect, useState, useCallback } from 'react';
import { ArrowLeft, Recycle, Leaf, Calendar, CheckCircle } from 'lucide-react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Progress } from '@/app/components/ui/progress';
import { api } from '@/app/api/client';
import { useAuth } from '@/app/api/store';
import { useRules } from '@/app/api/rules';
import { ReturnSuccess, type ReturnResult } from '@/app/components/ReturnSuccess';

interface Props { onBack: () => void; onContinueShopping: () => void; onViewImpact: () => void }

export function ReturnFlow({ onBack, onContinueShopping, onViewImpact }: Props) {
  const { user, requireAuth, refresh } = useAuth();
  const { provisional } = useRules();
  const [closet, setCloset] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<any>(null);
  const [point, setPoint] = useState('GDM Hub, Gikomba');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ReturnResult | null>(null);

  const load = useCallback(() => api('GET', '/api/closet').then((c) => { setCloset(c); setError(null); }).catch((e) => setError(e.message)), []);
  useEffect(() => { if (user) load(); }, [user, load]);

  if (result) return <ReturnSuccess result={result} onContinueShopping={onContinueShopping} onViewPartners={onViewImpact} />;

  const confirm = async () => {
    setBusy(true); setError(null);
    try {
      const r = await api('POST', `/api/closet/${selected.id}/return`, { collectionPoint: point });
      await refresh();
      setResult({ itemName: selected.product.name, grossPoints: selected.pointsEarnable + selected.processingFee, processingFee: selected.processingFee, netPoints: r.pointsEarned, weightKg: selected.weightKg, pointsBalance: r.pointsBalance, collectionPoint: r.collectionPoint });
    } catch (e) { setError(e instanceof Error ? e.message : 'Return failed'); await load(); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-28">
      <div className="sticky top-[var(--nav-h,0px)] z-10 bg-white border-b px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 hover:bg-gray-100 rounded-full" aria-label="Back"><ArrowLeft size={20} /></button>
        <h2 className="font-medium text-sm flex-1">Close the Loop</h2>
        {closet && <span className="text-xs text-gray-500">{closet.pointsBalance} EcoPoints</span>}
      </div>

      <div className="px-5 py-5 max-w-3xl mx-auto space-y-4">
        <div className="text-center">
          <div className="w-14 h-14 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-2"><Recycle className="text-success" size={26} /></div>
          <h1 className="text-lg font-bold text-gray-900">Return a garment, earn EcoPoints</h1>
          <p className="text-xs text-muted-foreground">Drop it at a GDM collection point. Points can be used as a discount on your next purchase (1 point = Ksh 1).</p>
        </div>

        {!user && (
          <Card><CardContent className="pt-6 text-center space-y-3">
            <p className="text-sm text-gray-600">Sign in to see the garments in your closet.</p>
            <Button onClick={() => requireAuth()}>Sign in</Button>
          </CardContent></Card>
        )}
        {user && !closet && !error && <p className="text-center text-sm text-gray-500">Loading your closet…</p>}
        {error && <p className="text-center text-sm text-red-600">{error}</p>}

        {closet && closet.items.filter((i: any) => i.status === 'active').length === 0 && (
          <Card><CardContent className="pt-6 text-center space-y-3">
            <Leaf className="mx-auto text-primary" size={28} />
            <p className="text-sm text-gray-600">No garments to return yet. Items appear here once they have been delivered to you.</p>
            <Button variant="outline" onClick={onContinueShopping}>Browse the shop</Button>
          </CardContent></Card>
        )}

        <div className="grid gap-3 lg:grid-cols-2">
          {closet?.items.filter((i: any) => i.status === 'active').map((item: any) => {
            const pct = Math.max(0, Math.min(100, Math.round((item.daysRemaining / item.totalDays) * 100)));
            const open = selected?.id === item.id;
            return (
              <Card key={item.id} className={open ? 'border-2 border-success/40' : ''}>
                <CardContent className="pt-5 space-y-3">
                  <div className="flex gap-3">
                    <img src={item.product.image} alt={item.product.name} className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm text-gray-900 truncate">{item.product.name}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1"><Calendar size={12} />{item.expired ? 'Service life ended' : `${item.daysRemaining} days of service life left`}</p>
                      <Progress value={pct} className="h-1.5 mt-2" />
                    </div>
                  </div>
                  {item.returnEligible ? (
                    <>
                      <p className="text-xs text-gray-600">Return value: <strong className="text-success">{item.pointsEarnable} EcoPoints</strong> (after a {item.processingFee}-point processing fee){provisional('returnPointsRate') ? ' · provisional rate' : ''}</p>
                      {!open && <Button className="w-full" variant="outline" onClick={() => { setSelected(item); setError(null); }}>Return this item</Button>}
                    </>
                  ) : (
                    <p className="text-xs text-amber-700 bg-amber-50 rounded p-2">Returnable for points from {new Date(item.returnEligibleFrom).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  )}
                  {open && (
                    <div className="space-y-2 pt-1">
                      <label className="text-xs text-gray-600 block">Drop-off point
                        <input value={point} onChange={(e) => setPoint(e.target.value.slice(0, 100))} className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                      </label>
                      <div className="flex gap-2">
                        <Button className="flex-1" disabled={busy || point.trim().length < 2} onClick={confirm}><CheckCircle className="w-4 h-4 mr-1.5" />{busy ? 'Confirming…' : 'Confirm return'}</Button>
                        <Button variant="outline" disabled={busy} onClick={() => setSelected(null)}>Cancel</Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
