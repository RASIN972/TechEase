/**
 * Thin analytics wrapper around PostHog.
 *
 * All capture calls are no-ops when PostHog is disabled (no key configured).
 * Never send question text or personally-identifiable information — only
 * metadata like lengths, error codes, and tier flags.
 */
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import type { PostHogEventProperties } from '@posthog/core';
import { posthog } from '@/config/posthog';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AiGenerationProps {
  traceId: string;
  model: string;
  provider: 'google' | 'openrouter' | 'mock';
  latencyMs: number;
  inputTokens?: number;
  outputTokens?: number;
  success: boolean;
  errorType?: string;
}

// ---------------------------------------------------------------------------
// Super-properties (persisted on every event automatically by PostHog)
// ---------------------------------------------------------------------------

export function registerSuperProperties(props: {
  is_pro: boolean;
}): void {
  posthog.register({
    is_pro: props.is_pro,
    app_version: Constants.expoConfig?.version ?? 'unknown',
    platform: Platform.OS,
  });
}

// ---------------------------------------------------------------------------
// General event capture
// ---------------------------------------------------------------------------

export function capture(
  event: string,
  properties?: PostHogEventProperties,
): void {
  posthog.capture(event, properties);
}

// ---------------------------------------------------------------------------
// Screen tracking (React Navigation manual tracking)
// ---------------------------------------------------------------------------

export function screen(
  name: string,
  properties?: PostHogEventProperties,
): void {
  posthog.screen(name, properties);
}

// ---------------------------------------------------------------------------
// Error / exception tracking
// ---------------------------------------------------------------------------

export function captureException(
  error: unknown,
  context?: PostHogEventProperties,
): void {
  const err = error instanceof Error ? error : new Error(String(error));
  posthog.capture('$exception', {
    $exception_list: [
      {
        type: err.name,
        value: err.message,
        stacktrace: {
          type: 'raw',
          frames: err.stack ?? '',
        },
      },
    ],
    $exception_source: 'react-native',
    ...context,
  });
}

// ---------------------------------------------------------------------------
// LLM analytics — manual $ai_generation capture
// Never include $ai_input or $ai_output_choices (question / response text).
// ---------------------------------------------------------------------------

export function captureAiGeneration(props: AiGenerationProps): void {
  posthog.capture('$ai_generation', {
    $ai_trace_id: props.traceId,
    $ai_model: props.model,
    $ai_provider: props.provider,
    $ai_latency: props.latencyMs / 1000,
    ...(props.inputTokens !== undefined
      ? { $ai_input_tokens: props.inputTokens }
      : {}),
    ...(props.outputTokens !== undefined
      ? { $ai_output_tokens: props.outputTokens }
      : {}),
    $ai_error: !props.success,
    ...(props.errorType ? { $ai_error_type: props.errorType } : {}),
  });
}
