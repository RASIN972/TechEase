/**
 * AI answers: Google Gemini (AI Studio key) or OpenRouter (keys like sk-or-v1-...).
 * API key: build-time only — `getBuildTimeApiKey()` / `EXPO_PUBLIC_AI_API_KEY` (see `ai-config.ts`).
 * System prompt: CONTEXT.md — see `system-prompt.ts`.
 */

import { SYSTEM_PROMPT } from '@/services/system-prompt';
import { captureAiGeneration } from '@/services/analytics-service';
import { v4 as uuid } from '@/utils/uuid';

const MAX_OUTPUT_TOKENS = 320;

/** Google Generative Language API (direct Gemini). */
const GOOGLE_MODEL = 'gemini-2.5-flash';

/** OpenRouter model slug for Gemini 2.5 Flash. */
const OPENROUTER_MODEL = 'google/gemini-2.5-flash';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

function isOpenRouterKey(apiKey: string): boolean {
  return apiKey.trim().startsWith('sk-or-');
}

interface GoogleGeminiRequest {
  system_instruction: { parts: { text: string }[] };
  contents: { parts: { text: string }[] }[];
  generationConfig: { maxOutputTokens: number };
}

interface GoogleGeminiResponse {
  candidates?: {
    content: {
      parts: { text: string }[];
    };
  }[];
  error?: { message: string };
}

interface OpenRouterResponse {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
}

async function askGoogleGemini(
  question: string,
  apiKey: string,
): Promise<string> {
  const traceId = uuid();
  const start = Date.now();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GOOGLE_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body: GoogleGeminiRequest = {
    system_instruction: {
      parts: [{ text: SYSTEM_PROMPT }],
    },
    contents: [{ parts: [{ text: question }] }],
    generationConfig: {
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => 'Unknown error');
    captureAiGeneration({ traceId, model: GOOGLE_MODEL, provider: 'google', latencyMs: Date.now() - start, success: false, errorType: `HTTP_${res.status}` });
    throw new Error(`Gemini API error (${res.status}): ${errText}`);
  }

  const json: GoogleGeminiResponse = await res.json();

  if (json.error) {
    captureAiGeneration({ traceId, model: GOOGLE_MODEL, provider: 'google', latencyMs: Date.now() - start, success: false, errorType: 'ApiError' });
    throw new Error(json.error.message);
  }

  const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    captureAiGeneration({ traceId, model: GOOGLE_MODEL, provider: 'google', latencyMs: Date.now() - start, success: false, errorType: 'EmptyResponse' });
    throw new Error('Could not read the answer. Please try again.');
  }

  captureAiGeneration({ traceId, model: GOOGLE_MODEL, provider: 'google', latencyMs: Date.now() - start, success: true });
  return text;
}

async function askOpenRouter(
  question: string,
  apiKey: string,
): Promise<string> {
  const traceId = uuid();
  const start = Date.now();
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': 'https://techease.app',
      'X-Title': 'TechEase',
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: question },
      ],
      max_tokens: MAX_OUTPUT_TOKENS,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => 'Unknown error');
    captureAiGeneration({ traceId, model: OPENROUTER_MODEL, provider: 'openrouter', latencyMs: Date.now() - start, success: false, errorType: `HTTP_${res.status}` });
    throw new Error(`OpenRouter error (${res.status}): ${errText}`);
  }

  const json: OpenRouterResponse = await res.json();

  if (json.error?.message) {
    captureAiGeneration({ traceId, model: OPENROUTER_MODEL, provider: 'openrouter', latencyMs: Date.now() - start, success: false, errorType: 'ApiError' });
    throw new Error(json.error.message);
  }

  const text = json.choices?.[0]?.message?.content;
  if (!text) {
    captureAiGeneration({ traceId, model: OPENROUTER_MODEL, provider: 'openrouter', latencyMs: Date.now() - start, success: false, errorType: 'EmptyResponse' });
    throw new Error('Could not read the answer. Please try again.');
  }

  captureAiGeneration({ traceId, model: OPENROUTER_MODEL, provider: 'openrouter', latencyMs: Date.now() - start, success: true });
  return text;
}

export async function askGemini(
  question: string,
  apiKey: string,
): Promise<string> {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return mockAnswer(question);
  }

  if (isOpenRouterKey(trimmed)) {
    return askOpenRouter(question, trimmed);
  }

  return askGoogleGemini(question, trimmed);
}

function mockAnswer(question: string): string {
  captureAiGeneration({
    traceId: uuid(),
    model: 'mock',
    provider: 'mock',
    latencyMs: 0,
    success: true,
  });
  return `### SUMMARY
-> Open **Settings** -> pick the right section -> test one change

### FULL STEPS
1. Open **Settings** (gray gear on your Home Screen).

2. Scroll to the area that matches your question and tap it.

3. Change one thing, then check if it helped before changing more.

4. You can come back to **Settings** anytime to undo a change.

(Demo mode — not connected to the AI service.)

Your question: "${question.slice(0, 100)}"`;
}
