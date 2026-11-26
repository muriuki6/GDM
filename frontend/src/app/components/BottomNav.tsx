import { Home, Search, ScanLine, Leaf, BarChart3 } from 'lucide-react';

export type NavTab = 'home' | 'browse' | 'scan' | 'impact' | 'seller';

interface BottomNavProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const tabs = [
    { id: 'home' as NavTab, label: 'Home', icon: Home },
    { id: 'browse' as NavTab, label: 'Shop', icon: Search },
    { id: 'scan' as NavTab, label: 'Scan', icon: ScanLine, center: true },
    { id: 'impact' as NavTab, label: 'Impact', icon: Leaf },
    { id: 'seller' as NavTab, label: 'Sell', icon: BarChart3 },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-md md:max-w-none mx-auto bg-white border-t border-gray-100 z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
      <div className="flex items-end justify-around px-2 pb-3 pt-2 md:max-w-2xl md:mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          if (tab.center) {
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className="flex flex-col items-center -mt-6 "
              >
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 ${
                    isActive
                      ? 'bg-primary/80 shadow-primary/30'
                      : 'bg-primary shadow-primary/20'
                  }`}
                >
                  <Icon size={26} className="text-white" />
                </div>
                <span className="text-[10px] mt-1.5 font-medium text-primary">{tab.label}</span>
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition-colors min-w-[48px] ${
                isActive ? 'text-primary' : 'text-gray-400'
              }`}
            >
              <Icon size={22} strokeWidth={isActive ? 2.2 : 1.8} />
              <span className={`text-[10px] font-medium ${isActive ? 'text-primary' : 'text-gray-400'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
