import { Platform } from 'react-native';
import Constants from 'expo-constants';
import type { Product, ProductSubscription, Purchase } from 'expo-iap';
import { ErrorCode } from 'expo-iap';
import { PRO_SUBSCRIPTION_SKUS } from '@/constants/subscription';
import { useQuotaStore } from '@/stores/quota-store';
import { capture, captureException, registerSuperProperties } from '@/services/analytics-service';

const SKU_LIST = [...PRO_SUBSCRIPTION_SKUS];

/** Matches expo-iap ErrorCode.UserCancelled without loading the native module. */
const USER_CANCELLED_CODE = 'user-cancelled';

function isProSku(productId: string): boolean {
  return PRO_SUBSCRIPTION_SKUS.includes(productId as (typeof PRO_SUBSCRIPTION_SKUS)[number]);
}

function isUserCancelledError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: string }).code === USER_CANCELLED_CODE
  );
}

function isExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}

let listenerRefCount = 0;
let purchaseSub: { remove: () => void } | null = null;
let errorSub: { remove: () => void } | null = null;

type SyncProOptions = {
  /**
   * When false, a negative StoreKit read does not clear `isPro`.
   * Use after `requestPurchase` while entitlement may lag behind the purchase sheet.
   */
  allowClear?: boolean;
};

/**
 * Syncs Zustand `isPro` from the store (source of truth when IAP is available).
 */
export async function syncProEntitlementFromStore(
  options?: SyncProOptions,
): Promise<void> {
  if (isExpoGo()) return;
  const allowClear = options?.allowClear !== false;
  try {
    const { hasActiveSubscriptions } = await import('expo-iap');
    const active = await hasActiveSubscriptions(SKU_LIST);
    if (active) {
      useQuotaStore.getState().setPro(true);
    } else if (allowClear) {
      useQuotaStore.getState().setPro(false);
    }
  } catch {
    // Store unavailable (simulator, Expo Go, etc.) — keep persisted state.
  }
}

async function handlePurchaseUpdated(purchase: Purchase): Promise<void> {
  if (!isProSku(purchase.productId)) return;
  const { finishTransaction } = await import('expo-iap');
  try {
    await finishTransaction({ purchase, isConsumable: false });
    useQuotaStore.getState().setPro(true);
    registerSuperProperties({ is_pro: true });
    capture('subscription_purchase_completed', { product_id: purchase.productId });
  } catch (e) {
    captureException(e, { context: 'finishTransaction' });
    await syncProEntitlementFromStore();
  }
}

const POST_PURCHASE_SYNC_ATTEMPTS = 6;
const POST_PURCHASE_SYNC_MS = 400;

/**
 * StoreKit can briefly report no active subscription right after a successful
 * purchase; `purchaseUpdatedListener` + this retry avoid clearing `isPro` in that window.
 */
async function syncProAfterPurchase(): Promise<void> {
  for (let i = 0; i < POST_PURCHASE_SYNC_ATTEMPTS; i++) {
    await syncProEntitlementFromStore({ allowClear: false });
    if (useQuotaStore.getState().isPro) return;
    await new Promise((r) => setTimeout(r, POST_PURCHASE_SYNC_MS));
  }
}

/**
 * Register at app root after `initializeIap`. Ref-counted for React Strict Mode.
 */
export function attachIapListeners(): () => void {
  if (isExpoGo()) {
    return () => {};
  }

  listenerRefCount += 1;
  if (listenerRefCount === 1) {
    void import('expo-iap')
      .then((IAP) => {
        if (listenerRefCount <= 0) return;
        purchaseSub = IAP.purchaseUpdatedListener((purchase) => {
          void handlePurchaseUpdated(purchase);
        });
        errorSub = IAP.purchaseErrorListener((error) => {
          if (isUserCancelledError(error)) {
            capture('subscription_purchase_failed', { user_cancelled: true, error_code: USER_CANCELLED_CODE });
            return;
          }
          const code = purchaseErrorCode(error) ?? 'unknown';
          capture('subscription_purchase_failed', { user_cancelled: false, error_code: code });
          captureException(error, { context: 'purchaseErrorListener' });
          console.warn('[IAP] purchase error', error);
        });
      })
      .catch((e) => {
        console.warn('[IAP] listeners failed', e);
      });
  }

  return () => {
    listenerRefCount -= 1;
    if (listenerRefCount <= 0) {
      listenerRefCount = 0;
      purchaseSub?.remove();
      errorSub?.remove();
      purchaseSub = null;
      errorSub = null;
    }
  };
}

