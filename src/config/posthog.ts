import PostHog from 'posthog-react-native';

const apiKey = process.env.EXPO_PUBLIC_POSTHOG_KEY;
const host =
  process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';

const isConfigured = Boolean(
  apiKey && apiKey !== 'phc_your_project_token_here',
);

if (__DEV__ && !isConfigured) {
  console.warn(
    '[PostHog] EXPO_PUBLIC_POSTHOG_KEY not set — analytics disabled.',
  );
}

export const posthog = new PostHog(apiKey ?? 'placeholder', {
  host,
  disabled: !isConfigured,
  captureAppLifecycleEvents: true,
  // Batch events to reduce battery/network usage
  flushAt: 20,
  flushInterval: 10000,
  maxBatchSize: 100,
  maxQueueSize: 1000,
  // Feature flags
  preloadFeatureFlags: false,
  sendFeatureFlagEvent: false,
  requestTimeout: 10000,
  fetchRetryCount: 3,
  fetchRetryDelay: 3000,
});

// Enable verbose logging in development
if (__DEV__) {
  posthog.debug(true);
}

export const isPostHogEnabled = isConfigured;
