import { useState } from 'react';
import { X } from 'lucide-react';
import { useAuth, useCatalog } from '@/app/api/store';
import { api } from '@/app/api/client';
import { DesktopShell } from './DesktopShell';
import { DesktopHome } from './DesktopHome';
import { DesktopShop } from './DesktopShop';
import { DesktopProduct } from './DesktopProduct';
import { ReturnFlow } from '@/app/components/ReturnFlow';
import { SellerDashboard } from '@/app/components/SellerDashboard';
import { AdminControlCenter } from '@/app/components/AdminControlCenter';
import { ImpactVision } from '@/app/components/ImpactVision';
import { AIFitTool } from '@/app/components/AIFitTool';
import { OrderTracking } from '@/app/components/OrderTracking';
import { OrderConfirmation } from '@/app/components/OrderConfirmation';
import { MPesaPayment } from '@/app/components/MPesaPayment';
import { RoleBasedAuth } from '@/app/components/RoleBasedAuth';

interface Props {
  screen: string; setScreen: (s: any) => void; productId: string; setProductId: (id: string) => void; orderId: string; setOrderId: (id: string) => void;
  showPayment: boolean; setShowPayment: (b: boolean) => void; onPaymentSuccess: (orderId: string) => void;
}

/** Desktop experience (>= 1024px): purpose-built home, shop and product pages inside a full-width shell. Other flows reuse the shared screens in a centred panel. */
export function DesktopApp(p: Props) {
  const { user, requireAuth, authOpen, closeAuth } = useAuth();
  const { products } = useCatalog();
  const [preset, setPreset] = useState({ q: '', category: 'All', k: 0 });
  const product = products.find((x) => x.id === p.productId);
  const screen = p.screen === 'landing' ? 'dashboard' : p.screen;

  const openProduct = (id: string) => { p.setProductId(id); p.setScreen('product'); window.scrollTo({ top: 0 }); };
  const openShop = (q = '', category = 'All') => { setPreset((s) => ({ q, category, k: s.k + 1 })); p.setScreen('browse'); window.scrollTo({ top: 0 }); };
  const go = (s: string) => { p.setScreen(s as any); window.scrollTo({ top: 0 }); };
  const track = async () => {
    if (!(await requireAuth())) return;
    try { const l = await api<{ id: string }[]>('GET', '/api/orders'); if (!l.length) { alert('You have no orders yet.'); return; } p.setOrderId(l[0].id); go('tracking'); }
    catch (e) { alert(e instanceof Error ? e.message : 'Could not load your orders'); }
  };
  const panel = (child: React.ReactNode, w = 'max-w-[1100px]') => <div className={`${w} mx-auto my-10 bg-white rounded-[32px] ring-1 ring-black/5 shadow-[0_30px_60px_-34px_rgba(20,35,27,.35)] overflow-hidden`}>{child}</div>;

  return (
    <DesktopShell screen={screen} go={go} onSearch={(q) => openShop(q)} onTrack={track}>
      {screen === 'dashboard' && <DesktopHome go={go} onProduct={openProduct} onShop={openShop} />}
      {screen === 'browse' && <DesktopShop key={preset.k} initialQuery={preset.q} initialCategory={preset.category} onProduct={openProduct} />}
      {screen === 'product' && <DesktopProduct productId={p.productId} onBack={() => go('browse')} onOpen={openProduct} onBuy={async () => { if (await requireAuth()) p.setShowPayment(true); }} onFit={() => go('fit')} />}
      {screen === 'fit' && product && panel(<AIFitTool product={product} onBack={() => go('product')} />, 'max-w-[560px]')}
      {screen === 'return' && panel(<ReturnFlow onBack={() => go('dashboard')} onContinueShopping={() => openShop()} onViewImpact={() => go('impact')} />)}
      {screen === 'seller' && panel(<SellerDashboard onBack={() => go('dashboard')} onAdminView={user?.role === 'admin' ? () => go('admin') : undefined} />, 'max-w-[1200px]')}
      {screen === 'admin' && panel(<AdminControlCenter onBack={() => go('dashboard')} />, 'max-w-[1280px]')}
      {screen === 'impact' && panel(<ImpactVision onBack={() => go('dashboard')} />)}
      {screen === 'tracking' && p.orderId && panel(<OrderTracking orderId={p.orderId} onBack={() => go('dashboard')} onContactSeller={() => alert('Sellers are reached through GDM support.')} />, 'max-w-[760px]')}
      {screen === 'order-confirmation' && p.orderId && panel(<OrderConfirmation orderId={p.orderId} onContinueShopping={() => openShop()} onTrackOrder={() => go('tracking')} />, 'max-w-[1100px]')}

      {p.showPayment && product && <MPesaPayment product={product} onClose={() => p.setShowPayment(false)} onSuccess={p.onPaymentSuccess} />}
      {authOpen && (
        <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm overflow-y-auto flex items-center justify-center">
          <div className="relative bg-white w-full max-w-md rounded-3xl my-8 shadow-2xl overflow-hidden">
            <button onClick={() => closeAuth(false)} className="absolute top-3 right-3 z-10 p-2 rounded-full bg-gray-100" aria-label="Close"><X size={18} /></button>
            <RoleBasedAuth onRoleSelect={() => closeAuth(true)} />
          </div>
        </div>
      )}
    </DesktopShell>
  );
}
