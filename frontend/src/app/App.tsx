import { useState } from 'react';
import { LandingScreen } from '@/app/components/LandingScreen';
import { Dashboard } from '@/app/components/Dashboard';
import { SimpleProductPage } from '@/app/components/SimpleProductPage';
import { ReturnSuccess } from '@/app/components/ReturnSuccess';
import { SellerDashboard } from '@/app/components/SellerDashboard';
import { MPesaPayment } from '@/app/components/MPesaPayment';
import { BrowseProducts } from '@/app/components/BrowseProducts';
import { OrderConfirmation } from '@/app/components/OrderConfirmation';
import { ImpactVision } from '@/app/components/ImpactVision';
import { AdminControlCenter } from '@/app/components/AdminControlCenter';
import { OrderTracking } from '@/app/components/OrderTracking';
import { BottomNav, NavTab } from '@/app/components/BottomNav';
import { ReturnFlow } from '@/app/components/ReturnFlow';
import { AIFitTool } from '@/app/components/AIFitTool';
import { DesktopApp } from '@/app/desktop/DesktopApp';
import { useIsDesktop } from '@/app/desktop/useDesktop';
import { RoleBasedAuth } from '@/app/components/RoleBasedAuth';
import { useAuth, useCatalog } from '@/app/api/store';
import { X } from 'lucide-react';
import { api } from '@/app/api/client';

type Screen =
  | 'landing'
  | 'dashboard'
  | 'browse'
  | 'product'
  | 'return'
  | 'seller'
  | 'admin'
  | 'order-confirmation'
  | 'impact'
  | 'fit'
  | 'tracking';

// screens where the bottom nav should show


