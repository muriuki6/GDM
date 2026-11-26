# Business rules: confirmed vs. assumed

The API exposes every rule at `GET /api/rules` (public) and `GET /api/admin/rules`, with `approved` and `source` flags. Screens read these values; none are hardcoded in the UI.
In **production** the API refuses to start while any rule is unapproved, unless `ACK_UNAPPROVED_RULES=true` is set deliberately. To approve a rule, list its key in `APPROVED_RULES` once the business has confirmed it.

| Rule (key) | Value now | Status | Source |
|---|---|---|---|
| Escrow release (`escrowReleaseHours`) | 24 h after buyer confirms "Order Satisfactory" | **Confirmed** | Spec: Escrow Layer |
| Eco-Points value | 1 point = KES 1 (500 pts = KES 500) | **Confirmed** | Spec |
| Commission (`commissionRate`) | 10 % | Assumption | Spec says "flat 8% to 10%"; one rate not chosen |
| Points earned on return (`returnPointsRate`) | 50 % of item price | Assumption | Spec defines redemption, not earning |
| Processing fee (`returnProcessingFeeRate`) | 10 % of points value | Assumption | Spec: "small fee deducted from points", rate not given |
| Return eligibility (`returnWindowRatio`) | 1 = any time after delivery | Spec-literal, early-return abuse policy undefined | Spec: "before/at expiry" |
| Service-life start (`serviceLifeStart`) | delivery date; months set at QC | Assumption | Spec silent on start |
| Dispute window (`disputeWindow`) | delivery until escrow release | Assumption | Tech budget: "dispute window to be agreed" |
| Auto-confirm (`autoConfirmHours`) | off | Assumption | Not in spec |
| Refund policy (`refundPolicy`) | full amount paid, B2C to the paying number; points restored | Assumption | Not in spec |
| Vendor payout (`payoutMinKes`, `payoutRequiresApproval`) | min KES 100, admin approval required, own number only | Assumption | Not in spec; approval is a recommended money-out control |
| Order hold (`orderHoldMinutes`) | 15 min | Assumption | Not in spec |
| Impact factors (`impactFactors`) | unset: water/CO2 figures **hidden** | No data | Set `IMPACT_WATER_L_PER_KG`, `IMPACT_CO2_KG_PER_KG` when sourced |
| Garment weights (`garmentWeights`) | category estimates | Assumption | Used for the "waste diverted" metric |

Not implemented because the spec gives no rules: QC Hub fees (KES 20-50/item), GDM Pro billing, points expiry, ratings/reviews, courier integration.
