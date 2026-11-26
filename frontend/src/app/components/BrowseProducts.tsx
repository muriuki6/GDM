import { useState } from 'react';
import { ArrowLeft, Search, SlidersHorizontal, CheckCircle, Star, Flame, Cpu, X } from 'lucide-react';
import { useCatalog, CatalogState } from '@/app/api/store';
import type { Product } from '@/app/types';

interface BrowseProductsProps {
  onBack: () => void;
  onProductSelect: (productId: string) => void;
  cartCount?: number;
  onCartClick?: () => void;
  onHelpClick?: () => void;
  onAccountClick?: () => void;
}

// Seller info now comes from the real vendor record on each product (name, market location, GDM Pro flag, KEBS status).
// Ratings/reviews are intentionally not shown: there is no review system yet, so any number would be invented.
const sellerFor = (p: Product) => ({
  name: p.vendor?.name ?? 'GDM Vendor',
  stall: p.vendor?.location ?? '',
  verified: p.kebsCertified,
  badge: p.vendor?.isPro ? 'GDM Pro' : undefined,
});

const aiRecommendations = ['Vintage Denim Jacket', 'Oxford Button Shirt', 'Floral Maxi Dress', 'Leather Belt'];

export function BrowseProducts({
  onBack,
  onProductSelect,
}: BrowseProductsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [showAiSearch, setShowAiSearch] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const { products } = useCatalog();
  const categories = ['All', ...Array.from(new Set(products.map(p => p.category)))];

  const filteredProducts = products.filter(p => {
    const matchesSearch = searchQuery
      ? p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase())
      : true;
    const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
    const matchesFilter =
      activeFilter === null ? true :
      activeFilter === 'verified' ? p.isEcoCertified :
      activeFilter === 'gradeA' ? p.grade === 'A' :
      activeFilter === 'hot' ? p.price < 600 :
      true;
    return matchesSearch && matchesCategory && matchesFilter;
  });

  return (
    <CatalogState>
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="sticky top-[var(--nav-h,0px)] z-20 bg-white border-b border-gray-100 shadow-sm">
        <div className="px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-1.5 hover:bg-gray-100 rounded-xl transition-colors">
            <ArrowLeft size={20} className="text-gray-700" />
          </button>
          <div className="flex-1">
            <p className="text-gray-900" style={{ fontSize: '15px', fontWeight: 600 }}>Browse Marketplace</p>
            <p className="text-gray-400" style={{ fontSize: '11px' }}>{products.length} verified items</p>
          </div>
          <button
            onClick={() => setShowAiSearch(!showAiSearch)}
            className={`p-2 rounded-xl transition-colors ${showAiSearch ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}
            title="AI Search"
          >
            <Cpu size={18} />
          </button>
          <button className="p-2 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition-colors">
            <SlidersHorizontal size={18} />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items, categories, sellers..."
              className="w-full pl-9 pr-9 py-2.5 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:bg-white transition-colors"
              style={{ fontSize: '13px' }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X size={15} className="text-gray-400" />
              </button>
            )}
          </div>
        </div>

        {/* AI Recommendations */}
        {showAiSearch && (
          <div className="px-4 pb-3">
            <div className="bg-primary/5 rounded-xl p-3 border border-primary/10">
              <div className="flex items-center gap-2 mb-2">
                <Cpu size={14} className="text-primary" />
                <p className="text-primary" style={{ fontSize: '12px', fontWeight: 600 }}>AI Recommendations for Njeri</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {aiRecommendations.map((rec) => (
                  <button
                    key={rec}
                    onClick={() => { setSearchQuery(rec); setShowAiSearch(false); }}
                    className="bg-white border border-primary/20 text-primary rounded-lg px-3 py-1 active:scale-95 transition-transform"
                    style={{ fontSize: '11px', fontWeight: 500 }}
                  >
                    {rec}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Filter Chips */}
        <div className="px-4 pb-3 flex gap-2 overflow-x-auto scrollbar-none">
          {[
            { id: null, label: 'All Items' },
            { id: 'gradeA', label: '⭐ Grade A' },
            { id: 'verified', label: '♻️ Eco Certified' },
            { id: 'hot', label: '🔥 Under Ksh 600' },
          ].map((f) => (
            <button
              key={String(f.id)}
              onClick={() => setActiveFilter(f.id)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-xl transition-colors ${
                activeFilter === f.id
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              style={{ fontSize: '12px', fontWeight: 500 }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Tabs */}
      <div className="bg-white border-b border-gray-100 px-4 py-2 flex gap-2 overflow-x-auto scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`flex-shrink-0 px-4 py-2 rounded-xl transition-colors ${
              activeCategory === cat
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
            style={{ fontSize: '12px', fontWeight: 500 }}
          >
            {cat}
            {cat !== 'All' && (
              <span className={`ml-1.5 ${activeCategory === cat ? 'text-white/70' : 'text-gray-400'}`} style={{ fontSize: '10px' }}>
                {products.filter(p => p.category === cat).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Results Count */}
      <div className="px-4 py-3 flex items-center justify-between">
        <p className="text-gray-500" style={{ fontSize: '12px' }}>
          {filteredProducts.length} results
          {activeCategory !== 'All' && ` in ${activeCategory}`}
          {searchQuery && ` for "${searchQuery}"`}
        </p>
        {(activeFilter || activeCategory !== 'All' || searchQuery) && (
          <button
            onClick={() => { setActiveFilter(null); setActiveCategory('All'); setSearchQuery(''); }}
            className="text-primary flex items-center gap-1"
            style={{ fontSize: '12px' }}
          >
            <X size={12} /> Clear
          </button>
        )}
      </div>

      {/* Product Grid */}
      <div className="px-4 md:px-6 grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 pb-4">
        {filteredProducts.map((product, idx) => {
          const seller = sellerFor(product);
          return (
            <button
              key={product.id}
              onClick={() => onProductSelect(product.id)}
              className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm active:scale-95 transition-transform text-left"
            >
              {/* Image */}
              <div className="relative aspect-[4/5] bg-gray-100">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                {/* Grade Badge */}
                <div
                  className={`absolute top-2 right-2 w-7 h-7 rounded-xl flex items-center justify-center shadow-sm ${
                    product.grade === 'A' ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-white'
                  }`}
                  style={{ fontSize: '11px', fontWeight: 700 }}
                >
                  {product.grade}
                </div>
                {/* Eco Badge */}
                {product.isEcoCertified && (
                  <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm rounded-lg px-1.5 py-0.5 border border-primary/10">
                    <span style={{ fontSize: '9px', fontWeight: 600 }} className="text-primary">♻️ ECO</span>
                  </div>
                )}
                {/* Hot badge */}
                {product.price < 500 && (
                  <div className="absolute bottom-2 left-2 bg-red-500 text-white rounded-lg px-1.5 py-0.5 flex items-center gap-0.5">
                    <Flame size={9} />
                    <span style={{ fontSize: '9px', fontWeight: 600 }}>HOT</span>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="p-3">
                <p className="text-gray-400" style={{ fontSize: '10px' }}>{product.category}</p>
                <p className="text-gray-900 line-clamp-2 leading-tight mb-1.5" style={{ fontSize: '13px', fontWeight: 600 }}>
                  {product.name}
                </p>
                <p className="text-primary mb-2" style={{ fontSize: '15px', fontWeight: 700 }}>
                  Ksh {product.price.toLocaleString()}
                </p>

                {/* Seller info */}
                <div className="flex items-center gap-1.5 pt-2 border-t border-gray-50">
                  <div
                    className={`w-5 h-5 rounded-lg flex items-center justify-center flex-shrink-0 ${seller.verified ? 'bg-primary' : 'bg-gray-200'}`}
                    style={{ fontSize: '8px', fontWeight: 700, color: seller.verified ? 'white' : '#666' }}
                  >
                    {seller.verified ? <CheckCircle size={11} className="text-white" /> : seller.name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-gray-700 truncate" style={{ fontSize: '10px', fontWeight: 500 }}>{seller.name}</p>
                    {seller.stall && (
                      <p className="text-gray-400 truncate" style={{ fontSize: '9px' }}>{seller.stall}</p>
                    )}
                  </div>
                  {seller.badge && (
                    <span
                      className="bg-primary/10 text-primary rounded-md px-1.5 py-0.5 flex-shrink-0"
                      style={{ fontSize: '8px', fontWeight: 600 }}
                    >
                      {seller.badge}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-16 px-8">
          <p className="text-gray-400" style={{ fontSize: '15px' }}>No items found</p>
          <p className="text-gray-400 mt-1" style={{ fontSize: '13px' }}>Try a different search or category</p>
          <button
            onClick={() => { setSearchQuery(''); setActiveCategory('All'); setActiveFilter(null); }}
            className="mt-4 bg-primary text-white px-6 py-2.5 rounded-xl active:scale-95 transition-transform"
            style={{ fontSize: '13px', fontWeight: 500 }}
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
    </CatalogState>
  );
}