const MAIN_NAV_SCREENS: Screen[] = ['dashboard', 'browse', 'impact', 'seller', 'admin'];

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('landing');
  const [showPayment, setShowPayment] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const { user, logout, requireAuth, authOpen, closeAuth } = useAuth();
  const desktop = useIsDesktop();
  const { products, reload } = useCatalog();
  const [currentOrderId, setCurrentOrderId] = useState<string>('');
  const [cartCount] = useState(0);

  const handleProductSelect = (productId: string) => {
    setSelectedProductId(productId);
    setCurrentScreen('product');
  };

  const handlePaymentSuccess = (orderId: string) => {
    setCurrentOrderId(orderId);
    setShowPayment(false);
    reload(); // the item is now sold: refresh the shop
    setCurrentScreen('order-confirmation');
  };

  // "Track Order" quick action: opens the signed-in buyer's most recent order
  const handleTrackLatest = async () => {
    if (!(await requireAuth())) return;
    try {
      const list = await api<{ id: string }[]>('GET', '/api/orders');
      if (!list.length) { alert('You have no orders yet.'); return; }
      setCurrentOrderId(list[0].id);
      setCurrentScreen('tracking');
    } catch (e) { alert(e instanceof Error ? e.message : 'Could not load your orders'); }
  };

  const handleNavChange = (tab: NavTab) => {
    if (tab === 'home') setCurrentScreen('dashboard');
    else if (tab === 'browse') setCurrentScreen('browse');
    else if (tab === 'scan') setCurrentScreen('return');
    else if (tab === 'impact') setCurrentScreen('impact');
    else if (tab === 'seller') setCurrentScreen(user?.role === 'admin' ? 'admin' : 'seller'); // admins land on operations, vendors on their dashboard
  };

  const getActiveTab = (): NavTab => {
    if (currentScreen === 'dashboard') return 'home';
    if (currentScreen === 'browse' || currentScreen === 'product') return 'browse';
    if (currentScreen === 'impact') return 'impact';
    if (currentScreen === 'seller' || currentScreen === 'admin') return 'seller';
    if (currentScreen === 'return') return 'scan';
    return 'home';
  };

  const showBottomNav = MAIN_NAV_SCREENS.includes(currentScreen) ||
    currentScreen === 'product' ||
    currentScreen === 'return';

  const selectedProduct = products.find(p => p.id === selectedProductId);

  // Laptop/desktop: dedicated premium layout. Phones and tablets keep the original mobile-first design below.
  if (desktop) {
    return (
      <DesktopApp
        screen={currentScreen} setScreen={setCurrentScreen} productId={selectedProductId} setProductId={setSelectedProductId}
        orderId={currentOrderId} setOrderId={setCurrentOrderId} showPayment={showPayment} setShowPayment={setShowPayment} onPaymentSuccess={handlePaymentSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-start justify-center">
      <div className="w-full max-w-md md:max-w-none min-h-screen bg-white relative overflow-hidden shadow-2xl">

        {/* Landing Screen */}
        {currentScreen === 'landing' && (
          <LandingScreen
            onGetStarted={() => setCurrentScreen('dashboard')}
            onSellerSignUp={() => setCurrentScreen('seller')}
          />
        )}

        {/* Dashboard */}
        {currentScreen === 'dashboard' && (
          <Dashboard
            onProductClick={(productId) => {
              if (productId) setSelectedProductId(productId);
              setCurrentScreen('product');
            }}
            onBrowseClick={() => setCurrentScreen('browse')}
            onScanClick={() => setCurrentScreen('return')}
            onSellerView={() => setCurrentScreen('seller')}
            onAdminView={() => setCurrentScreen('admin')}
            onImpactClick={() => setCurrentScreen('impact')}
            onTrackOrder={handleTrackLatest}
            cartCount={cartCount}
            onCartClick={() => alert('GDM checks out one verified item at a time. Tap Buy on any item to pay with M-Pesa.')}
            onHelpClick={() => alert('Help & Support: help@gdm.co.ke')}
            onAccountClick={async () => { if (!user) { await requireAuth(); } else if (window.confirm(`${user.name} (+${user.phone})\nEco-Points: ${user.pointsBalance}\n\nLog out?`)) logout(); }}
          />
        )}

        {/* Browse Products */}
        {currentScreen === 'browse' && (
          <BrowseProducts
            onBack={() => setCurrentScreen('dashboard')}
            onProductSelect={handleProductSelect}
            cartCount={cartCount}
            onCartClick={() => alert('GDM checks out one verified item at a time. Tap Buy on any item to pay with M-Pesa.')}
            onHelpClick={() => alert('Help & Support: help@gdm.co.ke')}
            onAccountClick={async () => { if (!user) { await requireAuth(); } else if (window.confirm(`${user.name} (+${user.phone})\nEco-Points: ${user.pointsBalance}\n\nLog out?`)) logout(); }}
          />
        )}

        {/* Product Detail */}
        {currentScreen === 'product' && (
          <SimpleProductPage
            productId={selectedProductId}
            onBack={() => setCurrentScreen('browse')}
            onBuy={async () => { if (await requireAuth()) setShowPayment(true); }}
            onFitCheck={() => setCurrentScreen('fit')}
            cartCount={cartCount}
            onCartClick={() => alert('GDM checks out one verified item at a time. Tap Buy on any item to pay with M-Pesa.')}
            onHelpClick={() => alert('Help & Support: help@gdm.co.ke')}
            onAccountClick={async () => { if (!user) { await requireAuth(); } else if (window.confirm(`${user.name} (+${user.phone})\nEco-Points: ${user.pointsBalance}\n\nLog out?`)) logout(); }}
          />
        )}

        {/* Return / Scan */}
        {currentScreen === 'return' && (
          <ReturnFlow
            onBack={() => setCurrentScreen('dashboard')}
            onContinueShopping={() => setCurrentScreen('browse')}
            onViewImpact={() => setCurrentScreen('impact')}
          />
        )}

        {/* Seller Dashboard */}
        {currentScreen === 'seller' && (
          <SellerDashboard
            onBack={() => setCurrentScreen('dashboard')}
            onAdminView={user?.role === 'admin' ? () => setCurrentScreen('admin') : undefined}
          />
        )}

        {/* Admin Control Center */}
        {currentScreen === 'admin' && (
          <AdminControlCenter
            onBack={() => setCurrentScreen('seller')}
          />
        )}

        {/* Impact & Vision */}
        {currentScreen === 'impact' && (
          <ImpactVision
            onBack={() => setCurrentScreen('dashboard')}
          />
        )}

        {/* Fit estimator */}
        {currentScreen === 'fit' && selectedProduct && (
          <AIFitTool product={selectedProduct} onBack={() => setCurrentScreen('product')} />
        )}

        {/* Order Tracking */}
        {currentScreen === 'tracking' && (
          <OrderTracking
            orderId={currentOrderId}
            onBack={() => setCurrentScreen('order-confirmation')}
            onContactSeller={() => alert('Sellers are reached through GDM support: help@gdm.co.ke')}
          />
        )}

        {/* Order Confirmation */}
        {currentScreen === 'order-confirmation' && currentOrderId && (
          <OrderConfirmation
            orderId={currentOrderId}
            onContinueShopping={() => setCurrentScreen('browse')}
            onTrackOrder={() => setCurrentScreen('tracking')}
          />
        )}

        {/* M-Pesa Payment Overlay */}
        {showPayment && selectedProduct && (
          <MPesaPayment
            product={selectedProduct}
            onClose={() => setShowPayment(false)}
            onSuccess={handlePaymentSuccess}
          />
        )}

        {/* Sign-in sheet (OTP). Opened on demand, e.g. when a guest taps Buy. */}
        {authOpen && (
          <div className="fixed inset-0 z-[70] bg-white overflow-y-auto">
            <div className="relative max-w-md md:max-w-lg mx-auto">
              <button onClick={() => closeAuth(false)} className="absolute top-3 right-3 z-10 p-2 rounded-full bg-gray-100" aria-label="Close">
                <X size={18} />
              </button>
              <RoleBasedAuth onRoleSelect={() => closeAuth(true)} />
            </div>
          </div>
        )}

        {/* Bottom Navigation */}
        {showBottomNav && currentScreen !== 'landing' && (
          <BottomNav
            activeTab={getActiveTab()}
            onTabChange={handleNavChange}
          />
        )}
      </div>
    </div>
  );
}
