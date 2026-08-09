import "dotenv/config";

export const env = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/fleetguard",
  jwtSecret: process.env.JWT_SECRET || "dev-only-insecure-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "12h",
  // Optional: when set, POST /api/auth/token verifies the Supabase-issued
  // access token's signature (pure JWT crypto — no call to any Supabase
  // service) before trusting the identity claims the frontend sends
  // alongside it. Without it the endpoint falls back to a trust-the-caller
  // dev bridge; see routes/authRoutes.js for details.
  supabaseJwtSecret: process.env.SUPABASE_JWT_SECRET || null,
  corsOrigin: process.env.CORS_ORIGIN || "*",
  nodeEnv: process.env.NODE_ENV || "development",
};
