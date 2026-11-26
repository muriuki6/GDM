/**
 * Return Success Component - Circular Economy Engine
 *
 * Demonstrates GDM's sustainability impact:
 * - EcoPoints rewards system (500 Points = Ksh 500 discount)
 * - Waste diversion from Nairobi River
 * - SDG alignment tracking (SDG 1, 8, 11, 12, 17)
 * - Upcycling partner network (circular revenue stream)
 * - Environmental impact quantification
 */

import { useEffect, useState } from 'react';
import { api } from '@/app/api/client';
import {
  Leaf, Recycle, CheckCircle, ShoppingBag, Target, Award,
  Factory, TrendingUp, Users, Globe2, Droplets, Wind
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Progress } from '@/app/components/ui/progress';

export interface ReturnResult {
  itemName: string; grossPoints: number; processingFee: number; netPoints: number; weightKg: number; pointsBalance: number; collectionPoint: string;
}

interface ReturnSuccessProps {
  result: ReturnResult;
  onContinueShopping: () => void;
  onViewPartners: () => void;
}

export function ReturnSuccess({ result, onContinueShopping, onViewPartners }: ReturnSuccessProps) {
  const [community, setCommunity] = useState<any>(null);
  useEffect(() => { api('GET', '/api/impact').then(setCommunity).catch(() => {}); }, []);
  // What the spec says happens to returned garments (product types only: no partner is named until real agreements exist)
  const upcyclingPartners = [
    { name: 'Rugs & carpets', product: 'Recycled textile floor coverings', logo: '🪡' },
    { name: 'Insulation', product: 'Building insulation material', logo: '🏠' },
    { name: 'Eco-bricks', product: 'Building materials', logo: '🧱' },
  ];

  // SDG alignment (from spec: SDG 1, 8, 11, 12, 17)
  const sdgGoals = [
    { id: 1, name: 'No Poverty', description: 'Supporting 2M+ livelihoods', color: 'bg-red-500' },
    { id: 8, name: 'Decent Work', description: 'Creating Hub Specialist roles', color: 'bg-red-700' },
    { id: 11, name: 'Sustainable Cities', description: 'Reducing Nairobi waste', color: 'bg-amber-600' },
    { id: 12, name: 'Responsible Consumption', description: 'Circular fashion model', color: 'bg-amber-500' },
    { id: 17, name: 'Partnerships', description: 'Linking traders & upcyclers', color: 'bg-blue-900' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-success/10 via-white to-primary/5 p-5 pb-20">
      <div className="w-full max-w-md md:max-w-3xl lg:max-w-5xl mx-auto space-y-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-5 lg:items-start lg:[&>*:first-child]:col-span-2 lg:[&>*:nth-last-child(-n+2)]:col-span-2">
        {/* Success Icon */}
        <div className="flex justify-center">
          <div className="w-24 h-24 bg-success rounded-full flex items-center justify-center shadow-lg">
            <CheckCircle className="text-white" size={56} />
          </div>
        </div>

        {/* Main Message */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Thank You for Closing the Loop!
          </h1>
          <p className="text-sm text-muted-foreground">
            You've prevented textile waste from reaching the Nairobi River
          </p>
        </div>

        {/* Return Summary Card */}
        <Card className="border-2 border-success/30">
          <CardHeader className="bg-success/5">
            <CardTitle className="text-base text-center">Return Summary</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b">
                <span className="text-sm text-muted-foreground">Item Returned</span>
                <span className="font-semibold">{result.itemName}</span>
              </div>

              <div className="flex items-center justify-between pb-3 border-b">
                <span className="text-sm text-muted-foreground">EcoPoints Earned</span>
                <div className="text-right">
                  <div className="text-2xl font-bold text-success">{result.grossPoints}</div>
                  <div className="text-xs text-muted-foreground">= Ksh {result.grossPoints} discount</div>
                </div>
              </div>

              <div className="flex items-center justify-between pb-3 border-b">
                <span className="text-sm text-muted-foreground">Waste Diverted (est.)</span>
                <span className="font-bold text-success">{result.weightKg}kg</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Processing Fee</span>
                <span className="text-sm">-{result.processingFee} points</span>
              </div>
            </div>

            <div className="p-3 bg-success/10 rounded-lg border border-success/30">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-success">Net EcoPoints</span>
                <span className="text-xl font-bold text-success">{result.netPoints}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Use on your next purchase at checkout
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Environmental Impact Card */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Globe2 className="w-5 h-5 text-primary" />
              Environmental Impact
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 text-center">
              <div>
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                  <Leaf className="text-amber-600" size={20} />
                </div>
                <div className="text-lg font-bold text-amber-600">{result.weightKg}kg</div>
                <div className="text-xs text-muted-foreground">Kept out of landfill (estimated garment weight)</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SDG Alignment Card */}
        <Card className="border-blue-600/20">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="w-5 h-5 text-blue-600" />
              UN SDG Impact
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Your return contributes to 5 Sustainable Development Goals
            </p>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-2">
              {sdgGoals.map((goal) => (
                <div key={goal.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
                  <div className={`w-10 h-10 ${goal.color} rounded flex items-center justify-center text-white font-bold flex-shrink-0`}>
                    {goal.id}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-gray-900">{goal.name}</div>
                    <div className="text-xs text-muted-foreground truncate">{goal.description}</div>
                  </div>
                  <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Upcycling Partners Showcase */}
        <Card className="border-amber-400/30">
          <CardHeader className="bg-gradient-to-r from-amber-50 to-orange-50">
            <CardTitle className="text-base flex items-center gap-2">
              <Factory className="w-5 h-5 text-amber-600" />
              Where Your Item Goes
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Returned textiles are sorted and passed to upcycling partners
            </p>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-3">
              {upcyclingPartners.map((partner, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg border border-amber-200">
                  <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center text-2xl">
                    {partner.logo}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">{partner.name}</div>
                    <div className="text-xs text-muted-foreground">{partner.product}</div>
                  </div>
                </div>
              ))}
            </div>

          </CardContent>
        </Card>

        {/* Community Impact: real returns only */}
        {community && community.wasteDivertedKg > 0 && (
        <Card className="border-primary/20">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="text-primary" size={28} />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Community Impact</h3>
              <p className="text-sm text-muted-foreground">
                GDM users have returned <strong className="text-primary">{community.wasteDivertedKg} kg</strong> of garments
                through the Eco-Loop ({community.itemsReturned} items).
              </p>
            </div>
          </CardContent>
        </Card>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            onClick={onContinueShopping}
            className="w-full bg-primary text-white py-4 rounded-lg font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 shadow-lg"
          >
            <ShoppingBag size={20} />
            Continue Shopping
          </button>

          <button
            onClick={onViewPartners}
            className="w-full bg-white border-2 border-primary text-primary py-4 rounded-lg font-semibold hover:bg-primary/5 transition-colors flex items-center justify-center gap-2"
          >
            <Recycle size={20} />
            See GDM Impact
          </button>
        </div>

        <p className="text-xs text-center text-muted-foreground">
          Your EcoPoints balance: <strong className="text-success">{result.pointsBalance} points</strong> (Ksh {result.pointsBalance})
        </p>
      </div>
    </div>
  );
}
