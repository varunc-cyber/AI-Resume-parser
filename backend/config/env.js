import dotenv from 'dotenv';

import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const DEFAULT_DEV_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
];

function parseAllowedOrigins() {
  const configured = new Set();

  if (process.env.CLIENT_URL) {
    configured.add(process.env.CLIENT_URL.trim().replace(/\/+$/, ''));
  }

  if (process.env.ALLOWED_ORIGINS) {
    process.env.ALLOWED_ORIGINS
      .split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean)
      .forEach((origin) => configured.add(origin));
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    configured.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  if (process.env.VERCEL_URL) {
    configured.add(`https://${process.env.VERCEL_URL.trim()}`);
  }

  if (process.env.NODE_ENV !== 'production') {
    DEFAULT_DEV_ORIGINS.forEach((origin) => configured.add(origin));
  }

  return Array.from(configured);
}

export function isGeminiKeyValid(key = process.env.GEMINI_API_KEY) {
  if (!key || typeof key !== 'string') return false;
  const trimmed = key.trim();
  return trimmed.length > 10 && trimmed !== 'your_gemini_api_key_here';
}

export function validateEnv() {
  const warnings = [];
  const errors = [];

  const port = Number(process.env.PORT || 5000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    errors.push(`Invalid PORT value: "${process.env.PORT}". Must be an integer between 1 and 65535.`);
  }

  if (!process.env.MONGODB_URI) {
    warnings.push('MONGODB_URI is not set. Falling back to local mongodb://localhost:27017/ai-resume-parser.');
  }

  if (!process.env.OLLAMA_MODEL?.trim() && !isGeminiKeyValid()) {
    warnings.push('GEMINI_API_KEY is missing or using placeholder value. AI analysis endpoints will return a configuration error until a valid key is set.');
  }

  if (process.env.NODE_ENV === 'production' && !process.env.CLIENT_URL && !process.env.ALLOWED_ORIGINS) {
    warnings.push('Neither CLIENT_URL nor ALLOWED_ORIGINS is set in production. Cross-origin browser requests will be blocked.');
  }

  if (errors.length > 0) {
    throw new Error(`Environment validation failed:\n- ${errors.join('\n- ')}`);
  }

  warnings.forEach((w) => console.warn(`[Env Warning] ${w}`));

  return {
    port,
    nodeEnv: process.env.NODE_ENV || 'development',
    mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-resume-parser',
    geminiConfigured: isGeminiKeyValid(),
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-flash-lite-latest').trim(),
    allowedOrigins: parseAllowedOrigins()
  };
}

export const env = validateEnv();
