import { ArrowLeft, Leaf, Users, TrendingUp, Globe, Recycle, Heart, ChevronRight, Star, Target, Zap } from 'lucide-react';

interface ImpactVisionProps {
  onBack: () => void;
}

const sdgs = [
  { num: '01', title: 'No Poverty', desc: 'Supporting 2M+ trader livelihoods in Kenya', color: '#E5243B', progress: 68 },
  { num: '08', title: 'Decent Work & Growth', desc: 'Digital tools enabling formal business growth', color: '#A21942', progress: 74 },
  { num: '11', title: 'Sustainable Cities', desc: 'Reducing urban textile waste in Nairobi & Mombasa', color: '#FD9D24', progress: 55 },
  { num: '12', title: 'Responsible Consumption', desc: 'Circular economy model for second-hand fashion', color: '#BF8B2E', progress: 82 },
  { num: '13', title: 'Climate Action', desc: '40,000 tonnes of textile waste diverted annually', color: '#3F7E44', progress: 61 },
];

const impactNumbers = [
  { value: '2.1M', label: 'Trader Livelihoods', sub: 'supported across Kenya', icon: Users, color: 'bg-primary/10 text-primary' },
  { value: '40K', label: 'Tonnes Diverted', sub: 'from landfill per year', icon: Recycle, color: 'bg-emerald-50 text-emerald-600' },
  { value: '180K+', label: 'Items Verified', sub: 'through GDM QC system', icon: Star, color: 'bg-blue-50 text-blue-600' },
  { value: 'Ksh 4.2B', label: 'Sector Value', sub: 'annual mitumba economy', icon: TrendingUp, color: 'bg-amber-50 text-amber-600' },
  { value: '6 Cities', label: 'Market Coverage', sub: 'Nairobi · Mombasa · Kisumu+', icon: Globe, color: 'bg-purple-50 text-purple-600' },
  { value: '87%', label: 'Buyer Satisfaction', sub: 'across 12,000 orders', icon: Heart, color: 'bg-rose-50 text-rose-600' },
];

const sustainabilityGoals = [
  { goal: 'Divert 100K tonnes textile waste by 2027', current: 40, target: 100, unit: 'K tonnes', color: 'bg-emerald-500' },
  { goal: 'Onboard 50,000 verified vendors by 2026', current: 18, target: 50, unit: 'K vendors', color: 'bg-primary' },
  { goal: 'Issue 500K Digital Product Passports', current: 180, target: 500, unit: 'K DPPs', color: 'bg-blue-500' },
  { goal: 'Process Ksh 10B in M-Pesa escrow by 2026', current: 4.2, target: 10, unit: 'B Ksh', color: 'bg-amber-500' },
];

const empowermentPillars = [
  {
    icon: Zap,
    title: 'Youth Entrepreneurship',
    desc: '34% of GDM vendors are under 30 years old. We provide free digital onboarding, mobile payment tools, and micro-inventory management for first-time sellers.',
    stat: '6,200 youth vendors',
    bg: 'bg-amber-50',
    accent: 'text-amber-600',
  },
  {
    icon: Users,
    title: 'Women in Trade',
    desc: '58% of our verified sellers are women, supported through GDM Pro digital financial ledgers that enable access to micro-loans and formal bank financing.',
    stat: '10,400 women traders',
    bg: 'bg-rose-50',
    accent: 'text-rose-600',
  },
  {
    icon: Globe,
    title: 'Community Growth',
    desc: 'Beyond Nairobi — GDM is expanding the verified mitumba ecosystem to secondary cities, connecting rural buyers to quality-graded clothing.',
    stat: '6 cities, 22 market hubs',
    bg: 'bg-blue-50',
    accent: 'text-blue-600',
  },
];

const climateImpact = [
  { label: 'CO₂ avoided', value: '12,000 tonnes', note: 'vs. new garment production' },
  { label: 'Water saved', value: '4.8B litres', note: 'equivalent to 1,920 Olympic pools' },
  { label: 'Landfill diverted', value: '40,000 tonnes', note: 'per year through circular economy' },
];

