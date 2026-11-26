import { ArrowLeft, TrendingUp, Clock, Award, Download, Shield, Package, DollarSign } from 'lucide-react';
import { mockVendorStats } from '@/app/data/mockData';

interface VendorDashboardProps {
  onBack: () => void;
}

export function VendorDashboard({ onBack }: VendorDashboardProps) {
  const vendor = mockVendorStats;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[#2D5F3F] text-white px-4 py-4">
        <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-full mb-3">
          <ArrowLeft size={20} />
        </button>
        
        <div className="flex items-center gap-4">
          <img 
            src={vendor.avatar} 
            alt={vendor.name}
            className="w-16 h-16 rounded-full object-cover border-2 border-white"
          />
          <div className="flex-1">
            <h2 className="text-xl font-semibold">{vendor.name}</h2>
            <p className="text-sm text-green-100">GDM Verified Vendor</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="text-[#2D5F3F]" size={20} />
              <span className="text-xs text-gray-600">Total Sales</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              Ksh {vendor.totalSales.toLocaleString()}
            </div>
            <p className="text-xs text-green-600 mt-1">↑ 12% this month</p>
          </div>
          
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="text-amber-600" size={20} />
              <span className="text-xs text-gray-600">Escrow Pending</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              Ksh {vendor.escrowPending.toLocaleString()}
            </div>
            <p className="text-xs text-gray-500 mt-1">3 orders pending</p>
          </div>
        </div>

        {/* Credit Score & Compliance */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 mb-6 border border-blue-200">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Award className="text-blue-600" size={20} />
            Digital Credit Profile
          </h3>
          
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-700">Credit Score</span>
                <span className="text-lg font-bold text-blue-600">{vendor.creditScore}/100</span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full"
                  style={{ width: `${vendor.creditScore}%` }}
                />
              </div>
              <p className="text-xs text-gray-600 mt-1">
                Based on sales history, escrow reliability, and customer ratings
              </p>
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-700">Compliance Rating</span>
                <span className="text-lg font-bold text-green-600">{vendor.complianceRating}%</span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-green-500 to-green-600 rounded-full"
                  style={{ width: `${vendor.complianceRating}%` }}
                />
              </div>
              <p className="text-xs text-gray-600 mt-1">
                KEBS certification adherence and quality standards
              </p>
            </div>
          </div>
        </div>

        {/* Export Ledger */}
        <div className="bg-white rounded-xl p-5 mb-6 shadow-sm">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-1">Digital Financial Ledger</h3>
              <p className="text-sm text-gray-600">
                Export your verified sales history for bank loan applications
              </p>
            </div>
          </div>
          
          <button className="w-full bg-gradient-to-r from-[#2D5F3F] to-[#1a3a26] text-white py-4 rounded-lg font-medium hover:from-[#234a32] hover:to-[#142a1d] transition-colors flex items-center justify-center gap-2">
            <Download size={20} />
            Export Ledger for Bank Loan
          </button>
          
          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-xs text-blue-700">
              🏦 Compatible with Equity Bank, KCB, and Co-op Bank loan applications
            </p>
          </div>
        </div>

        {/* Business Stats */}
        <div className="bg-white rounded-xl p-5 mb-6 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-4">Business Performance</h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Package className="text-purple-600" size={20} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Items Sold</p>
                  <p className="text-xs text-gray-500">Lifetime total</p>
                </div>
              </div>
              <span className="text-xl font-bold text-gray-900">{vendor.itemsSold}</span>
            </div>
            
            <div className="flex items-center justify-between pb-3 border-b">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <DollarSign className="text-green-600" size={20} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Average Sale Value</p>
                  <p className="text-xs text-gray-500">Per transaction</p>
                </div>
              </div>
              <span className="text-xl font-bold text-gray-900">
                Ksh {Math.round(vendor.totalSales / vendor.itemsSold).toLocaleString()}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <TrendingUp className="text-blue-600" size={20} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Monthly Growth</p>
                  <p className="text-xs text-gray-500">vs. last month</p>
                </div>
              </div>
              <span className="text-xl font-bold text-green-600">+12%</span>
            </div>
          </div>
        </div>

        {/* Compliance & Safety */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5 border border-green-200">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-green-600 rounded-full flex-shrink-0">
              <Shield className="text-white" size={20} />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Formalization Benefits</h4>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-start gap-2">
                  <span className="text-green-600">✓</span>
                  <span>Digital-only transactions eliminate cash-on-hand risks</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600">✓</span>
                  <span>KEBS & KRA compliant - recognized by government</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600">✓</span>
                  <span>Reduced foot traffic = safer Gikomba operations</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600">✓</span>
                  <span>Access to business insurance and formal banking</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Payout Schedule */}
        <div className="mt-6 bg-white rounded-xl p-5 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-4">Recent Transactions</h3>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm font-medium text-gray-900">Vintage Denim Jacket</p>
                <p className="text-xs text-gray-500">Order #GDM-8472 • 2 days ago</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-green-600">+ Ksh 2,500</p>
                <p className="text-xs text-amber-600">In Escrow</p>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm font-medium text-gray-900">Cotton T-Shirt</p>
                <p className="text-xs text-gray-500">Order #GDM-8469 • 5 days ago</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">+ Ksh 450</p>
                <p className="text-xs text-green-600">Paid Out</p>
              </div>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm font-medium text-gray-900">Wool Winter Coat</p>
                <p className="text-xs text-gray-500">Order #GDM-8461 • 1 week ago</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">+ Ksh 4,800</p>
                <p className="text-xs text-green-600">Paid Out</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
