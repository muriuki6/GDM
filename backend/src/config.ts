import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const e = process.env;
// One-server mode: if the web app has been built, the API serves it too (same origin, same port).
const defaultStatic = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'dist');
const isProd = e.NODE_ENV === 'production';
const num = (v: string | undefined, d: number) => (v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : d);

export const config = {
  isProd,
  env: e.NODE_ENV ?? 'development',
  port: num(e.PORT, 8787),
  dbPath: e.DATABASE_PATH ?? './data/gdm.sqlite',
  jwtSecret: e.JWT_SECRET || (isProd ? '' : 'dev-only-secret-do-not-use-in-production-0123456789'),
  corsOrigins: (e.CORS_ORIGINS ?? 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean),
  staticDir: e.STATIC_DIR !== undefined ? e.STATIC_DIR : existsSync(join(defaultStatic, 'index.html')) ? defaultStatic : '',
  publicBaseUrl: e.PUBLIC_BASE_URL ?? 'http://localhost:8787',
  commissionRate: num(e.COMMISSION_RATE, 0.1),
  escrowReleaseHours: num(e.ESCROW_RELEASE_HOURS, 24),
  orderHoldMinutes: num(e.ORDER_HOLD_MINUTES, 15),
  returnPointsRate: num(e.RETURN_POINTS_RATE, 0.5),
  returnProcessingFeeRate: num(e.RETURN_PROCESSING_FEE_RATE, 0.1),
  // Spec: points are earned when returned "before/at expiry". 1 = returnable any time after delivery (spec-literal); lower values (e.g. 0.25) restrict returns to the last share of the service life.
  returnWindowRatio: num(e.RETURN_WINDOW_RATIO, 1),
  autoConfirmHours: num(e.AUTO_CONFIRM_HOURS, 0), // 0 = off: buyer must confirm or dispute
  payoutMinKes: num(e.PAYOUT_MIN_KES, 100),
  payoutRequiresApproval: (e.PAYOUT_REQUIRES_APPROVAL ?? 'true') !== 'false',
  impact: { waterLitresPerKg: e.IMPACT_WATER_L_PER_KG ? Number(e.IMPACT_WATER_L_PER_KG) : null, co2KgPerKg: e.IMPACT_CO2_KG_PER_KG ? Number(e.IMPACT_CO2_KG_PER_KG) : null },
  approvedRules: (e.APPROVED_RULES ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  ackUnapprovedRules: e.ACK_UNAPPROVED_RULES === 'true',
  otpLength: num(e.OTP_LENGTH, 6),
  otpTtlMinutes: 5,
  sms: { driver: e.SMS_DRIVER ?? 'console', username: e.AT_USERNAME ?? '', apiKey: e.AT_API_KEY ?? '', senderId: e.AT_SENDER_ID ?? '' },
  mpesa: {
    driver: e.MPESA_DRIVER ?? 'simulator',
    env: e.MPESA_ENV ?? 'sandbox',
    consumerKey: e.MPESA_CONSUMER_KEY ?? '',
    consumerSecret: e.MPESA_CONSUMER_SECRET ?? '',
    shortcode: e.MPESA_SHORTCODE ?? '',
    passkey: e.MPESA_PASSKEY ?? '',
    callbackSecret: e.MPESA_CALLBACK_SECRET ?? '',
    simulatorDelayMs: num(e.MPESA_SIM_DELAY_MS, 1500),
    callbackIpAllowlist: (e.MPESA_CALLBACK_IPS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    b2cShortcode: e.MPESA_B2C_SHORTCODE ?? e.MPESA_SHORTCODE ?? '',
    b2cInitiator: e.MPESA_B2C_INITIATOR ?? '',
    b2cPassword: e.MPESA_B2C_PASSWORD ?? '',
    certPath: e.MPESA_CERT_PATH ?? '',
    b2cPath: e.MPESA_B2C_PATH ?? '/mpesa/b2c/v3/paymentrequest',
  },
};

export function validateConfig(): void {
  if (!config.isProd) return;
  const problems: string[] = [];
  if (config.jwtSecret.length < 32) problems.push('JWT_SECRET must be set to >= 32 characters');
  if (config.sms.driver === 'console') problems.push('SMS_DRIVER=console is not allowed in production');
  if (config.mpesa.driver === 'simulator') problems.push('MPESA_DRIVER=simulator is not allowed in production');
  if (config.mpesa.driver === 'daraja' && config.mpesa.callbackSecret.length < 24) problems.push('MPESA_CALLBACK_SECRET must be >= 24 chars');
  if (config.mpesa.driver === 'daraja' && (!config.mpesa.b2cInitiator || !config.mpesa.b2cPassword || !config.mpesa.certPath)) problems.push('B2C needs MPESA_B2C_INITIATOR, MPESA_B2C_PASSWORD and MPESA_CERT_PATH');
  const unapproved = unapprovedRules();
  if (unapproved.length && !config.ackUnapprovedRules) problems.push(`Unapproved business rules in use (${unapproved.join(', ')}). Approve them via APPROVED_RULES=... once confirmed, or set ACK_UNAPPROVED_RULES=true to launch knowingly.`);
  if (config.corsOrigins.includes('*')) problems.push('CORS_ORIGINS must not be *');
  if (problems.length) throw new Error('Invalid production config:\n - ' + problems.join('\n - '));
}

/** Business rules registry: every value that is an assumption rather than a confirmed requirement. */
export const RULE_KEYS = ['commissionRate', 'escrowReleaseHours', 'orderHoldMinutes', 'returnPointsRate', 'returnProcessingFeeRate', 'returnWindowRatio', 'autoConfirmHours', 'disputeWindow', 'serviceLifeStart', 'refundPolicy', 'payoutMinKes', 'payoutRequiresApproval', 'impactFactors', 'garmentWeights'] as const;
/** Rules the founders' specification states outright. Everything else needs explicit approval via APPROVED_RULES. */
export const SPEC_CONFIRMED = ['escrowReleaseHours'];
export const isApproved = (k: string) => SPEC_CONFIRMED.includes(k) || config.approvedRules.includes(k);
export const unapprovedRules = () => RULE_KEYS.filter((k) => !isApproved(k));
