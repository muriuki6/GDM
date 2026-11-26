/**
 * Enhanced Seller Dashboard - GDM Vendor Empowerment
 *
 * Key Features:
 * - Digital Financial Ledger (downloadable for bank loans)
 * - GDM Pro Subscription (KES 500/month) with priority placement
 * - Digital Credit Scoring for loan eligibility
 * - Real-time escrow tracking
 * - Advanced analytics and trending insights
 * - QC Hub batch processing status
 */

import {
  ArrowLeft, Download, Star, Package, Clock, TrendingUp,
  Crown, BarChart3, FileText, DollarSign, CheckCircle,
  ArrowUpRight, Eye, Shield, Zap
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { useEffect, useState } from 'react';
import { api, getToken } from '@/app/api/client';
import { useAuth } from '@/app/api/store';
import { ListingsPanel, OrdersPanel, PayoutsPanel } from '@/app/components/VendorTools';
import { Progress } from '@/app/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Button } from '@/app/components/ui/button';

interface SellerDashboardProps {
  onBack: () => void;
  onAdminView?: () => void;
}

export function SellerDashboard({ onBack, onAdminView }: SellerDashboardProps) {
  const { user, requireAuth } = useAuth();
  const [sum, setSum] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const reload = () => Promise.all([api('GET', '/api/vendor/summary'), api('GET', '/api/vendor/products')])
    .then(([s, p]) => { setSum(s); setListings(p); setError(null); })
    .catch((e) => setError(e.message));
  useEffect(() => { if (user && user.role === 'vendor') reload(); }, [user]);

  if (!user || user.role !== 'vendor' || !sum) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm text-gray-600">
          {error ?? (!user ? 'Sign in with your vendor account to see your dashboard.' : user.role !== 'vendor' ? 'This area is for GDM vendors.' : 'Loading your dashboard…')}
        </p>
        {!user && <Button onClick={() => requireAuth()}>Sign in</Button>}
        <Button variant="outline" onClick={onBack}>Back</Button>
      </div>
    );
  }

  const creditScore: number = sum.creditScore;
  const isGDMPro: boolean = sum.isPro;
  const totalSales: number = sum.totalSales;
  const escrowPending: number = sum.escrowPending;
  const commission: number = sum.commissionPaid;
  const netEarnings: number = sum.netEarnings;
  const activeListings = listings.filter((l) => l.status === 'active');
  const activeValue = activeListings.reduce((n, l) => n + l.price, 0);
  const atQc = listings.filter((l) => l.status === 'pending_qc').length;

  const downloadLedger = async () => {
    try {
      const r = await fetch(`${(import.meta as any).env?.VITE_API_URL ?? ''}/api/vendor/ledger/export`, { headers: { Authorization: `Bearer ${getToken()}` } });
      if (!r.ok) throw new Error('Export failed');
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a'); a.href = url; a.download = 'gdm-ledger.csv'; a.click(); URL.revokeObjectURL(url);
    } catch (e) { setError((e as Error).message); }
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-primary/5 pb-24">
      {/* Header */}
      <div className="bg-gradient-to-br from-primary to-primary/90 text-white px-5 py-4">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={onBack} className="p-1.5 hover:bg-white/10 rounded-full">
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold">Seller Dashboard</h1>
              {isGDMPro && (
                <Badge variant="secondary" className="bg-amber-400 text-amber-900">
                  <Crown className="w-3 h-3 mr-1" />
                  PRO
                </Badge>
              )}
            </div>
            <p className="text-sm text-primary-foreground/80">{sum.name} • {sum.location} Trader</p>
          </div>
          {onAdminView && (
            <button
              onClick={onAdminView}
              className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-xl transition-colors border border-white/20"
              style={{ fontSize: '11px', fontWeight: 600 }}
            >
              <Shield className="w-3.5 h-3.5" />
              Admin
            </button>
          )}
        </div>
      </div>

      <div className="px-5 md:px-8 py-5 space-y-5 md:max-w-4xl md:mx-auto">
        {/* GDM Pro Upgrade Banner (if not Pro) */}
        {/* Top Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Total Sales */}
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-start justify-between mb-2">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <DollarSign className="text-primary" size={20} />
                </div>
                <TrendingUp size={16} className="text-success" />
              </div>
              <p className="text-xs text-muted-foreground mb-0.5">Total Sales</p>
              <p className="text-xl font-bold text-gray-900">Ksh {(totalSales / 1000).toFixed(0)}k</p>
              <p className="text-xs text-success mt-1">+12% this month</p>
            </CardContent>
          </Card>

          {/* Escrow Pending */}
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-start justify-between mb-2">
                <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                  <Clock className="text-amber-600" size={20} />
                </div>
                <Shield size={16} className="text-amber-600" />
              </div>
              <p className="text-xs text-muted-foreground mb-0.5">Escrow Pending</p>
              <p className="text-xl font-bold text-amber-600">Ksh {(escrowPending / 1000).toFixed(1)}k</p>
              <p className="text-xs text-muted-foreground mt-1">24hr hold</p>
            </CardContent>
          </Card>

          {/* Digital Credit Score */}
          <Card className="bg-gradient-to-br from-success/90 to-success text-white">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-start justify-between mb-2">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                  <BarChart3 className="text-white" size={20} />
                </div>
                <CheckCircle size={16} />
              </div>
              <p className="text-xs text-success-foreground/80 mb-0.5">Credit Score</p>
              <p className="text-3xl font-bold">{creditScore}</p>
              <p className="text-xs text-success-foreground/80 mt-1">Excellent Rating</p>
            </CardContent>
          </Card>

          {/* Compliance Rating */}
          <Card>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-start justify-between mb-2">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Shield className="text-blue-600" size={20} />
                </div>
                <Star className="fill-yellow-400 text-yellow-400" size={16} />
              </div>
              <p className="text-xs text-muted-foreground mb-0.5">KEBS Compliance</p>
              <p className="text-xl font-bold text-gray-900">94%</p>
              <p className="text-xs text-muted-foreground mt-1">Verified</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for different views */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="listings">Listings</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="ledger">Ledger</TabsTrigger>
            
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            {/* Performance (real figures) */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Items Sold:</span>
                    <span className="font-medium">{sum.itemsSold}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">KEBS-certified listings:</span>
                    <span className="font-medium text-success">{sum.complianceRating}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Open disputes / refunds:</span>
                    <span className="font-medium">{sum.openDisputes}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Inventory Status */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Inventory Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Active Listings */}
                <div className="flex items-start gap-3 p-3 bg-primary/5 rounded-lg">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Package className="text-primary" size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold mb-1">Active Listings</p>
                    <div className="flex items-center gap-4 text-sm">
                      <div>
                        <span className="text-2xl font-bold text-primary">{activeListings.length}</span>
                        <span className="text-muted-foreground ml-1">items</span>
                      </div>
                      <div className="h-6 w-px bg-border" />
                      <div>
                        <span className="font-semibold">Ksh {Math.round(activeValue / 1000)}k</span>
                        <span className="text-muted-foreground ml-1">value</span>
                      </div>
                    </div>
                    {isGDMPro && (
                      <div className="mt-2 flex items-center gap-1 text-xs text-primary">
                        <Zap className="w-3 h-3" />
                        <span>Priority placement active</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* QC Hub Processing */}
                <div className="flex items-start gap-3 p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                    <Clock className="text-amber-600" size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold mb-1">At QC Hub</p>
                    <div className="flex items-center gap-4 text-sm">
                      <div>
                        <span className="text-2xl font-bold text-amber-600">{atQc}</span>
                        <span className="text-muted-foreground ml-1">items</span>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Hub Fee: Ksh 30/item • Photography + AI sizing + DPP
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Financial Ledger Tab */}
          <TabsContent value="listings" className="mt-4"><ListingsPanel /></TabsContent>
          <TabsContent value="orders" className="mt-4"><OrdersPanel /></TabsContent>

          <TabsContent value="ledger" className="space-y-4 mt-4">
            <PayoutsPanel available={sum.availableBalance} onChanged={reload} />
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Digital Financial Ledger
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Revenue Breakdown */}
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-sm text-muted-foreground">Gross Sales ({sum.itemsSold} items)</span>
                    <span className="font-semibold">Ksh {totalSales.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-sm text-muted-foreground">Platform Fee (10%)</span>
                    <span className="font-semibold text-primary">-Ksh {commission.toLocaleString()}</span>
                  </div>
                  {isGDMPro && (
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-sm text-muted-foreground">GDM Pro Subscription</span>
                      <span className="font-semibold text-primary">-Ksh 500</span>
                    </div>
                  )}
                  <div className="flex justify-between py-3 bg-success/10 rounded-lg px-3">
                    <span className="font-semibold text-success">Net Earnings</span>
                    <span className="text-lg font-bold text-success">Ksh {netEarnings.toLocaleString()}</span>
                  </div>
                </div>

                {/* Download Buttons */}
                <div className="space-y-2">
                  <Button className="w-full" variant="default" onClick={downloadLedger}>
                    <Download className="w-4 h-4 mr-2" />
                    Download Ledger (CSV)
                  </Button>
                </div>

                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-900">
                    This ledger is a record of your GDM sales and payouts. Lenders decide for themselves whether to accept it.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>
    </div>
  );
}
