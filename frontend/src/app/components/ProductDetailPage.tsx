import { ArrowLeft, Shield, CheckCircle, AlertCircle } from 'lucide-react';
import { Product } from '@/app/types';

interface ProductDetailPageProps {
  product: Product;
  onBack: () => void;
  onBuyNow: () => void;
}

export function ProductDetailPage({ product, onBack, onBuyNow }: ProductDetailPageProps) {
  return (
    <div className="min-h-screen bg-white pb-24">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 hover:bg-gray-100 rounded-full">
          <ArrowLeft size={20} />
        </button>
        <h2 className="font-medium text-sm">Product Details</h2>
      </div>

      {/* Product Image */}
      <div className="relative aspect-square bg-gray-100">
        <img 
          src={product.image} 
          alt={product.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-3 left-3 bg-white px-2.5 py-1 rounded shadow-sm">
          <span className="text-xs font-medium">Grade {product.grade}</span>
        </div>
      </div>

      <div className="px-4 py-5">
        {/* Product Info */}
        <div className="mb-5">
          <h1 className="text-xl font-semibold text-gray-900 mb-1">{product.name}</h1>
          <p className="text-sm text-gray-500 mb-3">{product.category}</p>
          <div className="text-2xl font-semibold text-[#2D5F3F]">
            Ksh {product.price.toLocaleString()}
          </div>
        </div>

        {/* Digital Product Passport */}
        <div className="mb-5 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <h3 className="font-medium text-gray-900 mb-3 text-sm">Digital Product Passport</h3>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Fabric</span>
              <span className="text-sm font-medium">{product.fabricType}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Origin</span>
              <span className="text-sm font-medium">{product.origin}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Importer</span>
              <span className="text-sm text-gray-500">{product.importerId}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t">
              <span className="text-sm text-gray-600">KEBS Certified</span>
              <div className="flex items-center gap-1">
                {product.kebsCertified ? (
                  <>
                    <CheckCircle className="text-green-600" size={14} />
                    <span className="text-sm font-medium text-green-600">Verified</span>
                  </>
                ) : (
                  <span className="text-sm text-gray-500">No</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quality Check */}
        {product.defects.length === 0 ? (
          <div className="mb-5 p-3 bg-green-50 rounded-lg border border-green-200 flex items-start gap-2.5">
            <Shield className="text-green-600 flex-shrink-0 mt-0.5" size={18} />
            <div>
              <div className="font-medium text-sm text-green-900 mb-0.5">Quality Verified</div>
              <div className="text-xs text-green-700">
                No defects detected. Passed GDM quality inspection.
              </div>
            </div>
          </div>
        ) : (
          <div className="mb-5 p-3 bg-amber-50 rounded-lg border border-amber-200 flex items-start gap-2.5">
            <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
            <div>
              <div className="font-medium text-sm text-amber-900 mb-1">Minor Issues</div>
              <ul className="text-xs text-amber-700 space-y-0.5">
                {product.defects.map((defect, idx) => (
                  <li key={idx}>• {defect}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Service Life Info */}
        <div className="p-3 bg-blue-50 rounded-lg border border-blue-100">
          <div className="text-xs text-blue-900">
            <span className="font-medium">Service Life:</span> {product.serviceLife} months estimated wear
          </div>
        </div>
      </div>

      {/* Buy Button - Fixed at bottom */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto p-4 bg-white border-t">
        <button 
          onClick={onBuyNow}
          className="w-full bg-[#2D5F3F] text-white py-3.5 rounded-lg font-medium hover:bg-[#234a32] transition-colors"
        >
          Buy Now via M-Pesa
        </button>
      </div>
    </div>
  );
}
