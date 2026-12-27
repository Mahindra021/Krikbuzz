import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config();

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: parsePositiveInt(process.env.PORT, 5001),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/krikbuzz_live',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-jwt-secret-change-in-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  aiProvider: (process.env.AI_PROVIDER || (process.env.GEMINI_API_KEY ? 'gemini' : 'mock')).toLowerCase(),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
  aiTimeoutMs: parsePositiveInt(process.env.AI_REQUEST_TIMEOUT_MS, 10000),
  aiMaxConcurrency: parsePositiveInt(process.env.AI_MAX_CONCURRENCY, 1),
  aiCommentaryBatchSize: parsePositiveInt(process.env.AI_COMMENTARY_BATCH_SIZE, 6),
  aiCommentaryFlushMs: parsePositiveInt(process.env.AI_COMMENTARY_FLUSH_MS, 18000),
  simulatorEnabled: process.env.SIMULATOR_ENABLED !== 'false',
  simulatorIntervalMs: Math.min(parsePositiveInt(process.env.SIMULATOR_INTERVAL_MS, 3000), 3000),
  adminName: process.env.ADMIN_NAME || 'Match Admin',
  adminEmail: process.env.ADMIN_EMAIL || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  demoFanName: process.env.DEMO_FAN_NAME || 'Demo Fan',
  demoFanEmail: process.env.DEMO_FAN_EMAIL || '',
  demoFanPassword: process.env.DEMO_FAN_PASSWORD || '',
  redisUrl: process.env.REDIS_URL || '',
};

export function validateEnv() {
  const missing = [];
  if (env.isProduction) {
    if (!process.env.MONGODB_URI) missing.push('MONGODB_URI');
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
      missing.push('JWT_SECRET (min 16 characters)');
    }
  }
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
