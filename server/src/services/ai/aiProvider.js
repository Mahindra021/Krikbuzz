import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../../config/env.js';

let customProvider = null;
let geminiClient = null;
let lastAIError = null;
let lastLogAt = 0;

function sanitizeErrorMessage(err) {
  let msg = String(err?.message || err || 'Unknown AI error');
  if (env.geminiApiKey) {
    msg = msg.split(env.geminiApiKey).join('[REDACTED]');
  }
  return msg.replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED]').slice(0, 260);
}

export function classifyAIError(err) {
  const status = err?.status || err?.response?.status || null;
  const message = sanitizeErrorMessage(err);
  const lower = message.toLowerCase();

  if (status === 429 || lower.includes('429') || lower.includes('quota') || lower.includes('rate limit')) {
    return { status: 429, category: 'rate_limit', retryable: false, message };
  }
  if (status === 404 || lower.includes('404') || lower.includes('not found') || lower.includes('no longer available') || lower.includes('deprecated')) {
    return { status: 404, category: 'model_unavailable', retryable: false, message };
  }
  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('permission')) {
    return { status: status || 403, category: 'auth_error', retryable: false, message };
  }
  if (status === 400 || lower.includes('invalid argument')) {
    return { status: 400, category: 'bad_request', retryable: false, message };
  }
  if (lower.includes('timed out')) {
    return { status: 504, category: 'timeout', retryable: true, message };
  }
  return { status: status || 500, category: 'provider_error', retryable: true, message };
}

export function recordAIError(context, err) {
  const classified = classifyAIError(err);
  lastAIError = {
    context,
    model: env.geminiModel,
    ...classified,
    at: new Date().toISOString(),
  };

  // Throttle repetitive error logs (max once per 15s) while still exposing latest status.
  const now = Date.now();
  if (now - lastLogAt > 15000 && process.env.NODE_ENV !== 'test') {
    lastLogAt = now;
    console.warn(
      `[ai:${context}] model=${env.geminiModel} category=${classified.category} status=${classified.status} message=${classified.message}`,
    );
  }
  return classified;
}

function clearLastAIError() {
  lastAIError = null;
}

function withTimeout(promise, timeoutMs, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function getGeminiModel({ jsonMode = false } = {}) {
  if (!env.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenerativeAI(env.geminiApiKey);
  }
  const generationConfig = {
    temperature: 0.2,
    maxOutputTokens: jsonMode ? 1024 : 512,
    ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
  };
  return geminiClient.getGenerativeModel({
    model: env.geminiModel,
    generationConfig,
  });
}

export function setCustomAIProvider(provider) {
  customProvider = provider;
}

export function clearCustomAIProvider() {
  customProvider = null;
}

export function getAIStatus() {
  if (customProvider) {
    return {
      configured: true,
      provider: customProvider.name || 'custom',
      model: customProvider.model || 'custom-mock',
      mode: 'mock',
      lastError: null,
    };
  }
  const usingGemini = env.aiProvider === 'gemini' && Boolean(env.geminiApiKey);
  return {
    configured: usingGemini,
    provider: usingGemini ? 'gemini' : 'fallback',
    model: usingGemini ? env.geminiModel : 'deterministic-fallback',
    mode: usingGemini ? 'live' : env.aiProvider === 'mock' ? 'mock' : 'fallback',
    lastError: lastAIError,
  };
}

export async function generateJSON({ systemInstruction, prompt, timeoutMs = env.aiTimeoutMs }) {
  if (customProvider?.generateJSON) {
    const result = await withTimeout(
      customProvider.generateJSON({ systemInstruction, prompt }),
      timeoutMs,
      'Custom AI JSON generation',
    );
    return { data: result, provider: customProvider.name || 'mock', isRealAI: false };
  }

  if (env.aiProvider !== 'gemini' || !env.geminiApiKey) {
    throw new Error('AI provider unavailable (GEMINI_API_KEY not set)');
  }

  const model = getGeminiModel({ jsonMode: true });
  const fullPrompt = `${systemInstruction}\n\nRespond with valid JSON only (no markdown fences).\n\n${prompt}`;

  const response = await withTimeout(
    model.generateContent(fullPrompt),
    timeoutMs,
    'Gemini JSON generation',
  );

  const rawText = response.response.text().trim();
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned);
  clearLastAIError();
  return { data: parsed, provider: `gemini:${env.geminiModel}`, isRealAI: true };
}

export async function generateText({ systemInstruction, prompt, timeoutMs = env.aiTimeoutMs }) {
  if (customProvider?.generateText) {
    const text = await withTimeout(
      customProvider.generateText({ systemInstruction, prompt }),
      timeoutMs,
      'Custom AI text generation',
    );
    return { text: String(text || '').trim(), provider: customProvider.name || 'mock', isRealAI: false };
  }

  if (env.aiProvider !== 'gemini' || !env.geminiApiKey) {
    throw new Error('AI provider unavailable (GEMINI_API_KEY not set)');
  }

  const model = getGeminiModel({ jsonMode: false });
  const fullPrompt = `${systemInstruction}\n\n${prompt}`;

  const response = await withTimeout(
    model.generateContent(fullPrompt),
    timeoutMs,
    'Gemini text generation',
  );

  clearLastAIError();
  return {
    text: response.response.text().trim(),
    provider: `gemini:${env.geminiModel}`,
    isRealAI: true,
  };
}
