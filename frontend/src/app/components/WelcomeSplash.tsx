import { Leaf, Shield, TrendingUp, ArrowRight } from 'lucide-react';

interface WelcomeSplashProps {
  onGetStarted: () => void;
}

export function WelcomeSplash({ onGetStarted }: WelcomeSplashProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#2D5F3F] to-[#1a3a26] text-white flex flex-col">
      {/* Logo & Title */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="relative w-24 h-24 mb-6">
          <div className="absolute inset-0 bg-white/20 rounded-full animate-ping" />
          <div className="relative w-24 h-24 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-sm border-2 border-white/20">
            <Leaf size={48} className="text-white" />
          </div>
        </div>
        
        <h1 className="text-4xl font-bold mb-3">GDM</h1>
        <p className="text-xl text-green-100 mb-2">Gikomba Digital Marketplace</p>
        <p className="text-sm text-green-200 max-w-sm">
          Quality Mitumba • Verified Origins • Circular Economy
        </p>
      </div>

      {/* Features */}
      <div className="px-6 pb-8 space-y-4">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <Shield size={20} />
            </div>
            <div>
              <h3 className="font-semibold mb-1">M-Pesa Escrow Protected</h3>
              <p className="text-sm text-green-100">
                Your money is safe until you confirm satisfaction
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <Leaf size={20} />
            </div>
            <div>
              <h3 className="font-semibold mb-1">Circular Economy System</h3>
              <p className="text-sm text-green-100">
                Return items for points, close the loop, save the planet
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <TrendingUp size={20} />
            </div>
            <div>
              <h3 className="font-semibold mb-1">For Vendors Too</h3>
              <p className="text-sm text-green-100">
                Digital ledgers for loans, safer operations
              </p>
            </div>
          </div>
        </div>

        <button 
          onClick={onGetStarted}
          className="w-full bg-white text-[#2D5F3F] py-4 rounded-lg font-semibold hover:bg-green-50 transition-colors flex items-center justify-center gap-2 mt-6"
        >
          Get Started
          <ArrowRight size={20} />
        </button>

        <p className="text-xs text-center text-green-200 mt-4">
          Supporting 2M livelihoods • Ksh 28B annual trade • Zero waste future
        </p>
      </div>
    </div>
  );
}
