import { Product } from '@/app/types';

interface ProductCardProps {
  product: Product;
  onClick: () => void;
}

export function ProductCard({ product, onClick }: ProductCardProps) {
  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-lg overflow-hidden cursor-pointer border border-gray-100 hover:border-[#2D5F3F] transition-colors"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-gray-100">
        <img 
          src={product.image} 
          alt={product.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-2 left-2 bg-white px-2 py-0.5 rounded text-xs font-medium">
          Grade {product.grade}
        </div>
      </div>
      <div className="p-2.5">
        <h3 className="font-medium text-sm text-gray-900 mb-0.5 truncate">{product.name}</h3>
        <p className="text-xs text-gray-500 mb-2">{product.category}</p>
        <span className="font-semibold text-[#2D5F3F]">
          Ksh {product.price.toLocaleString()}
        </span>
      </div>
    </div>
  );
}