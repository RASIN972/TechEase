import { Platform } from 'react-native';
import Constants from 'expo-constants';
import type { Product, ProductSubscription, Purchase } from 'expo-iap';
import { PRO_SUBSCRIPTION_SKUS } from '@/constants/subscription';
import { useQuotaStore } from '@/stores/quota-store';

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

/**
 * Syncs Zustand `isPro` from the store (source of truth when IAP is available).
 */
export async function syncProEntitlementFromStore(): Promise<void> {
  if (isExpoGo()) return;
  try {
    const { hasActiveSubscriptions } = await import('expo-iap');
    const active = await hasActiveSubscriptions(SKU_LIST);
    useQuotaStore.getState().setPro(active);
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
  } catch {
    await syncProEntitlementFromStore();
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
          if (isUserCancelledError(error)) return;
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
  await syncProEntitlementFromStore();
}

export async function restoreProSubscription(): Promise<void> {
  ensureNotExpoGoForPurchases();
  const { restorePurchases } = await import('expo-iap');
  await restorePurchases();
  await syncProEntitlementFromStore();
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

export function userFacingIapError(error: unknown): string {
  if (isUserCancelledError(error)) return '';
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