export async function initializeIap(): Promise<void> {
  if (isExpoGo()) {
    return;
  }
  try {
    const { initConnection } = await import('expo-iap');
    await initConnection();
    await syncProEntitlementFromStore();
  } catch (e) {
    console.warn('[IAP] init failed', e);
  }
}

export async function fetchProSubscriptionProducts(): Promise<
  (Product | ProductSubscription)[]
> {
  if (isExpoGo()) {
    return [];
  }
  const { fetchProducts } = await import('expo-iap');
  const result = await fetchProducts({ skus: SKU_LIST, type: 'subs' });
  return result ?? [];
}

function ensureNotExpoGoForPurchases(): void {
  if (isExpoGo()) {
    throw new Error(
      'In-app purchases are not available in Expo Go. Create a development build to test subscriptions.',
    );
  }
}

export async function purchaseProSubscription(): Promise<void> {
  ensureNotExpoGoForPurchases();
  const primarySku = PRO_SUBSCRIPTION_SKUS[0];
  const { requestPurchase } = await import('expo-iap');
  await requestPurchase({
    request: {
      apple: { sku: primarySku },
      google: { skus: [primarySku] },
    },
    type: 'subs',
  });
  await syncProAfterPurchase();
}

export async function restoreProSubscription(): Promise<void> {
  ensureNotExpoGoForPurchases();
  const { restorePurchases } = await import('expo-iap');
  await restorePurchases();
  await syncProEntitlementFromStore();
  const isNowPro = useQuotaStore.getState().isPro;
  capture('subscription_restored', { success: isNowPro });
  if (isNowPro) registerSuperProperties({ is_pro: true });
}

/**
 * Opens Apple's code redemption UI. The user enters their one-time code there;
 * Apple validates it — no promo codes are stored or checked inside the app.
 */
export async function redeemOfferCode(): Promise<boolean> {
  ensureNotExpoGoForPurchases();

  if (Platform.OS === 'android') {
    const { openRedeemOfferCodeAndroid } = await import('expo-iap');
    await openRedeemOfferCodeAndroid();
    await syncProAfterPurchase();
    const isNowPro = useQuotaStore.getState().isPro;
    capture('offer_code_redemption_completed', { platform: 'android', success: isNowPro });
    if (isNowPro) registerSuperProperties({ is_pro: true });
    return isNowPro;
  }

  const { presentCodeRedemptionSheetIOS } = await import('expo-iap');
  const presented = await presentCodeRedemptionSheetIOS();
  if (!presented) {
    throw new Error(
      'Could not open the code redemption screen. Try again on a real iPhone, or redeem in Settings → Media & Purchases → Redeem Gift Card or Code.',
    );
  }

  await syncProAfterPurchase();
  const isNowPro = useQuotaStore.getState().isPro;
  capture('offer_code_redemption_completed', { platform: 'ios', success: isNowPro });
  if (isNowPro) registerSuperProperties({ is_pro: true });
  return isNowPro;
}

export async function openSubscriptionManagement(): Promise<void> {
  ensureNotExpoGoForPurchases();
  const { deepLinkToSubscriptions } = await import('expo-iap');
  if (Platform.OS === 'android') {
    await deepLinkToSubscriptions({
      skuAndroid: PRO_SUBSCRIPTION_SKUS[0],
      packageNameAndroid: 'com.techease.app',
    });
    return;
  }
  await deepLinkToSubscriptions(undefined);
}

function purchaseErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return undefined;
  }
  const c = (error as { code?: unknown }).code;
  return typeof c === 'string' ? c : undefined;
}

export function userFacingIapError(error: unknown): string {
  if (isUserCancelledError(error)) return '';
  const code = purchaseErrorCode(error);
  const expectedId = PRO_SUBSCRIPTION_SKUS[0];

  if (
    code === ErrorCode.SkuNotFound ||
    code === ErrorCode.QueryProduct ||
    code === ErrorCode.EmptySkuList
  ) {
    return (
      `We couldn't find this subscription in the store. In App Store Connect, the Product ID must be exactly "${expectedId}" for this app (watch for typos like pro.-monthly). ` +
      'The Account Holder must accept the Paid Apps Agreement; new products can take up to 24 hours to appear. Test on a real iPhone with a Sandbox Apple ID.'
    );
  }

  if (code === ErrorCode.ItemUnavailable) {
    return (
      'This subscription is not available for purchase right now. Check App Store Connect product status and your region, then try again.'
    );
  }

  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
