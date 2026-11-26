/**
 * M-Pesa Escrow Payment Component
 *
 * Implements GDM's core payment mechanism:
 * - 8-10% platform commission automatically deducted
 * - Escrow hold: Funds released to seller 24hrs after buyer confirms
 * - M-Pesa Daraja API integration (free API)
 * - Transparent fee breakdown
 */

import { X, Smartphone, CheckCircle2, Shield, Clock, ArrowRightLeft, Info } from 'lucide-react';
import { Product } from '@/app/types';
import { useState, useRef, useEffect } from 'react';
import { api, ApiError } from '@/app/api/client';
import { useAuth } from '@/app/api/store';
import { useRules } from '@/app/api/rules';
import { Alert, AlertDescription } from '@/app/components/ui/alert';

interface MPesaPaymentProps {
  product: Product;
  onClose: () => void;
  onSuccess: (orderId: string) => void;
}

export function MPesaPayment({ product, onClose, onSuccess }: MPesaPaymentProps) {
  const [step, setStep] = useState<'phone' | 'push' | 'success'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const orderIdRef = useRef<string>('');
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  // The commission rate comes from the API's business rules (the server computes the authoritative split when the order is created)
  const { user, refresh } = useAuth();
  const { value: rule } = useRules();
  const commissionRate = rule('commissionRate') as number | undefined;
  const commission = commissionRate === undefined ? null : Math.round(product.price * commissionRate);
  const vendorAmount = commission === null ? null : product.price - commission;
  const [usePoints, setUsePoints] = useState(false);
  const redeem = usePoints && user ? Math.min(user.pointsBalance, product.price) : 0;
  const payable = product.price - redeem;
  const orderKey = useRef(crypto.randomUUID());

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  // Creates the order (item is reserved for a few minutes), sends the real STK push, then polls until M-Pesa confirms.
  const handleSendPush = async () => {
    if (payable > 0 && phoneNumber.length < 9) return;
    setError(null);
    setStep('push');
    try {
      if (!orderIdRef.current) {
        const order = await api('POST', '/api/orders', { productId: product.id, redeemPoints: redeem || undefined }, { 'Idempotency-Key': orderKey.current });
        orderIdRef.current = order.id;
        if (order.status !== 'pending_payment') { // fully covered by EcoPoints: no M-Pesa prompt needed
          await refresh();
          if (!alive.current) return;
          setStep('success');
          setTimeout(() => onSuccess(order.id), 1500);
          return;
        }
      }
      const orderId = orderIdRef.current;
      await api('POST', `/api/orders/${orderId}/pay`, { phone: phoneNumber }, { 'Idempotency-Key': crypto.randomUUID() });
      for (let i = 0; i < 45 && alive.current; i++) {
        await sleep(2000);
        const s = await api('GET', `/api/orders/${orderId}/payment`);
        if (s.paymentStatus === 'success') {
          if (!alive.current) return;
          await refresh();
          setStep('success');
          setTimeout(() => onSuccess(orderId), 1500);
          return;
        }
        if (s.paymentStatus === 'failed') throw new Error(s.message || 'The payment was not completed.');
      }
      if (alive.current) throw new Error('We did not get a confirmation from M-Pesa in time. If money left your account it will show on your order shortly.');
    } catch (e) {
      if (!alive.current) return;
      if (e instanceof ApiError && ['expired', 'invalid_state'].includes(e.code)) { orderIdRef.current = ''; orderKey.current = crypto.randomUUID(); } // start a fresh order next time
      setError(e instanceof Error ? e.message : 'Payment failed. Please try again.');
      setStep('phone');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end lg:items-center justify-center z-[60] ">
      <div className="bg-white w-full max-w-md md:max-w-lg lg:max-w-md lg:rounded-2xl rounded-t-2xl shadow-2xl max-h-[90vh] overflow-y-auto pb-6">
        {/* Header */}
        <div className="sticky top-0 bg-white flex items-center justify-between p-4 border-b z-10">
          <h3 className="font-semibold">M-Pesa Escrow Payment</h3>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 rounded-full"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5">
          {step === 'phone' && (
            <>
              {/* Product Summary */}
              <div className="flex gap-3 mb-4 p-3 bg-gray-50 rounded-lg">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-16 h-16 object-cover rounded"
                />
                <div className="flex-1">
                  <h4 className="font-medium text-sm text-gray-900 mb-0.5">{product.name}</h4>
                  <p className="text-xs text-gray-500 mb-1.5">{product.category}</p>
                  <div className="font-bold text-primary">
                    Ksh {product.price.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Escrow Protection Notice */}
              <Alert className="mb-4 border-primary/30 bg-primary/5">
                <Shield className="h-4 w-4 text-primary" />
                <AlertDescription className="text-sm">
                  <strong className="text-primary">Escrow Protected:</strong> Funds held securely
                  for 24 hours after delivery. Payment released to vendor only after you confirm
                  "Order Satisfactory".
                </AlertDescription>
              </Alert>

              {/* Payment Breakdown */}
              <div className="mb-4 p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border">
                <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4" />
                  Payment Breakdown
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Item Price</span>
                    <span className="font-medium">Ksh {product.price.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs border-t pt-2">
                    <span className="text-muted-foreground">Split on confirmation:</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">→ To Vendor</span>
                    <span className="font-medium text-success">{vendorAmount === null ? '…' : `Ksh ${vendorAmount.toLocaleString()}`}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">→ Platform Fee{commissionRate !== undefined ? ` (${Math.round(commissionRate * 100)}%)` : ''}</span>
                    <span className="font-medium text-primary">{commission === null ? '…' : `Ksh ${commission.toLocaleString()}`}</span>
                  </div>
                </div>
                {user && user.pointsBalance > 0 && (
                  <label className="mt-3 pt-3 border-t flex items-center justify-between gap-3 text-sm cursor-pointer">
                    <span className="text-gray-700">
                      Use EcoPoints <span className="text-xs text-muted-foreground">(balance {user.pointsBalance.toLocaleString()} = Ksh {user.pointsBalance.toLocaleString()})</span>
                    </span>
                    <input type="checkbox" className="w-4 h-4 accent-[var(--color-primary,#2D5F3F)]" checked={usePoints} disabled={!!orderIdRef.current} onChange={(e) => setUsePoints(e.target.checked)} />
                  </label>
                )}
                {redeem > 0 && (
                  <div className="flex justify-between text-sm mt-2">
                    <span className="text-gray-600">EcoPoints applied</span>
                    <span className="font-medium text-success">−Ksh {redeem.toLocaleString()}</span>
                  </div>
                )}
                <div className="mt-3 pt-3 border-t">
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-900">You Pay</span>
                    <span className="font-bold text-lg text-primary">Ksh {payable.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* How Escrow Works */}
              <div className="mb-5 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="text-xs text-blue-900 space-y-1">
                    <p className="font-semibold">How Escrow Works:</p>
                    <ol className="list-decimal list-inside space-y-0.5 text-blue-800">
                      <li>Your payment is held securely by GDM</li>
                      <li>Item ships to you from QC Hub</li>
                      <li>You have 24hrs to confirm delivery</li>
                      <li>Vendor receives payment after confirmation</li>
                    </ol>
                  </div>
                </div>
              </div>

              {/* Phone Number Input */}
              <div className="mb-5">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  M-Pesa Phone Number
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2 text-gray-500 text-sm">
                    <Smartphone size={16} />
                    <span>+254</span>
                  </div>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="712 345 678"
                    className="w-full pl-20 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1.5">
                  You'll receive an STK Push notification
                </p>
              </div>

              {error && (
                <Alert className="mb-4 border-red-300 bg-red-50">
                  <AlertDescription className="text-sm text-red-800">{error}</AlertDescription>
                </Alert>
              )}

              {/* Payment Button */}
              <button
                onClick={handleSendPush}
                disabled={payable > 0 && phoneNumber.length < 9}
                className="w-full bg-primary text-white py-3.5 rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                Send Payment Request
              </button>
            </>
          )}

          {step === 'push' && (
            <div className="py-8 text-center">
              <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-5 animate-pulse">
                <Smartphone className="text-success" size={40} />
              </div>

              <h3 className="font-semibold text-gray-900 mb-2">
                Check Your Phone
              </h3>
              <p className="text-sm text-gray-600 mb-5">
                STK Push sent to <span className="font-medium">+254 {phoneNumber}</span>
              </p>

              <div className="bg-blue-50 rounded-lg p-3 mb-4">
                <p className="text-sm text-blue-900">
                  Enter your M-Pesa PIN to complete payment
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>Awaiting M-Pesa confirmation...</span>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div className="py-8 text-center">
              <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 className="text-success" size={48} />
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Payment Processing...
              </h3>
              <p className="text-sm text-gray-600 mb-5">
                Preparing your order confirmation
              </p>

              <div className="flex items-center justify-center gap-2">
                <div className="w-2 h-2 bg-success rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-success rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-success rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}