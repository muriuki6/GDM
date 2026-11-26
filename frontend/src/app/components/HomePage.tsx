import { Search } from 'lucide-react';
import { ProductCard } from './ProductCard';
import { mockProducts } from '@/app/data/mockData';
import { Product } from '@/app/types';

interface HomePageProps {
  onProductClick: (product: Product) => void;
}

export function HomePage({ onProductClick }: HomePageProps) {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-[#2D5F3F] text-white px-4 py-5 sticky top-0 z-10">
        <h1 className="text-xl font-medium mb-3">GDM</h1>
        
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search mitumba..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg text-gray-900 text-sm placeholder:text-gray-500"
          />
        </div>
      </div>

      {/* Product Grid */}
      <div className="p-4">
        <div className="grid grid-cols-2 gap-3">
          {mockProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onClick={() => onProductClick(product)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
