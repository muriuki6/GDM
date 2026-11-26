/**
 * Role-Based Authentication Component
 *
 * Demonstrates GDM's unified app approach (per Tech Budget MVP spec):
 * - Single Android/iOS app for both buyers and vendors
 * - Role type determined at registration and persists throughout session
 * - Eliminates need for separate vendor web portal
 * - Vendors who also shop use one app for both roles
 * - Reduces engineering scope by 35%
 */

import { useState } from 'react';
import { User, Store, ShoppingBag, Crown, CheckCircle2, ArrowRight, Smartphone } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { useAuth } from '@/app/api/store';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';

interface RoleBasedAuthProps {
  onRoleSelect: (role: 'buyer' | 'vendor') => void;
}

const OTP_LENGTH = 6;
type AuthStep = 'welcome' | 'role' | 'phone' | 'otp' | 'complete';

export function RoleBasedAuth({ onRoleSelect }: RoleBasedAuthProps) {
  const [step, setStep] = useState<AuthStep>('welcome');
  const [selectedRole, setSelectedRole] = useState<'buyer' | 'vendor' | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const { requestOtp, verifyOtp } = useAuth();
  const [isNewUser, setIsNewUser] = useState(true);
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);

  const handleRoleSelection = (role: 'buyer' | 'vendor') => {
    setSelectedRole(role);
    setStep('phone');
  };

  const handleSendOTP = async () => {
    if (phoneNumber.length < 9) return;
    setBusy(true); setError(null);
    try {
      const r = await requestOtp(phoneNumber);
      setIsNewUser(r.isNewUser);
      setDevCode(r.devCode ?? null); // only present when the server runs the dev SMS driver
      setStep('otp');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not send code'); }
    finally { setBusy(false); }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== OTP_LENGTH) return;
    setBusy(true); setError(null);
    try {
      const user = await verifyOtp({ phone: phoneNumber, code: otp, ...(isNewUser ? { name: fullName.trim(), role: selectedRole ?? 'buyer' } : {}) });
      setStep('complete');
      setTimeout(() => onRoleSelect(user.role === 'vendor' ? 'vendor' : 'buyer'), 1200);
    } catch (e) { setError(e instanceof Error ? e.message : 'Verification failed'); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-white to-success/5 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Welcome Screen */}
        {step === 'welcome' && (
          <Card className="border-2 border-primary/20">
            <CardHeader className="text-center space-y-3 pb-4">
              <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto">
                <ShoppingBag className="text-white" size={32} />
              </div>
              <CardTitle className="text-2xl text-primary">Gikomba Digital Marketplace</CardTitle>
              <p className="text-sm text-muted-foreground">
                Kenya's first managed marketplace for verified second-hand clothing
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                <p className="text-sm text-center text-gray-700">
                  <strong className="text-primary">One App, Two Roles:</strong> Buy quality mitumba
                  with confidence or sell your inventory with digital tools
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  <span>QR-coded Digital Product Passports</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  <span>M-Pesa Escrow Protection</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  <span>Service Life & EcoPoints Rewards</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-success" />
                  <span>KEBS Compliance Verified</span>
                </div>
              </div>

              <Button
                className="w-full"
                size="lg"
                onClick={() => setStep('role')}
              >
                Get Started
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                By continuing, you agree to GDM Terms & Privacy Policy
              </p>
            </CardContent>
          </Card>
        )}

        {/* Role Selection Screen */}
        {step === 'role' && (
          <Card className="border-2 border-primary/20">
            <CardHeader>
              <CardTitle className="text-center">Choose Your Role</CardTitle>
              <p className="text-sm text-center text-muted-foreground">
                You can switch roles anytime from settings
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs defaultValue="buyer" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="buyer">Buyer</TabsTrigger>
                  <TabsTrigger value="vendor">Vendor</TabsTrigger>
                </TabsList>

                <TabsContent value="buyer" className="space-y-4 mt-4">
                  <div
                    className="p-4 border-2 border-primary/30 rounded-lg hover:border-primary hover:bg-primary/5 cursor-pointer transition-all"
                    onClick={() => handleRoleSelection('buyer')}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                        <User className="text-primary" size={24} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1 flex items-center gap-2">
                          I'm a Buyer
                          <Badge variant="secondary" className="text-xs">Popular</Badge>
                        </h3>
                        <p className="text-sm text-muted-foreground mb-3">
                          Shop verified second-hand clothing with quality guarantees
                        </p>
                        <div className="space-y-1 text-xs text-gray-600">
                          <div className="flex items-center gap-1.5">
                            <div className="w-1 h-1 bg-primary rounded-full" />
                            <span>Fit estimates from your measurements</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="w-1 h-1 bg-primary rounded-full" />
                            <span>M-Pesa escrow protection</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="w-1 h-1 bg-primary rounded-full" />
                            <span>Earn EcoPoints on returns</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="vendor" className="space-y-4 mt-4">
                  <div
                    className="p-4 border-2 border-amber-400/50 rounded-lg hover:border-amber-400 hover:bg-amber-50 cursor-pointer transition-all"
                    onClick={() => handleRoleSelection('vendor')}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Store className="text-amber-600" size={24} />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1 flex items-center gap-2">
                          I'm a Vendor
                          <Badge variant="outline" className="text-xs border-amber-400 text-amber-700">
                            <Crown className="w-3 h-3 mr-1" />
                            Pro Available
                          </Badge>
                        </h3>
                        <p className="text-sm text-muted-foreground mb-3">
                          Sell inventory with digital tools & reach high-end customers
                        </p>
                        <div className="space-y-1 text-xs text-gray-600">
                          <div className="flex items-center gap-1.5">
                            <div className="w-1 h-1 bg-amber-600 rounded-full" />
                            <span>Digital financial ledger for loans</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="w-1 h-1 bg-amber-600 rounded-full" />
                            <span>QC Hub batch processing</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="w-1 h-1 bg-amber-600 rounded-full" />
                            <span>Credit score for bank loans</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              <Button
                variant="ghost"
                className="w-full"
                onClick={() => setStep('welcome')}
              >
                Back
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Phone Number Input */}
        {step === 'phone' && (
          <Card className="border-2 border-primary/20">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                {selectedRole === 'buyer' ? (
                  <User className="text-primary" size={24} />
                ) : (
                  <Store className="text-amber-600" size={24} />
                )}
              </div>
              <CardTitle className="text-center">
                Sign Up as {selectedRole === 'buyer' ? 'Buyer' : 'Vendor'}
              </CardTitle>
              <p className="text-sm text-center text-muted-foreground">
                We'll send you an OTP to verify your number
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">M-Pesa Phone Number</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2 text-muted-foreground text-sm">
                    <Smartphone size={16} />
                    <span>+254</span>
                  </div>
                  <Input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="712 345 678"
                    className="pl-20"
                  />
                </div>
              </div>

              {error && <p className="text-sm text-center text-red-600">{error}</p>}
              <Button
                className="w-full"
                onClick={handleSendOTP}
                disabled={phoneNumber.length < 9 || busy}
              >
                Send OTP
              </Button>

              <Button
                variant="ghost"
                className="w-full"
                onClick={() => setStep('role')}
              >
                Change Role
              </Button>
            </CardContent>
          </Card>
        )}

        {/* OTP Verification */}
        {step === 'otp' && (
          <Card className="border-2 border-primary/20">
            <CardHeader>
              <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center mx-auto mb-3">
                <Smartphone className="text-success" size={24} />
              </div>
              <CardTitle className="text-center">Enter OTP Code</CardTitle>
              <p className="text-sm text-center text-muted-foreground">
                Sent to +254 {phoneNumber}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {isNewUser && (
                <Input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value.slice(0, 80))}
                  placeholder="Your full name"
                  autoComplete="name"
                />
              )}
              {devCode && <p className="text-xs text-center text-amber-700 bg-amber-50 rounded p-2">Dev mode code: {devCode}</p>}
              {error && <p className="text-sm text-center text-red-600">{error}</p>}
              <div className="space-y-2">
                <Input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, OTP_LENGTH))}
                  placeholder={`Enter ${OTP_LENGTH}-digit code`}
                  className="text-center text-2xl tracking-widest"
                  maxLength={OTP_LENGTH}
                />
              </div>

              <Button
                className="w-full"
                onClick={handleVerifyOTP}
                disabled={otp.length !== OTP_LENGTH || busy || (isNewUser && fullName.trim().length < 2)}
              >
                Verify & Continue
              </Button>

              <Button
                variant="ghost"
                className="w-full"
                onClick={handleSendOTP}
              >
                Resend OTP
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Success */}
        {step === 'complete' && (
          <Card className="border-2 border-success/30">
            <CardContent className="pt-12 pb-12 text-center">
              <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="text-success" size={48} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to GDM!</h2>
              <p className="text-sm text-muted-foreground mb-4">
                Your {selectedRole} account is ready
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full">
                <div className="w-2 h-2 bg-success rounded-full animate-pulse" />
                <span className="text-sm font-medium text-primary">Loading dashboard...</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tech Stack Note */}
        <div className="mt-4 text-center">
          <p className="text-xs text-muted-foreground">
            Payments secured by M-Pesa escrow
          </p>
        </div>
      </div>
    </div>
  );
}
