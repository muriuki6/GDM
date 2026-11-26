import { useState } from 'react';
import { ArrowRight, CheckCircle, Leaf, ShieldCheck, Zap, Users, Recycle, TrendingUp } from 'lucide-react';

interface LandingScreenProps {
  onGetStarted: () => void;
  onSellerSignUp: () => void;
}

const sdgBadges = [
  { num: '1', label: 'No Poverty', color: '#E5243B' },
  { num: '8', label: 'Decent Work', color: '#A21942' },
  { num: '11', label: 'Sustainable Cities', color: '#FD9D24' },
  { num: '12', label: 'Responsible Consumption', color: '#BF8B2E' },
  { num: '13', label: 'Climate Action', color: '#3F7E44' },
];

const stats = [
  { value: '2M+', label: 'Trader Livelihoods', icon: Users },
  { value: '40K', label: 'Tonnes Diverted/yr', icon: Recycle },
  { value: '180K+', label: 'Verified Items', icon: ShieldCheck },
  { value: 'Ksh 200', label: 'Avg. Item Price', icon: TrendingUp },
];

export function LandingScreen({ onGetStarted, onSellerSignUp }: LandingScreenProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  const features = [
    {
      icon: ShieldCheck,
      title: 'Every Item Verified',
      desc: 'QC-graded, KEBS-compliant garments with Digital Product Passports — full transparency from bale to buyer.',
      accent: 'bg-primary/10 text-primary',
    },
    {
      icon: Zap,
      title: 'AI Fit Matching',
      desc: 'AI-powered size prediction and garment measurement tools so your clothes fit before they arrive.',
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      icon: Recycle,
      title: 'Circular Economy',
      desc: 'Return garments at end-of-life for EcoPoints. Track your environmental impact with every purchase.',
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      icon: Users,
      title: 'Vendor Empowerment',
      desc: 'Digital financial ledgers for bank loans, stall management tools, and GDM Pro subscriptions for growth.',
      accent: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="min-h-screen bg-white flex flex-col overflow-hidden">
      {/* Hero Section */}
      <div className="relative bg-primary px-6 pt-14 pb-10 overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full bg-white/5" />
        <div className="absolute top-12 -right-4 w-24 h-24 rounded-full bg-white/5" />
        <div className="absolute -bottom-6 -left-6 w-32 h-32 rounded-full bg-white/5" />

        {/* Logo */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-md">
            <Leaf size={22} className="text-primary" />
          </div>
          <div>
            <p className="text-white/60 text-xs tracking-widest uppercase">Gikomba Digital</p>
            <p className="text-white leading-tight tracking-tight" style={{ fontSize: '17px', fontWeight: 600 }}>Marketplace</p>
          </div>
        </div>

        {/* Headline */}
        <h1 className="text-white mb-3 leading-tight" style={{ fontSize: '28px', fontWeight: 700, lineHeight: '1.2' }}>
          Quality Mitumba,<br />
          <span className="text-green-200">Verified & Trusted.</span>
        </h1>
        <p className="text-green-100 mb-6 leading-relaxed" style={{ fontSize: '15px' }}>
          Kenya's first managed second-hand clothing marketplace — empowering 2 million traders and building a circular fashion economy.
        </p>

        {/* Key proof points */}
        <div className="space-y-2 mb-6">
          {['KEBS Certified Quality Standards', 'M-Pesa Escrow — Safe Payments', 'Digital Product Passport for every item'].map((point) => (
            <div key={point} className="flex items-center gap-2.5">
              <CheckCircle size={16} className="text-green-300 flex-shrink-0" />
              <span className="text-green-100" style={{ fontSize: '13px' }}>{point}</span>
            </div>
          ))}
        </div>

        {/* SDG Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-white/50 text-xs mr-1">Supporting SDGs:</span>
          {sdgBadges.map((sdg) => (
            <div
              key={sdg.num}
              className="w-7 h-7 rounded-md flex items-center justify-center text-white text-xs font-bold shadow-sm"
              style={{ backgroundColor: sdg.color }}
              title={sdg.label}
            >
              {sdg.num}
            </div>
          ))}
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 bg-gray-50 border-b border-gray-100">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="flex flex-col items-center py-4 px-2 border-r border-gray-100 last:border-r-0">
              <p className="text-primary" style={{ fontSize: '15px', fontWeight: 700 }}>{stat.value}</p>
              <p className="text-gray-500 text-center leading-tight" style={{ fontSize: '9px' }}>{stat.label}</p>
            </div>
          );
        })}
      </div>

      {/* Features Carousel */}
      <div className="flex-1 px-6 pt-6 pb-4">
        <p className="text-gray-500 text-xs uppercase tracking-wider mb-4 font-medium">Why GDM?</p>

        <div className="relative overflow-hidden">
          <div
            className="flex transition-transform duration-300 ease-in-out"
            style={{ transform: `translateX(-${activeSlide * 100}%)` }}
          >
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={i} className="min-w-full">
                  <div className="bg-gray-50 rounded-2xl p-5 border border-gray-100">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${f.accent}`}>
                      <Icon size={22} />
                    </div>
                    <h3 className="text-gray-900 mb-2" style={{ fontSize: '16px', fontWeight: 600 }}>{f.title}</h3>
                    <p className="text-gray-500 leading-relaxed" style={{ fontSize: '13px' }}>{f.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Slide Dots */}
        <div className="flex justify-center gap-2 mt-4">
          {features.map((_, i) => (
            <button
              key={i}
              onClick={() => setActiveSlide(i)}
              className={`rounded-full transition-all ${i === activeSlide ? 'w-6 h-2 bg-primary' : 'w-2 h-2 bg-gray-200'}`}
            />
          ))}
        </div>
      </div>

      {/* CTAs */}
      <div className="px-6 pb-8 pt-2 space-y-3">
        <button
          onClick={onGetStarted}
          className="w-full bg-primary text-white py-4 rounded-2xl flex items-center justify-center gap-2 shadow-md active:scale-95 transition-transform"
          style={{ fontWeight: 600, fontSize: '15px' }}
        >
          Browse the Marketplace
          <ArrowRight size={18} />
        </button>
        <button
          onClick={onSellerSignUp}
          className="w-full border-2 border-primary text-primary py-3.5 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-transform"
          style={{ fontWeight: 600, fontSize: '15px' }}
        >
          I'm a Trader — Get GDM Pro
        </button>
        <p className="text-center text-gray-400 text-xs pt-1">
          Trusted by vendors in Nairobi, Mombasa & Kisumu
        </p>
      </div>
    </div>
  );
}
