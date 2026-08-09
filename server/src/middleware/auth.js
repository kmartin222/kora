import { verifyBackendToken } from "../utils/jwt.js";

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Missing or malformed Authorization header" });
  }
  try {
    const payload = verifyBackendToken(token);
    req.user = {
      id: payload.sub,
      companyId: payload.companyId,
      role: payload.role,
      name: payload.name ?? null,
    };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Not authenticated" });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Requires one of: ${roles.join(", ")}` });
    }
    return next();
  };
}

/** Cross-tenant isolation: the resource's companyId (query param, body, or
 * a value the route handler resolved and stashed on res.locals) must match
 * the caller's own companyId. Mirrors the Postgres RLS isolation guarantee
 * from the rest of this app, enforced here in Express instead since this
 * data no longer lives behind RLS. */
export function requireSameCompany(getResourceCompanyId) {
  return async (req, res, next) => {
    try {
      const resourceCompanyId = await getResourceCompanyId(req);
      if (resourceCompanyId && resourceCompanyId !== req.user.companyId) {
        return res.status(403).json({ error: "This resource belongs to a different company" });
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
