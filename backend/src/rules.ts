import { config, isApproved, SPEC_CONFIRMED } from './config.ts';

/** Public, machine-readable view of the business rules, so no screen hardcodes a number. `approved=false` means "assumption, not confirmed". */
export function describeRules() {
  const r = (key: string, value: unknown, note: string, spec = '') => ({ key, value, approved: isApproved(key), source: SPEC_CONFIRMED.includes(key) ? 'spec' : 'assumption', note, spec });
  return [
    r('commissionRate', config.commissionRate, 'GDM commission on each sale.', 'Spec: "flat 8% to 10%": a single rate is not confirmed.'),
    r('escrowReleaseHours', config.escrowReleaseHours, 'Hours between the buyer confirming "Order Satisfactory" and funds becoming available to the vendor.', 'Spec: 24 hours after the buyer confirms.'),
    r('orderHoldMinutes', config.orderHoldMinutes, 'How long an item is reserved while the buyer pays.', 'Not in spec.'),
    r('returnPointsRate', config.returnPointsRate, 'Share of the item price credited as Eco-Points on return. 1 point = KES 1 (spec).', 'Spec defines redemption (500 points = Ksh 500) but not how many points a return earns.'),
    r('returnProcessingFeeRate', config.returnProcessingFeeRate, 'Share of the points value deducted as the Eco-Loop processing fee.', 'Spec: "a small Processing Fee (deducted from the points value)": rate not given.'),
    r('returnWindowRatio', config.returnWindowRatio, 'A garment becomes returnable once this fraction (or less) of its service life remains. 1 = any time after delivery.', 'Spec: points are earned when returned "before/at expiry". Early-return abuse policy not defined.'),
    r('autoConfirmHours', config.autoConfirmHours, 'Hours after delivery before a silent buyer is auto-confirmed (0 = never).', 'Not in spec. Without it, escrow stays held until the buyer acts or ops resolves.'),
    r('disputeWindow', 'from delivery until escrow release', 'When a buyer may open a dispute.', 'Tech budget lists "dispute window" as still to be agreed.'),
    r('serviceLifeStart', 'delivery date', 'Service-life countdown starts when the order is delivered.', 'Spec does not say when the countdown starts. Months are set at QC.'),
    r('refundPolicy', 'full amount paid, to the paying M-Pesa number; Eco-Points restored', 'What a buyer gets back when ops upholds a dispute.', 'Not in spec.'),
    r('payoutMinKes', config.payoutMinKes, 'Minimum vendor withdrawal.', 'Not in spec.'),
    r('payoutRequiresApproval', config.payoutRequiresApproval, 'Whether a second admin must approve vendor withdrawals before B2C is sent.', 'Not in spec; recommended control for money-out.'),
    r('impactFactors', config.impact, 'Litres of water / kg CO2 per kg of garment. Unset = impact figures are not shown anywhere.', 'No source figures in spec.'),
    r('garmentWeights', 'category estimates', 'Estimated garment weights behind the waste-diverted metric (not measured).', 'Not in spec.'),
  ];
}

/** Eco-Points credited when a garment bought at `price` is returned. 1 point = KES 1 (spec). Rate and fee are configurable assumptions. */
export function pointsFor(price: number) {
  const gross = Math.floor(price * config.returnPointsRate);
  const fee = Math.floor(gross * config.returnProcessingFeeRate);
  return { gross, fee, net: gross - fee };
}

// Estimated garment weights (kg) behind the waste-diverted metric. Estimates, not measurements (rule: garmentWeights).
const WEIGHTS: [RegExp, number][] = [[/coat/i, 1.2], [/jacket/i, 0.9], [/jean|denim/i, 0.7], [/hood|sweat|jumper|sweater/i, 0.6], [/bag/i, 0.7], [/shoe|sneaker/i, 0.8], [/dress/i, 0.4], [/skirt/i, 0.3], [/t-?shirt|tee/i, 0.2], [/shirt/i, 0.25]];
export const estimateWeightKg = (text: string) => WEIGHTS.find(([re]) => re.test(text))?.[1] ?? 0.4;

/** Per-garment impact; null unless the business has configured the factors. Never invented. */
export function impactFor(text: string) {
  const kg = estimateWeightKg(text), f = config.impact;
  return { estimatedWeightKg: kg, waterLitres: f.waterLitresPerKg === null ? null : Math.round(kg * f.waterLitresPerKg), co2Kg: f.co2KgPerKg === null ? null : Math.round(kg * f.co2KgPerKg * 10) / 10 };
}
