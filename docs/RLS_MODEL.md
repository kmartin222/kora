# FleetGuard — Database Schema, Authentication & Row Level Security

This document explains the schema and access-control model implemented in
`supabase/migrations/`. It assumes the reader has read
`docs/FLEETGUARD_ARCHITECTURE_PLAN.md` §5–§7 for the product-level framing;
this is the "how it's actually enforced in Postgres" companion to that plan.

## 1. What's here

42 tables: the 39 requested plus three additions needed to make the
Authentication requirements ("employee invitations," "company invitation
codes," "administrator-created employees," and "Platform Super Administrator
access... designed carefully and audited") actually enforceable rather than
aspirational:

| Addition | Why it exists |
|---|---|
| `employee_invitations` | Backs the admin-initiated invite flow. Not in the original 39-table list but required by the Authentication section. |
| `company_invitation_codes` | Backs the self-service join-code flow. Same reasoning. |
| `platform_admins` | A dedicated, minimal, heavily-restricted table for platform super-admin grants — see §6. |

Every table has RLS enabled (`select tablename, rowsecurity from pg_tables`
confirms all 42 — see the smoke test output). UUID primary keys throughout,
`gen_random_uuid()` defaults, `created_at`/`updated_at` on every mutable
table with an auto-update trigger, `created_by`/`updated_by` stamped from
the caller automatically, and soft-delete (`deleted_at`/`archived_at`)
instead of hard deletes on operational tables — `audit_logs` and the three
`vehicle_*_history` tables are the exception: genuinely append-only, no
delete path at all, not even soft.

Migration order (`supabase/migrations/2026010100000{1..19}_*.sql`):
extensions → enums → generic trigger helpers → companies → identity →
memberships → RBAC helper functions & invitation RPCs → vehicles → 
inspections → defects/breakdowns/damage → maintenance/work orders →
notifications/comments → audit/AI stubs → cross-table FK fixups → triggers →
RLS (identity tables, then operational tables) → storage → seed reference
data. `supabase/seed.sql` (demo company + users + sample records) is
separate and, per Supabase convention, only ever applied locally — never to
a production project.

## 2. The core design decision: identity ≠ access

`user_profiles` (one row per Supabase auth user) carries **no company_id and
no role**. By itself it grants nothing. Access to a specific company's data
requires a matching row in `user_company_memberships` with
`status = 'active'`. This is the single most important structural fact in
the schema:

```
auth.users  →  user_profiles  →  user_company_memberships  →  (company_id, role_id, status)
   (identity)      (person)           (the actual grant)
```

This is a deliberate upgrade over the single `profiles.company_id` column
sketched in the original architecture plan (§17 flagged that as a
cheap-now/expensive-later tradeoff to revisit) — since the task asked for
`user_company_memberships` as a first-class table, we built the correct
join-table version from the start instead of a column we'd have to migrate
away from later. A user *can* hold memberships in more than one company; a
contract mechanic working two customers is a schema-native case, not a
future migration.

**"Employees must not be able to freely join or access a company without
authorization"** is enforced structurally, not just by convention: there is
**no INSERT policy on `user_company_memberships` for the `authenticated`
role at all.** A membership row can only be created by one of three
SECURITY DEFINER functions (§4), each of which validates something before
creating it — an admin's authority to invite, a matching invitation token,
or a live invitation code. There is no code path — direct table insert,
malformed request, anything — through which a client can grant itself
access to a company. This was verified directly (smoke test §7): a
`company_admin` role has an `INSERT` *grant* on the table (needed for other
scenarios) but the RLS policy set still rejects every direct insert attempt,
by design — see §4 for why this is even stricter than it needed to be.

## 3. The RLS pattern

Every table follows the same two-layer pattern:

1. **A Postgres GRANT** (`grant select, insert, update on t to authenticated;`).
   This is a separate permission layer from RLS — a role needs both the
   grant *and* a matching policy to do anything. Tables that should never
   be directly written by a client (history tables, `audit_logs`,
   `notifications` inserts) simply don't get an INSERT grant at all, so the
   failure happens before RLS is even evaluated.
2. **RLS policies**, built from a small set of `SECURITY DEFINER SET
   search_path = public` helper functions (`supabase/migrations/20260101000007`,
   `...016`):

   - `auth_user_in_company(company_id)` — active membership in that
     company, or platform admin.
   - `auth_user_has_role(company_id, roles[])` — active membership with one
     of the given roles in that company, or platform admin.
   - `auth_current_membership_id(company_id)` — the caller's own membership
     row id, used for "is this my record" ownership checks (a driver's own
     trip, a mechanic's own assigned work order).
   - `is_platform_super_admin()` — checked against `platform_admins`, not
     any role on any membership.

   These are `SECURITY DEFINER` so they can read `user_company_memberships`
   regardless of the *calling* row's own RLS grants on that table — without
   this, checking "does this user have access" would itself be blocked by
   the very policy trying to use it. They run as the migration-owning role,
   which owns every table in the schema and so isn't itself subject to RLS
   (the standard, documented Supabase pattern — not a bypass unique to this
   project). `search_path` is pinned to prevent search-path hijacking, and
   `anon`/`authenticated` are granted `EXECUTE` explicitly rather than
   inheriting it.

Almost nothing in the schema has a DELETE grant. Lifecycle is `UPDATE ...
SET deleted_at = now()` (or `archived_at`, or a domain-specific status
change), which stays inside the same audit and RLS machinery as every other
write instead of being a special case.

## 4. How a person actually gets access (and why it can't be forged)

Three paths, all funneling into the same restricted table:

**Admin-initiated invite** (`invite_employee` → `accept_employee_invitation`):
an admin picks the email and role; a random 32-byte token is generated,
only its SHA-256 hash is stored, and the raw token is returned once (for an
Edge Function to email — this schema doesn't send email itself). Accepting
requires the token to hash-match, be unexpired, and be for the currently
signed-in account's own email (checked via the `email` claim in the caller's
JWT, `auth.jwt() ->> 'email'`) before it activates the membership directly —
the admin already chose the role, so no separate approval step is needed.

**Self-service invitation code** (`redeem_company_invitation_code`): a
company generates a short code with optional max-uses/expiry. Redeeming it
**always** creates a `pending_approval` membership — never `active`. A code
can get you in the door to *ask*, never to walk straight in. `use_count` is
incremented atomically inside the same function, under a row lock
(`... for update`), so a code can't be redeemed past its `max_uses` under
concurrent requests.

**Administrator-created employee**: an admin can invite someone who doesn't
have an account yet — the invite flow is the same regardless of whether the
`auth.users` row already exists; Supabase's own invite-by-email admin API
call creates it if needed, and the invitation email set/role is chosen by
the admin up front.

Approving, suspending, or terminating a `pending_approval` or `active`
membership is a plain `UPDATE` on `user_company_memberships`, restricted by
RLS to `company_admin`/`supervisor` of that company. A trigger
(`stamp_membership_transition`) auto-fills `approved_by`/`approved_at`,
`suspended_by`/`suspended_at`, `terminated_by`/`terminated_at` from the
acting user on the relevant transition — the client never supplies these
directly, so they can't be spoofed by whoever happens to hold UPDATE rights.
A CHECK constraint (`user_company_memberships_status_consistency`) backs
this up at the data-integrity level regardless of which code path got
there.

## 5. Breakdown → dispatch stays structurally one-directional

This was a hard constraint in the product brief ("breakdown reports go to
the office before mechanics are dispatched") and it's enforced the same way
company isolation is — not by trusting the client to only show the right
buttons, but by what RLS actually allows:

- `breakdown_reports` INSERT policy: only `driver`, and only for
  themselves (`driver_membership_id = auth_current_membership_id(...)`).
- `breakdown_reports` UPDATE policy: only `dispatcher`/`supervisor`/
  `company_admin`. **`driver` is not in that list.** A driver can file a
  report and read its status; they cannot move it out of `'reported'`.
- `dispatch_decisions` has no policy that grants `driver` INSERT, UPDATE, or
  even really a reason to need one.

Verified directly: the smoke test has a driver attempt both an UPDATE on
`breakdown_reports` (RLS silently matches zero rows) and an INSERT into
`dispatch_decisions` (RLS `WITH CHECK` rejects it, SQLSTATE 42501) and
confirms both are rejected, then confirms a dispatcher succeeds at both.

The same pattern protects `damage_reports`: anyone active in the company can
*report* damage (`reported_by = auth.uid()`), but only `supervisor`/
`company_admin` can set the `decision`/`decided_by`/`decided_at`/
`decision_rationale` columns — a reporter cannot self-adjudicate their own
report, and a `CHECK` constraint enforces that a non-`'pending'` decision
always carries a decider and a timestamp.

## 6. Platform Super Administrator

The brief says this needs to be "designed carefully and audited." Two
decisions follow from that:

1. **It is not a role you can hold on a company membership.** The
   `user_role_code` enum still has a `super_admin` value for labeling, but
   no RLS policy anywhere checks `auth_user_has_role(company_id,
   array['super_admin'])`. Real platform authority requires an **active
   row in the separate `platform_admins` table**, checked via
   `is_platform_super_admin()`. This keeps "employee of a company" and
   "operates the platform" as two structurally distinct, non-overlapping
   concepts.
2. **Nobody can grant it through the client API.** `platform_admins` has a
   `SELECT` policy (platform admins can see the list) and *no* INSERT,
   UPDATE, or DELETE policy for `authenticated`, period. Granting or
   revoking platform authority is exclusively a direct-database operation
   by whoever operates the platform — outside the app's normal request
   surface entirely. Every grant and revoke is still captured in
   `audit_logs` via a dedicated trigger, so even though it can't be seen or
   done through the API, it's never silent.

Verified directly: the smoke test has a `company_admin` (a real, active,
legitimate admin) attempt to insert into `platform_admins` and confirms it's
rejected outright (no grant exists for `authenticated` on that table at
all — not even an RLS check to fail, the grant itself is absent). It then
has `postgres` (standing in for direct platform-operator access) grant it,
confirms the newly-admin'd user can now see their own grant *and* see
another company's data (`is_platform_super_admin()` short-circuits
`auth_user_in_company`), revokes it, and confirms both the grant and the
revoke produced `audit_logs` rows.

## 7. Storage

Five private buckets (`inspection-media`, `damage-media`, `work-order-media`,
`company-assets`, `avatars`), all `public = false` — every read is a signed
URL minted server-side, never a public link, matching the architecture
plan's file-storage strategy. Objects are keyed `{company_id}/...`, and
every policy checks `(storage.foldername(name))[1]::uuid` against the same
`auth_user_in_company()`/`auth_user_has_role()` functions used everywhere
else — the storage layer is scoped by the identical mechanism as the table
layer, not a parallel one. Operational media (inspection/damage/work-order
photos) has no UPDATE or DELETE policy at all — once uploaded, a photo
stays; the *metadata* row (`inspection_media.deleted_at`) can be soft-deleted
by leadership, but the object itself isn't silently replaceable by whoever
took the photo. `avatars` is the one bucket keyed by `{user_id}/...` instead
of company, since a profile photo isn't a company-scoped concept.

## 8. What "AI, GPS, timestamps, and photos aren't unquestionable proof"
   looks like at the schema level

- `inspection_media.captured_at_client` / `gps_lat` / `gps_lng` are named
  and commented explicitly as client-reported; `uploaded_at` is stamped
  server-side (`default now()`) and is what's treated as authoritative for
  "when did this actually arrive." Nothing compares or reconciles the two
  automatically yet — that reconciliation is a UI/reporting concern for a
  later phase, but the schema keeps both values distinctly so it's possible.
- `ai_damage_reviews`/`ai_damage_findings` exist with **no INSERT policy
  for any client role** — this isn't an oversight, it's the same mechanism
  used everywhere else to say "this doesn't happen from the client yet." A
  future AI pipeline would write through a service-role Edge Function.
  `review_status` defaults to `'unreviewed'`, and a `CHECK` constraint
  requires `reviewed_by`/`reviewed_at` before it can be anything else —
  an AI finding cannot itself flip to "confirmed."
- `damage_reports.decision` is the sole source of truth for an actual
  accountability decision, and it's gated to `supervisor`/`company_admin`
  as described in §5 — an AI finding, once it exists, would be evidence
  attached to a review, never a decision-maker.

## 9. How this was verified

There's no Docker/Supabase CLI in this environment, so the full local
Supabase stack (`supabase start`) couldn't be run here. Instead:
`supabase/local-dev/test-shim.sql` stands up minimal, schema-compatible
stand-ins for the `auth` and `storage` schemas (real Supabase's
`auth.uid()`/`auth.jwt()` implementations, a real `auth.users`/
`auth.identities` shape, `storage.buckets`/`objects`, and the
`anon`/`authenticated`/`service_role` roles) against the plain Postgres 16
install available here — explicitly marked as local-test-only and excluded
from anything that would ever touch a real project.

All 19 migrations and `seed.sql` were applied to a scratch database in
order with zero errors. `supabase/local-dev/rls-smoke-test.sql` then
simulates PostgREST's actual request-time identity mechanism (`SET ROLE
authenticated` + `request.jwt.claim.sub`/`request.jwt.claims` GUCs — the
same GUCs `auth.uid()`/`auth.jwt()` read in production) as each of the
seeded demo accounts plus a second, separate "Rival Sweeping LLC" company
created purely to prove cross-tenant isolation, and asserts on real query
results. Every scenario in §2, §5, and §6 above — company isolation, the
breakdown/dispatch separation, notification privacy, audit-log visibility,
and the full platform-admin grant/revoke/audit cycle — passed against real
Postgres RLS enforcement, not just a reading of the policy SQL. That run's
full output is reproducible via:

```bash
createdb fleetguard_test
psql -d fleetguard_test -v ON_ERROR_STOP=1 -f supabase/local-dev/test-shim.sql
for f in supabase/migrations/*.sql; do psql -d fleetguard_test -v ON_ERROR_STOP=1 -f "$f"; done
psql -d fleetguard_test -v ON_ERROR_STOP=1 -f supabase/seed.sql
psql -d fleetguard_test -v ON_ERROR_STOP=1 -f supabase/local-dev/rls-smoke-test.sql
```

**Before this goes anywhere near a real customer**, the equivalent (and
more authoritative) check is `supabase start` + `supabase db reset` against
the real local stack, ideally as pgTAP tests wired into CI — the shim here
proves the SQL is correct Postgres/RLS logic, not that it's byte-identical
to every internal of Supabase's actual GoTrue/Storage implementations.

## 10. Demo accounts

Seeded by `supabase/seed.sql` for **Sample Street Sweeping Co.**
(`sample-sweeping`), two locations (Main Yard, Harbor Yard). Password for
all: `Demo1234!`

| Email | Name | Role |
|---|---|---|
| `driver@demo.fleetguard.app` | Marcus Webb | Driver |
| `mechanic@demo.fleetguard.app` | Denise Park | Mechanic |
| `dispatcher@demo.fleetguard.app` | Ray Alvarez | Dispatcher |
| `supervisor@demo.fleetguard.app` | Priya Shah | Fleet Manager |
| `admin@demo.fleetguard.app` | Alicia Chen | Company Administrator |

Five vehicles (units 202/203/207/209/214, matching the frontend's earlier
placeholder data), one active vehicle assignment, and a connected
inspection → breakdown → dispatch → work order → damage-report chain on
unit 214 so there's real, relationally-consistent data to exercise
immediately.

## 11. What's explicitly still open

- **The frontend's `AuthProvider` and `types/database.ts` (built in the
  previous phase) assume `role`/`company_id` live directly on
  `user_profiles`.** They now live in `user_company_memberships`. This is a
  real, known inconsistency introduced by this change, not an oversight
  being glossed over — wiring the frontend up to the real schema (fetch the
  caller's memberships, handle the multi-company case even though v1 UI
  only needs one, regenerate `types/database.ts` from the real schema) is
  necessary follow-up before the app can actually log in against this
  database, and is scoped as its own next step rather than folded into this
  one.
- Password reset and session persistence are Supabase Auth built-ins
  (`supabase.auth.resetPasswordForEmail()` /
  `supabase.auth.updateUser({password})`, and the frontend's Supabase
  client is already configured with `persistSession: true` /
  `autoRefreshToken: true`) — no schema work was needed for either, but the
  reset-password *page* itself hasn't been built in the frontend yet.
- Actual invitation emails aren't sent by this schema — `invite_employee`
  returns a raw token for a service-role Edge Function to email; that
  function doesn't exist yet.
- `role_permissions` mirrors `src/lib/permissions/matrix.ts` today by
  manual translation (§ seed migration). Keeping them in sync is a manual
  discipline right now, not an enforced one — a small script generating one
  from the other would remove that risk.
