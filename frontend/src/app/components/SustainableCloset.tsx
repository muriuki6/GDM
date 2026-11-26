import { ArrowLeft, Leaf, Gift, TrendingUp, Recycle, Calendar } from 'lucide-react';
import { mockUserPurchases } from '@/app/data/mockData';

interface SustainableClosetProps {
  onBack: () => void;
}

export function SustainableCloset({ onBack }: SustainableClosetProps) {
  const totalPoints = 3450;
  const totalDiverted = 12.8; // kg of textile waste

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-emerald-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b px-4 py-3 flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full">
          <ArrowLeft size={20} />
        </button>
        <h2 className="font-medium">My Sustainable Closet</h2>
      </div>

      <div className="px-4 py-6">
        {/* Eco Credit Balance */}
        <div className="bg-gradient-to-br from-[#2D5F3F] to-[#1a3a26] text-white rounded-2xl p-6 mb-6 shadow-lg">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-green-200 text-sm mb-1">Your Eco-Credit Balance</p>
              <div className="text-4xl font-bold">{totalPoints.toLocaleString()}</div>
              <p className="text-sm text-green-100 mt-1">Points = Ksh {totalPoints.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-white/10 rounded-full">
              <Leaf size={28} />
            </div>
          </div>
          
          <div className="flex items-center gap-2 pt-4 border-t border-white/20">
            <Gift size={16} />
            <span className="text-sm">Use points as discount on your next purchase</span>
          </div>
        </div>

        {/* Impact Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Recycle className="text-[#2D5F3F]" size={20} />
              <span className="text-xs text-gray-600">Waste Diverted</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">{totalDiverted} kg</div>
            <p className="text-xs text-gray-500 mt-1">From Nairobi River</p>
          </div>
          
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="text-[#2D5F3F]" size={20} />
              <span className="text-xs text-gray-600">Returns Made</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">4</div>
            <p className="text-xs text-gray-500 mt-1">Circular actions</p>
          </div>
        </div>

        {/* Environmental Impact Banner */}
        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-5 mb-6 border border-blue-200">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-500 rounded-full flex-shrink-0">
              <Leaf className="text-white" size={20} />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Your Environmental Impact</h4>
              <p className="text-sm text-gray-700 mb-3">
                By using GDM's circular economy system, you've helped prevent {totalDiverted}kg of textile waste 
                from ending up in the Nairobi River or being burned.
              </p>
              <div className="flex items-center gap-2 text-xs text-blue-700 font-medium">
                <span>🌍 SDG 12: Responsible Consumption</span>
              </div>
            </div>
          </div>
        </div>

        {/* My Items */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-4">My Active Items</h3>
          
          <div className="space-y-4">
            {mockUserPurchases.map((purchase) => {
              const isNearExpiry = purchase.daysRemaining <= 60;
              
              return (
                <div key={purchase.id} className="bg-white rounded-xl p-4 shadow-sm">
                  <div className="flex gap-4 mb-4">
                    <img 
                      src={purchase.product.image} 
                      alt={purchase.product.name}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900 mb-1">{purchase.product.name}</h4>
                      <p className="text-sm text-gray-600 mb-2">Purchased {new Date(purchase.purchaseDate).toLocaleDateString()}</p>
                      <div className="text-sm">
                        <span className="text-gray-600">Service Life: </span>
                        <span className="font-medium text-gray-900">{purchase.product.serviceLife} months</span>
                      </div>
                    </div>
                  </div>

                  {/* Countdown */}
                  <div className={`p-3 rounded-lg mb-3 ${
                    isNearExpiry ? 'bg-amber-50 border border-amber-200' : 'bg-gray-50'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Calendar size={16} className={isNearExpiry ? 'text-amber-600' : 'text-gray-600'} />
                        <span className="text-sm font-medium text-gray-700">Days Remaining</span>
                      </div>
                      <span className={`text-lg font-bold ${
                        isNearExpiry ? 'text-amber-600' : 'text-gray-900'
                      }`}>
                        {purchase.daysRemaining}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${isNearExpiry ? 'bg-amber-500' : 'bg-[#2D5F3F]'} transition-all`}
                        style={{ width: `${(purchase.daysRemaining / (purchase.product.serviceLife * 30)) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Action Button */}
                  {isNearExpiry ? (
                    <button className="w-full bg-gradient-to-r from-[#2D5F3F] to-[#1a3a26] text-white py-3 rounded-lg font-medium hover:from-[#234a32] hover:to-[#142a1d] transition-colors flex items-center justify-center gap-2">
                      <Gift size={18} />
                      Return & Earn {purchase.pointsEarnable} Points
                    </button>
                  ) : (
                    <div className="text-center text-sm text-gray-600">
                      Service life ends on {new Date(purchase.serviceLifeEnd).toLocaleDateString()}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* How It Works */}
        <div className="bg-white rounded-xl p-5 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-4">How the Circular Loop Works</h3>
          
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-[#2D5F3F] text-white rounded-full flex items-center justify-center font-semibold text-sm">
                1
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-1">Buy Quality</h4>
                <p className="text-sm text-gray-600">
                  Purchase verified mitumba with known service life
                </p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-[#2D5F3F] text-white rounded-full flex items-center justify-center font-semibold text-sm">
                2
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-1">Use Responsibly</h4>
                <p className="text-sm text-gray-600">
                  Enjoy your garment throughout its service life
                </p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-[#2D5F3F] text-white rounded-full flex items-center justify-center font-semibold text-sm">
                3
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-1">Return & Earn</h4>
                <p className="text-sm text-gray-600">
                  Bring it back before/at expiry for GDM Points
                </p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-[#2D5F3F] text-white rounded-full flex items-center justify-center font-semibold text-sm">
                4
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-1">Upcycle</h4>
                <p className="text-sm text-gray-600">
                  We convert it into new products - zero waste!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
