import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { ROLES } from "../constants/statuses.js";
import { signBackendToken, verifySupabaseAccessToken } from "../utils/jwt.js";
import { env } from "../config/env.js";

const router = Router();

/**
 * Mints a backend-scoped JWT for this Express API.
 *
 * This is a bridge, not a full auth system: the rest of FleetGuard still
 * authenticates end users against Supabase (out of scope to migrate in this
 * pass — see the architecture note on gradual migration). Once the
 * frontend has a Supabase session, it calls this endpoint with that
 * session's identity to obtain a token this API will accept.
 *
 * If SUPABASE_JWT_SECRET is configured, the caller's Supabase access token
 * (sent as a Bearer header) is verified by signature — pure JWT
 * cryptography, no call to any Supabase service — to confirm the request
 * comes from someone with a currently-valid Supabase session (anti-forgery:
 * nobody can mint a backend token without having actually logged in).
 *
 * The identity itself — userId, companyId, role — always comes from the
 * request body, not from the Supabase token's claims. This API has no
 * access to Postgres, so it cannot resolve a raw Supabase auth user id to
 * this app's company-membership id (the id used everywhere else in this
 * system, e.g. `inspector_membership_id`) — the frontend already resolved
 * that via Supabase RLS-protected reads before calling here, and asserts it.
 * Without SUPABASE_JWT_SECRET configured this falls back to trusting the
 * caller entirely, which is only appropriate for local development; a loud
 * warning is logged.
 */
router.post(
  "/token",
  asyncHandler(async (req, res) => {
    const { companyId, role, name, userId } = req.body;
    if (!companyId || !role || !userId) {
      return res.status(400).json({ error: "userId, companyId, and role are required" });
    }
    if (!ROLES.includes(role)) {
      return res.status(400).json({ error: `Invalid role: ${role}` });
    }

    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (env.supabaseJwtSecret) {
      if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ error: "A Supabase access token is required" });
      }
      try {
        verifySupabaseAccessToken(token);
      } catch {
        return res.status(401).json({ error: "Invalid Supabase access token" });
      }
    } else {
      console.warn("[auth] SUPABASE_JWT_SECRET not set — trusting the caller's asserted identity outright. Do not run this in production without configuring it.");
    }

    const accessToken = signBackendToken({ sub: userId, companyId, role, name: name ?? null });
    return res.json({ accessToken, expiresIn: env.jwtExpiresIn });
  }),
);

export { router as authRoutes };
