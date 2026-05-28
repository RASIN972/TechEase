/**
 * Must match the auto-renewable subscription product ID in App Store Connect
 * and the subscription in Google Play Console (same ID on both stores when possible).
 *
 * Use this exact string — e.g. `pro.monthly`, not `pro.-monthly` (a typo breaks StoreKit).
 */
export const PRO_SUBSCRIPTION_SKUS = ['com.techease.app.pro.monthly2'] as const;

/** Shown in upgrade UI; App Store shows the real localized price at purchase time. */
export const PRO_MARKETING_PRICE_MONTHLY = '$9.99/month';

/** Must match the auto-renewable subscription title / product name in App Store Connect (Guideline 3.1.2). */
export const PRO_SUBSCRIPTION_TITLE = 'TechEase Pro';

/** Subscription period wording for in-app disclosures (Guideline 3.1.2 — length of subscription). */
export const PRO_SUBSCRIPTION_LENGTH_LABEL = '1 month per billing period (auto-renewing)';

/** What the subscriber receives during each paid period (Guideline 3.1.2). */
export const PRO_SUBSCRIPTION_INCLUDES_EACH_PERIOD =
  'Up to 20 AI-powered iPhone help questions per day, on-device question history for up to 90 days, and daily iPhone tips.';

/** Short cancellation hint for upgrade UI (Guideline 3.1.2). */
export const PRO_SUBSCRIPTION_CANCEL_HINT =
  'Cancel anytime in iPhone Settings.';

export type ProSubscriptionSku = (typeof PRO_SUBSCRIPTION_SKUS)[number];

/**
 * StoreKit `displayPrice` for subscriptions is often amount-only (e.g. "$9.99").
 * Guideline 3.1.2 expects the billing period on subscribe CTAs — append `/month`
 * when the store string does not already indicate a monthly period.
 */
export function formatDisplayPriceWithMonthlyPeriod(displayPrice: string): string {
  const trimmed = displayPrice.trim();
  if (trimmed.length === 0) return PRO_MARKETING_PRICE_MONTHLY;

  const lower = trimmed.toLowerCase();
  const compact = lower.replace(/\s+/g, '');

  if (compact.includes('/month')) return trimmed;
  if (/\/mo\b/i.test(trimmed)) return trimmed;
  if (compact.includes('permonth')) return trimmed;
  if (/\b(month|monthly)\b/u.test(trimmed)) return trimmed;
  if (/\b(mois|mes|monat)\b/u.test(lower)) return trimmed;
  if (/月/u.test(trimmed)) return trimmed;

  return `${trimmed}/month`;
}

/** Primary subscribe button copy (Settings + upgrade modal). Uses store price when known. */
export function subscribePrimaryButtonLabel(
  storeDisplayPrice: string | null | undefined,
): string {
  const trimmed = storeDisplayPrice?.trim();
  const pricePart =
    trimmed && trimmed.length > 0
      ? formatDisplayPriceWithMonthlyPeriod(trimmed)
      : PRO_MARKETING_PRICE_MONTHLY;
  return `Subscribe — ${pricePart}`;
}
