import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../../config/env.js';

let customProvider = null;
let geminiClient = null;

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

function getGeminiModel() {
  if (!env.geminiApiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenerativeAI(env.geminiApiKey);
  }
  return geminiClient.getGenerativeModel({
    model: env.geminiModel,
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 512,
    },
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
    };
  }
  const usingGemini = env.aiProvider === 'gemini' && Boolean(env.geminiApiKey);
  return {
    configured: usingGemini,
    provider: usingGemini ? 'gemini' : 'fallback',
    model: usingGemini ? env.geminiModel : 'deterministic-fallback',
    mode: usingGemini ? 'live' : env.aiProvider === 'mock' ? 'mock' : 'fallback',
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

  const model = getGeminiModel();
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

  const model = getGeminiModel();
  const fullPrompt = `${systemInstruction}\n\n${prompt}`;

  const response = await withTimeout(
    model.generateContent(fullPrompt),
    timeoutMs,
    'Gemini text generation',
  );

  return {
    text: response.response.text().trim(),
    provider: `gemini:${env.geminiModel}`,
    isRealAI: true,
  };
}