export function ImpactVision({ onBack }: ImpactVisionProps) {
  return (
    <div className="min-h-screen bg-gray-50 pb-24 lg:[&>*:not(:first-child)]:max-w-4xl lg:[&>*:not(:first-child)]:mx-auto lg:[&>*:not(:first-child)]:w-full">
      {/* Header */}
      <div className="bg-primary px-5 pt-5 pb-8 relative overflow-hidden">
        <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full bg-white/5" />
        <div className="absolute bottom-0 right-8 w-28 h-28 rounded-full bg-white/5" />

        <button onClick={onBack} className="flex items-center gap-2 text-white/70 mb-5 hover:text-white transition-colors">
          <ArrowLeft size={18} />
          <span style={{ fontSize: '13px' }}>Back</span>
        </button>

        <div className="flex items-center gap-2 mb-2">
          <div className="bg-white/20 rounded-lg px-2.5 py-1">
            <span className="text-white/80" style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.08em' }}>INVESTOR BRIEF</span>
          </div>
          <div className="bg-yellow-400/20 rounded-lg px-2.5 py-1">
            <span className="text-yellow-200" style={{ fontSize: '10px', fontWeight: 600 }}>2025 REPORT</span>
          </div>
        </div>

        <h1 className="text-white mb-2" style={{ fontSize: '24px', fontWeight: 700, lineHeight: 1.2 }}>
          Impact &<br />Vision Report
        </h1>
        <p className="text-green-200" style={{ fontSize: '13px', lineHeight: 1.6 }}>
          GDM is building Kenya's first circular fashion economy — digitising the mitumba sector to create verified livelihoods and measurable climate impact.
        </p>

        {/* SDG Row */}
        <div className="mt-5 flex items-center gap-2">
          <span className="text-white/40" style={{ fontSize: '10px' }}>Aligned with SDGs:</span>
          {sdgs.map((s) => (
            <div
              key={s.num}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-sm"
              style={{ backgroundColor: s.color, fontSize: '11px', fontWeight: 700 }}
              title={s.title}
            >
              {s.num.replace('0', '')}
            </div>
          ))}
        </div>
      </div>

      {/* Impact Numbers Grid */}
      <div className="px-5 -mt-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <p className="text-gray-500 mb-3" style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Key Metrics</p>
          <div className="grid grid-cols-2 gap-3">
            {impactNumbers.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${item.color}`}>
                    <Icon size={16} />
                  </div>
                  <div>
                    <p className="text-gray-900" style={{ fontSize: '17px', fontWeight: 700, lineHeight: 1 }}>{item.value}</p>
                    <p className="text-gray-600" style={{ fontSize: '11px', fontWeight: 500 }}>{item.label}</p>
                    <p className="text-gray-400" style={{ fontSize: '10px' }}>{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* SDG Alignment */}
      <div className="px-5 mt-5">
        <p className="text-gray-900 mb-3" style={{ fontSize: '15px', fontWeight: 600 }}>SDG Progress Tracker</p>
        <div className="space-y-3">
          {sdgs.map((sdg) => (
            <div key={sdg.num} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
              <div className="flex items-start gap-3 mb-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white flex-shrink-0"
                  style={{ backgroundColor: sdg.color, fontSize: '13px', fontWeight: 700 }}
                >
                  {sdg.num}
                </div>
                <div className="flex-1">
                  <p className="text-gray-900" style={{ fontSize: '13px', fontWeight: 600 }}>{sdg.title}</p>
                  <p className="text-gray-500" style={{ fontSize: '11px', lineHeight: 1.5 }}>{sdg.desc}</p>
                </div>
                <span className="text-gray-700" style={{ fontSize: '15px', fontWeight: 700 }}>{sdg.progress}%</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${sdg.progress}%`, backgroundColor: sdg.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sustainability Goals */}
      <div className="px-5 mt-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-gray-900" style={{ fontSize: '15px', fontWeight: 600 }}>2026 Sustainability Goals</p>
          <Target size={16} className="text-gray-400" />
        </div>
        <div className="space-y-3">
          {sustainabilityGoals.map((goal) => {
            const pct = Math.round((goal.current / goal.target) * 100);
            return (
              <div key={goal.goal} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                <p className="text-gray-700 mb-2" style={{ fontSize: '12px', lineHeight: 1.4 }}>{goal.goal}</p>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-gray-500" style={{ fontSize: '11px' }}>Progress: {goal.current}{goal.unit.split(' ')[1] ? '' : ''} / {goal.target} {goal.unit}</span>
                  <span className="text-gray-700" style={{ fontSize: '12px', fontWeight: 600 }}>{pct}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${goal.color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Climate Impact */}
      <div className="px-5 mt-5">
        <p className="text-gray-900 mb-3" style={{ fontSize: '15px', fontWeight: 600 }}>Climate Impact</p>
        <div className="bg-gradient-to-br from-primary to-emerald-700 rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/5" />
          <div className="absolute right-4 bottom-2 w-16 h-16 rounded-full bg-white/5" />
          <div className="flex items-center gap-2 mb-4">
            <Leaf size={18} className="text-green-200" />
            <p className="text-white" style={{ fontSize: '13px', fontWeight: 600 }}>Annual Environmental Savings</p>
          </div>
          <div className="space-y-3">
            {climateImpact.map((item) => (
              <div key={item.label} className="flex items-start justify-between">
                <div>
                  <p className="text-white" style={{ fontSize: '18px', fontWeight: 700 }}>{item.value}</p>
                  <p className="text-green-200" style={{ fontSize: '11px' }}>{item.note}</p>
                </div>
                <div className="bg-white/10 rounded-xl px-3 py-1.5 mt-1">
                  <p className="text-green-100" style={{ fontSize: '11px', fontWeight: 500 }}>{item.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Economic Empowerment */}
      <div className="px-5 mt-5">
        <p className="text-gray-900 mb-3" style={{ fontSize: '15px', fontWeight: 600 }}>Economic Empowerment</p>
        <div className="space-y-3">
          {empowermentPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${pillar.bg}`}>
                    <Icon size={18} className={pillar.accent} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-1">
                      <p className="text-gray-900" style={{ fontSize: '13px', fontWeight: 600 }}>{pillar.title}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-lg ${pillar.bg} ${pillar.accent}`} style={{ fontSize: '10px', fontWeight: 600 }}>
                        {pillar.stat}
                      </span>
                    </div>
                    <p className="text-gray-500" style={{ fontSize: '12px', lineHeight: 1.5 }}>{pillar.desc}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Vision Statement */}
      <div className="px-5 mt-5 mb-4">
        <div className="bg-gray-900 rounded-2xl p-5 relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/5" />
          <p className="text-gray-400 mb-2" style={{ fontSize: '10px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Our Vision</p>
          <p className="text-white mb-3" style={{ fontSize: '16px', fontWeight: 600, lineHeight: 1.4 }}>
            "A circular fashion economy where every garment lives its full life — and every trader thrives digitally."
          </p>
          <p className="text-gray-400" style={{ fontSize: '12px', lineHeight: 1.6 }}>
            GDM is the infrastructure layer that connects Kenya's 2 million mitumba traders to digital markets, verified quality, and climate-conscious commerce — building livelihoods while protecting the planet.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <div className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center">
              <Leaf size={14} className="text-white" />
            </div>
            <div>
              <p className="text-white" style={{ fontSize: '12px', fontWeight: 600 }}>Gikomba Digital Marketplace</p>
              <p className="text-gray-500" style={{ fontSize: '10px' }}>Nairobi, Kenya · Est. 2024</p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA for investors */}
      <div className="px-5 mb-2">
        <button className="w-full border-2 border-primary text-primary py-4 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-transform" style={{ fontWeight: 600, fontSize: '14px' }}>
          Download Full Impact Report
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
