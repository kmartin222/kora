import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function signBackendToken(payload) {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

export function verifyBackendToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

/** Verifies a Supabase-issued access token's signature only — no network
 * call to any Supabase service. Used solely to authenticate the identity
 * claims the frontend presents to POST /api/auth/token; see that route for
 * why this is not "using Supabase Authentication" as a runtime dependency. */
export function verifySupabaseAccessToken(token) {
  if (!env.supabaseJwtSecret) return null;
  return jwt.verify(token, env.supabaseJwtSecret, { algorithms: ["HS256"] });
}
