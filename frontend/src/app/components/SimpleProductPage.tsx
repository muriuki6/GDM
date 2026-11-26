import { ArrowLeft, CheckCircle, User, Ruler, Calendar, TrendingUp, ShoppingCart, HelpCircle } from 'lucide-react';
import { DigitalProductPassport } from './DigitalProductPassport';
import { useCatalog } from '@/app/api/store';
import { useRules } from '@/app/api/rules';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';

interface SimpleProductPageProps {
  onBack: () => void;
  onBuy: () => void;
  onFitCheck?: () => void;
  productId?: string;
  cartCount?: number;
  onCartClick?: () => void;
  onHelpClick?: () => void;
  onAccountClick?: () => void;
}

export function SimpleProductPage({
  onBack,
  onBuy,
  onFitCheck,
  productId = 'prod-001',
  cartCount = 0,
  onCartClick,
  onHelpClick,
  onAccountClick
}: SimpleProductPageProps) {
  const { products, loading } = useCatalog();
  const { provisional } = useRules();
  const product = products.find(p => p.id === productId);

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm text-gray-600">{loading ? 'Loading item…' : 'This item is no longer available.'}</p>
        <button onClick={onBack} className="px-4 py-2 rounded-xl bg-primary text-white text-sm">Back to shop</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-40">
      {/* Header */}
      <div className="sticky top-[var(--nav-h,0px)] z-10 bg-white border-b px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 hover:bg-gray-100 rounded-full">
          <ArrowLeft size={20} />
        </button>
        <h2 className="font-medium text-sm flex-1">Product Details</h2>

        {/* Top Action Icons */}
        <div className="flex items-center gap-2">
          {onHelpClick && (
            <button
              onClick={onHelpClick}
              className="p-2 hover:bg-gray-100 rounded-lg"
              title="Help"
            >
              <HelpCircle size={20} className="text-gray-700" />
            </button>
          )}

          {onAccountClick && (
            <button
              onClick={onAccountClick}
              className="p-2 hover:bg-gray-100 rounded-lg"
              title="Account"
            >
              <User size={20} className="text-gray-700" />
            </button>
          )}

          {onCartClick && (
            <button
              onClick={onCartClick}
              className="p-2 hover:bg-gray-100 rounded-lg relative"
              title="Cart"
            >
              <ShoppingCart size={20} className="text-gray-700" />
              {cartCount > 0 && (
                <div className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-xs font-bold text-white">{cartCount}</span>
                </div>
              )}
            </button>
          )}
        </div>
      </div>

      {/* GDM Verified Badge */}
      <div className="px-5 py-3 bg-primary/5 border-b border-primary/20">
        <div className="flex items-center gap-2">
          <CheckCircle className="text-primary" size={18} />
          <span className="font-semibold text-primary text-sm">GDM Verified & QC Approved</span>
        </div>
      </div>

      <div className="md:grid md:grid-cols-2 md:gap-8 md:px-6 md:pt-5">
      {/* Product Image */}
      <div className="aspect-square bg-gray-100 md:rounded-2xl md:overflow-hidden md:sticky md:top-4 md:self-start">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Product Info */}
      <div className="px-5 py-5 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 mb-1">{product.name}</h1>
          <p className="text-lg font-bold text-primary mb-2">Ksh {product.price.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground">{product.category}</p>
        </div>

        {/* Fit estimator entry: real garment measurements + a real estimate on demand */}
        {!['Accessories', 'Footwear'].includes(product.category) && (
        <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200 rounded-xl">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <User className="text-blue-600" size={20} />
              <p className="text-sm font-semibold text-gray-700">Will it fit you?</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs mb-3">
            {Object.entries(product.measurements).slice(0, 3).map(([k, val]) => (
              <div key={k} className="bg-white/80 p-2 rounded">
                <div className="flex items-center gap-1 text-gray-600 mb-1 capitalize"><Ruler className="w-3 h-3" /><span>{k}</span></div>
                <p className="font-semibold">{val as number}cm</p>
              </div>
            ))}
          </div>
          {onFitCheck && (
            <button onClick={onFitCheck} className="w-full bg-blue-600 text-white py-2.5 rounded-lg text-sm font-semibold active:scale-95 transition-transform">
              Check my fit
            </button>
          )}
        </div>
        )}

        {/* Service Life Box */}
        <div className="p-4 bg-gradient-to-br from-success/10 to-success/20 border-2 border-success/30 rounded-xl">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <Calendar className="text-success" size={20} />
              <p className="text-sm font-semibold text-gray-700">Service Life Tracker</p>
            </div>
            <div className="bg-success text-white px-3 py-1 rounded-full text-sm font-bold">
              {product.serviceLife} mo
            </div>
          </div>
          <p className="text-sm text-gray-700 mb-2">
            Predicted durability: <strong>{product.serviceLife} months</strong>
          </p>
          <div className="bg-white/80 p-3 rounded-lg">
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="text-success w-4 h-4" />
              <span className="text-success font-semibold">Earn up to {product.returnPointsEstimate ?? 0} EcoPoints on return{provisional('returnPointsRate') ? ' (provisional rate)' : ''}</span>
            </div>
            <p className="text-xs text-gray-600 mt-1">
              The service-life countdown starts on delivery; return it to a GDM collection point to earn points.
            </p>
          </div>
        </div>

        {/* Tabs for Details and DPP */}
        <Tabs defaultValue="details" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="dpp">Digital Passport</TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="mt-4 space-y-3">
            <div className="space-y-2">
              <h3 className="font-semibold text-sm">Description</h3>
              <p className="text-sm text-muted-foreground">
                Premium quality {product.fabricType.toLowerCase()} garment from {product.origin}.
                Thoroughly inspected and verified at our QC Hub.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-sm">Measurements</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {Object.entries(product.measurements).map(([key, value]) => (
                  <div key={key} className="flex justify-between border-b pb-1">
                    <span className="text-muted-foreground capitalize">{key}:</span>
                    <span className="font-medium">{value}cm</span>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
          <TabsContent value="dpp" className="mt-4">
            <DigitalProductPassport product={product} />
          </TabsContent>
        </Tabs>
      </div>
      </div>

      {/* Buy Button - sits above the bottom nav on phones, at the bottom edge on larger screens */}
      <div className="fixed bottom-[68px] left-0 right-0 max-w-md md:max-w-none mx-auto px-5 py-3 bg-white border-t shadow-lg">
        <button
          onClick={onBuy}
          className="w-full md:max-w-md md:mx-auto md:block bg-primary text-white py-4 rounded-xl active:scale-95 transition-transform"
          style={{ fontWeight: 600, fontSize: '15px' }}
        >
          Buy via M-Pesa Escrow
        </button>
      </div>
    </div>
  );
}
