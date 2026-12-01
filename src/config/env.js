import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from backend root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEFAULT_DEV_SECRET = 'agrove_default_dev_secret_change_in_production_123!';
const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || DEFAULT_DEV_SECRET;

if (
  nodeEnv === 'production' &&
  (!process.env.JWT_SECRET ||
    jwtSecret === DEFAULT_DEV_SECRET ||
    jwtSecret.includes('default_dev_secret'))
) {
  throw new Error(
    '[SECURITY ERROR] JWT_SECRET must be set to a strong non-default secret in production.'
  );
}

export const env = {
  NODE_ENV: nodeEnv,
  PORT: parseInt(process.env.PORT, 10) || 5000,
  API_PREFIX: process.env.API_PREFIX || '/api/v1',
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/agrove_db',
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : ['http://localhost:5173', 'http://localhost:3000'],
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000, // 15 mins
  RATE_LIMIT_MAX: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  AUTH_RATE_LIMIT_MAX: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 15,
  WEATHER_CACHE_TTL_MS: parseInt(process.env.WEATHER_CACHE_TTL_MS, 10) || 30 * 60 * 1000,
};

