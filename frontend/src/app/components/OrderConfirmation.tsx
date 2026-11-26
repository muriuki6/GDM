/**
 * Order Confirmation Component
 *
 * Shows buyer the complete purchase confirmation with:
 * - Order details and amount paid
 * - Environmental impact made
 * - SDG contribution
 * - EcoPoints earned
 * - Service life information
 * - Next steps for escrow
 */

import {
  CheckCircle, Package, Shield, Clock, Leaf, Target,
  Droplets, Wind, TrendingUp, Calendar, Home
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { useEffect, useState } from 'react';
import { api } from '@/app/api/client';
import { useRules } from '@/app/api/rules';
import { Alert, AlertDescription } from '@/app/components/ui/alert';

interface OrderConfirmationProps {
  orderId: string;
  onContinueShopping: () => void;
  onTrackOrder: () => void;
}

export function OrderConfirmation({
  orderId,
  onContinueShopping,
  onTrackOrder
}: OrderConfirmationProps) {
  const [order, setOrder] = useState<any>(null);
  const [community, setCommunity] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const { provisional } = useRules();
  useEffect(() => {
    api('GET', `/api/orders/${orderId}`).then(setOrder).catch((e) => setError(e.message));
    api('GET', '/api/impact').then(setCommunity).catch(() => {});
  }, [orderId]);

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-sm text-gray-600">{error ?? 'Loading your order…'}</p>
        {error && <Button onClick={onContinueShopping}>Back to shop</Button>}
      </div>
    );
  }
  const product = order.product;
  const amountPaid: number = order.amountDue;
  const commission: number = order.commission;
  const vendorAmount: number = order.vendorAmount;
  const commissionPct = Math.round((commission / order.price) * 100);
  const impact = order.impact as { waterLitres: number | null; co2Kg: number | null };
  const pts: number = order.returnPointsEstimate;
  const showImpact = impact.waterLitres !== null || impact.co2Kg !== null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-success/5 via-white to-primary/5 p-5 pb-20">
      <div className="w-full max-w-md md:max-w-3xl lg:max-w-5xl mx-auto space-y-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-5 lg:items-start lg:[&>*:first-child]:col-span-2 lg:[&>*:nth-last-child(-n+2)]:col-span-2">
        {/* Success Header */}
        <div className="text-center pt-6">
          <div className="w-24 h-24 bg-success rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
            <CheckCircle className="text-white" size={56} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Order Confirmed!
          </h1>
          <p className="text-sm text-muted-foreground">
            Thank you for shopping with GDM
          </p>
        </div>

        {/* Order Details Card */}
        <Card className="border-2 border-success/30">
          <CardHeader className="bg-success/5">
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="w-5 h-5 text-success" />
              Order Details
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            {/* Product Info */}
            <div className="flex gap-3 p-3 bg-gray-50 rounded-lg">
              <img
                src={product.image}
                alt={product.name}
                className="w-20 h-20 object-cover rounded-lg"
              />
              <div className="flex-1">
                <p className="font-semibold text-gray-900 mb-1">{product.name}</p>
                <p className="text-xs text-muted-foreground mb-2">{product.category}</p>
                <Badge variant="default" className="bg-success">
                  Grade {product.grade}
                </Badge>
              </div>
            </div>

            {/* Payment Breakdown */}
            <div className="space-y-2 pt-3 border-t">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Order ID</span>
                <span className="font-mono font-semibold text-primary">{orderId}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Amount Paid</span>
                <span className="font-bold">Ksh {amountPaid.toLocaleString()}</span>
              </div>
              {order.pointsRedeemed > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">EcoPoints Applied</span>
                  <span className="font-medium text-success">{order.pointsRedeemed.toLocaleString()} pts (Ksh {order.pointsRedeemed.toLocaleString()})</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">To Vendor ({100 - commissionPct}%)</span>
                <span className="text-success font-medium">Ksh {vendorAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Platform Fee ({commissionPct}%)</span>
                <span className="text-primary font-medium">Ksh {commission.toLocaleString()}</span>
              </div>
            </div>

            {/* Escrow Notice */}
            <Alert className="border-amber-300 bg-amber-50">
              <Shield className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-sm text-amber-900">
                <strong>Escrow Protected:</strong> Your payment is held securely. Vendor receives
                funds {order.escrowReleaseHours} hours after you confirm delivery.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        {/* Environmental Impact Card */}
        <Card className="border-primary/30">
          <CardHeader className="bg-gradient-to-r from-primary/5 to-success/5">
            <CardTitle className="text-base flex items-center gap-2">
              <Leaf className="w-5 h-5 text-primary" />
              Your Environmental Impact
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              By choosing second-hand, you've made a real difference!
            </p>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className={`grid gap-3 text-center ${showImpact ? 'grid-cols-3' : 'grid-cols-1'}`}>
              {impact.waterLitres !== null && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Droplets className="text-blue-600" size={20} />
                </div>
                <div className="text-lg font-bold text-blue-600">{impact.waterLitres}L</div>
                <div className="text-xs text-muted-foreground">Water saved (est.)</div>
              </div>
              )}
              {impact.co2Kg !== null && (
              <div className="p-3 bg-success/10 rounded-lg">
                <div className="w-10 h-10 bg-success/20 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Wind className="text-success" size={20} />
                </div>
                <div className="text-lg font-bold text-success">{impact.co2Kg}kg</div>
                <div className="text-xs text-muted-foreground">CO₂ avoided (est.)</div>
              </div>
              )}
              <div className="p-3 bg-amber-50 rounded-lg">
                <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-2">
                  <TrendingUp className="text-amber-600" size={20} />
                </div>
                <div className="text-lg font-bold text-amber-600">{pts}</div>
                <div className="text-xs text-muted-foreground">EcoPoints on return{provisional('returnPointsRate') ? ' (provisional)' : ''}</div>
              </div>
            </div>

            <div className="p-3 bg-gradient-to-r from-primary/10 to-success/10 rounded-lg">
              <div className="flex items-start gap-2">
                <Target className="w-4 h-4 text-primary mt-0.5" />
                <div className="flex-1 text-sm">
                  <p className="font-semibold text-primary mb-1">UN SDG Impact</p>
                  <p className="text-muted-foreground text-xs">
                    Your purchase supports <strong>5 UN Sustainable Development Goals:</strong> No
                    Poverty (1), Decent Work (8), Sustainable Cities (11), Responsible Consumption
                    (12), and Partnerships (17).
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Service Life Card */}
        <Card className="border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <Calendar className="text-primary" size={24} />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900 mb-1">
                  Service Life: {order.serviceLifeMonths} months
                </h3>
                <p className="text-sm text-muted-foreground mb-3">
                  The countdown starts when your item is delivered. Return it to a GDM collection point to earn up to{' '}
                  <strong className="text-success">{pts} EcoPoints</strong> (= Ksh {pts}){provisional('returnPointsRate') ? ', a provisional rate' : ''}.
                </p>
                <div className="p-2 bg-primary/5 rounded text-xs text-primary">
                  💡 Tip: When you return this item, it goes to upcycling partners who transform it
                  into new products!
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Next Steps */}
        <Card className="border-blue-200">
          <CardHeader className="bg-blue-50">
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              What Happens Next?
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ol className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                  1
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">QC Hub Processing</p>
                  <p className="text-xs text-muted-foreground">
                    Your seller hands the item to the GDM Quality Control Hub, which delivers it to you
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                  2
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">Delivery & Confirmation</p>
                  <p className="text-xs text-muted-foreground">
                    Confirm "Order Satisfactory" once it arrives. Vendor payment is released {order.escrowReleaseHours} hours after you confirm
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                  3
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">Vendor Payment Released</p>
                  <p className="text-xs text-muted-foreground">
                    Funds released to vendor after your confirmation
                  </p>
                </div>
              </li>
            </ol>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button className="w-full" size="lg" onClick={onTrackOrder}>
            <Package className="w-5 h-5 mr-2" />
            Track My Order
          </Button>
          <Button
            variant="outline"
            className="w-full"
            size="lg"
            onClick={onContinueShopping}
          >
            <Home className="w-5 h-5 mr-2" />
            Continue Shopping
          </Button>
        </div>

        {/* Community total: real returns only */}
        {community && community.wasteDivertedKg > 0 && (
          <div className="p-4 bg-gradient-to-r from-primary/5 to-success/5 rounded-lg text-center">
            <p className="text-sm text-muted-foreground mb-2">
              🎉 You're part of the circular economy movement!
            </p>
            <p className="text-xs text-muted-foreground">
              GDM users have returned <strong>{community.wasteDivertedKg} kg</strong> of garments through the Eco-Loop so far.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
