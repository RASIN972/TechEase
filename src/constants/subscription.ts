/**
 * Must match the auto-renewable subscription product ID in App Store Connect
 * and the subscription in Google Play Console (same ID on both stores when possible).
 */
export const PRO_SUBSCRIPTION_SKUS = ['com.techease.app.pro.monthly'] as const;

/** Shown in upgrade UI; App Store shows the real localized price at purchase time. */
export const PRO_MARKETING_PRICE_MONTHLY = '$4.99/month';

export type ProSubscriptionSku = (typeof PRO_SUBSCRIPTION_SKUS)[number];
