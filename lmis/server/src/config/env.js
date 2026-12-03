import dotenv from "dotenv";

// Load variables from .env into process.env before reading configuration.
dotenv.config();

const parsePort = (rawPort, fallback) => {
  const parsed = Number.parseInt(rawPort, 10);
  return Number.isNaN(parsed) || parsed <= 0 ? fallback : parsed;
};

/**
 * Centralized server configuration loaded from environment variables.
 * Secrets must always be supplied via .env and never hardcoded in source.
 */
export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  port: parsePort(process.env.PORT, 5000),
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/kaushaldrishti",
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  jwtSecret: process.env.JWT_SECRET || "",
  mlServiceUrl: (process.env.ML_SERVICE_URL || "http://localhost:8000").replace(/\/+$/, ""),
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
});
