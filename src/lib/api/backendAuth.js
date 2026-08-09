import * as React from "react";
import { useAuth } from "@/app/providers/auth-provider";
import { backendClient } from "@/lib/api/backendClient";
import { getBackendToken, setBackendToken } from "@/lib/api/backendAuthStore";
import { displayName } from "@/lib/format";

/**
 * Bridges the existing Supabase-authenticated session to the new Node/
 * Express backend: once a company membership is resolved, mints a
 * short-lived JWT that backend accepts (see server/src/routes/authRoutes.js)
 * and keeps it in the token store backendClient.js reads from. Every
 * component under the mechanic-inspection feature (and anything else that
 * talks to the new backend) should call this once near its root so
 * `backendClient` calls succeed.
 */
export function useBackendAuth() {
  const { status, session, membership, role, companyId, profile } = useAuth();
  const [ready, setReady] = React.useState(!!getBackendToken());
  const [error, setError] = React.useState(null);
  const mintedForRef = React.useRef(null);

  React.useEffect(() => {
    if (status !== "authenticated" || !membership || !companyId || !role) return;
    const key = `${membership.id}:${companyId}:${role}`;
    if (mintedForRef.current === key && getBackendToken()) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await backendClient.post(
          "/auth/token",
          { userId: membership.id, companyId, role, name: profile ? displayName(profile) : null },
          { headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {} },
        );
        if (cancelled) return;
        setBackendToken(res.accessToken);
        mintedForRef.current = key;
        setReady(true);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [status, membership, companyId, role, profile, session]);

  return { ready, error };
}
