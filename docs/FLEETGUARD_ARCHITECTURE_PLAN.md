# FleetGuard — Architecture & Implementation Plan (v1)

Status: **Planning only — no application code yet.**
Scope: Mobile-first fleet inspection, maintenance, damage accountability, and roadside
dispatch system for a street-sweeping company. Built single-tenant-first, but every
data model and access rule is designed as if a second company signs up tomorrow.

Legend used throughout: **⚠️ Expensive-to-change-later** marks a decision that is cheap
to get right now and costly to retrofit.

---

## 1. Application Architecture

**Client:** React + Vite + TypeScript SPA, Tailwind + shadcn/ui for UI, mobile-first
responsive layout, installable PWA, later wrapped by Capacitor for iOS/Android stores.

**Backend:** Supabase — Postgres (data + Row Level Security), Supabase Auth
(identity), Supabase Storage (media), Supabase Realtime (live updates), and Supabase
Edge Functions for anything that must not run with client-level trust (invitations,
role changes, signed URL issuance, future AI calls, notification fan-out).

**Layering inside the client:**

```
Pages (route components)
  → Feature modules (features/*: components, hooks, api, schemas)
    → Service layer (typed wrappers around supabase-js calls)
      → TanStack Query (server-state cache, mutations, realtime sync)
        → Supabase client (auth-scoped, RLS-enforced)
```

The service layer is the seam: pages/components never call `supabase-js` directly.
This is what lets the offline queue, the future AI service, and notification delivery
all be swapped out later without touching UI code.

**Multi-tenancy model:** every operational table carries a non-null `company_id`.
Isolation is enforced at the database layer via Postgres Row Level Security, not by
client-side filtering. The client is never trusted to supply `company_id` — it is
always derived server-side from the authenticated user's profile.

**Privileged operations** (invite a user, change a role, approve a company join
request, issue a signed upload URL, log security-sensitive audit events) run in Edge
Functions using the Supabase service role key. The service role key never ships to
the client.

⚠️ **Expensive-to-change-later:** deferring RLS / `company_id` scoping "until we have
a second customer" is the single most expensive mistake available here — every table,
every query, every Storage path must be tenant-scoped from the first migration.

---

## 2. Folder Structure

Feature-first (vertical-slice), not role-first — a capability like "view an
inspection" is shared across driver/mechanic/supervisor, so organizing by domain
avoids duplicating logic across role folders.

```
src/
  app/
    providers/         # QueryClientProvider, AuthProvider, ThemeProvider, etc.
    router/             # route tree, role guards, lazy-loaded route modules
  pages/                # thin route components; compose features, per role area
    auth/
    driver/
    mechanic/
    dispatch/
    supervisor/
    admin/
  features/
    inspections/
      api/              # supabase queries/mutations for this domain
      components/
      hooks/
      schemas/          # zod schemas (shared by RHF + service layer)
      types/
    mechanical-inspections/
    vehicles/
    maintenance/
    breakdowns/
    dispatch/
    damage/
    users/
    companies/
    invitations/
    notifications/
    audit/
    ai-analysis/        # v1: interfaces + stub only
  components/
    ui/                 # shadcn primitives
    layout/             # AppShell, BottomNav, Sidebar, RoleGuard
    forms/               # FormShell, field wrappers around RHF+Zod+shadcn
    media/               # PhotoCaptureField, MediaViewer
  lib/
    supabase/            # client init, generated DB types
    query/                # queryClient config, query key factories
    offline/              # IndexedDB store, mutation queue, sync engine
    permissions/          # role/capability matrix, can() helper
    realtime/             # typed channel subscription helpers
    utils/
  hooks/                  # cross-cutting hooks (useAuth, useCompany, useOnlineStatus)
  types/                  # generated Supabase types + shared domain types
public/
  manifest.webmanifest
  icons/
supabase/
  migrations/
  functions/              # edge functions (invite-user, approve-user, sign-upload,
                           #   dispatch-notify, analyze-media [stub])
  seed.sql
```

⚠️ Keep this a single app package for v1. Do not split into a monorepo of
per-role apps or a shared-packages workspace until there's a second consumer
(e.g. an admin web app or a second brand) — premature package boundaries slow
everything down for no current benefit.

---

## 3. Database Entity List

All tables below include `company_id uuid not null references companies(id)` unless
noted otherwise, plus `created_at`, `updated_at`.

**Tenancy & identity**
- `companies`
- `company_settings`
- `profiles` (1:1 with `auth.users`; holds `company_id`, `role`, `status`, `full_name`, `phone`)
- `invitations` (email, role, company_id, token, status, expires_at, invited_by)

**Fleet**
- `vehicles` (vin, unit_number, make/model/year, status, odometer)
- `vehicle_assignments` (optional v1: current driver ↔ vehicle for the shift)

**Inspections (driver — visual/operational)**
- `inspection_templates` (versioned, company-scoped or global default)
- `inspection_template_items` (ordered checklist items, item_type, required flag)
- `inspections` (vehicle_id, driver_id, type: pre_trip/post_trip, odometer, gps, status)
- `inspection_items` (per-template-item response: pass/fail/na, notes)
- `inspection_media` (photo/video, storage path, captured_at (client), gps, exif, uploaded_at (server))

**Mechanical inspections (mechanic — separate workflow)**
- `mechanical_inspection_templates` / `mechanical_inspection_template_items`
- `mechanical_inspections` (vehicle_id, mechanic_id, status)
- `mechanical_inspection_items`
- `defects` (raised from either inspection type; severity, status, linked media)

**Maintenance**
- `maintenance_schedules` (vehicle_id or vehicle_type, interval basis: mileage/time)
- `work_orders` (vehicle_id, opened_from: defect/breakdown/schedule, assigned_mechanic_id, status)
- `work_order_items` (labor/parts lines)

**Breakdown & dispatch**
- `breakdown_reports` (driver_id, vehicle_id, location/gps, description, status)
- `breakdown_status_history` (state transitions, actor, timestamp)
- `dispatch_assignments` (breakdown_id, mechanic_id, dispatched_by, status)

**Damage accountability**
- `damage_reports` (vehicle_id, source: inspection/breakdown/manual, reported_by)
- `damage_review` (damage_report_id, reviewer_id, decision, rationale, decided_at)

**Notifications**
- `notifications` (user_id, type, payload jsonb, read_at)
- `notification_preferences` (user_id, channel, type, enabled)

**Audit**
- `audit_logs` (actor_id, actor_role, action, entity_type, entity_id, before jsonb, after jsonb, metadata jsonb) — insert-only

**Future AI (schema only, not wired to real inference in v1)**
- `ai_analysis_results` (media_id, model_name, model_version, analysis_type, result jsonb, confidence, status, reviewed_by, review_status, reviewed_at)

**Future platform**
- `company_memberships` (not built in v1 — see §17) — reserved name/shape only

---

## 4. Major Entity Relationships

```
companies 1──N profiles
companies 1──N vehicles
companies 1──N inspection_templates

vehicles 1──N inspections
vehicles 1──N mechanical_inspections
vehicles 1──N breakdown_reports
vehicles 1──N work_orders
vehicles 1──N damage_reports

inspection_templates 1──N inspection_template_items
inspections 1──N inspection_items ──N:1── inspection_template_items
inspections 1──N inspection_media
inspections 1──N defects (optional origin)

mechanical_inspections 1──N mechanical_inspection_items
mechanical_inspections 1──N defects (optional origin)

defects 1──0/1 work_orders (a defect may spawn a work order)
breakdown_reports 1──0/1 dispatch_assignments ──N:1── profiles (mechanic)
breakdown_reports 1──0/1 work_orders
breakdown_reports 1──N breakdown_status_history

work_orders 1──N work_order_items
work_orders N:1 profiles (assigned_mechanic)

damage_reports N:1 vehicles
damage_reports 0/1:N inspections | breakdown_reports (source, polymorphic-ish via source_type/source_id)
damage_reports 1──N damage_review

inspection_media 1──0/1 ai_analysis_results   (future, unused in v1)

audit_logs N:1 profiles (actor); entity_type/entity_id reference any of the above (not FK-enforced — see below)
notifications N:1 profiles (recipient)
```

`audit_logs.entity_id` is intentionally **not** a hard foreign key (it points at
many different tables) — it's an application-level polymorphic reference, indexed
on `(entity_type, entity_id)`.

**Key routing rule encoded in the schema:** `breakdown_reports` has no direct
`mechanic_id` column — a mechanic can only be linked via `dispatch_assignments`,
which is only insertable by dispatcher/supervisor/admin roles. This is what
structurally enforces "breakdown goes to the office before a mechanic is
dispatched" — a driver-created breakdown report has nowhere to put a mechanic
until dispatch creates the assignment row.

---

## 5. Authentication Flow

1. Supabase Auth issues the session (JWT + refresh token); `auth.users.id` is the
   root identity for everything.
2. A `profiles` row is 1:1 with `auth.users`, created either by the invite-accept
   flow (§6) or a Postgres trigger on `auth.users` insert (for the very first
   company-admin bootstrap account).
3. `profiles` carries `company_id`, `role`, `status` (`invited` / `pending_approval`
   / `active` / `suspended`).
4. On login, the client fetches its own `profiles` row (RLS: a user may always read
   their own profile) and hydrates an `AuthContext` with `{ user, profile, company,
   role }`. All route guards and the `permissions` module read from this context.
5. RLS policies never trust a client-sent `company_id`/`role` — every policy calls a
   `SECURITY DEFINER` SQL helper, e.g. `current_company_id()` / `has_role(role[])`,
   that looks up the caller's own `profiles` row from `auth.uid()`.
6. Offline/PWA: Supabase's local session persistence (refresh token in storage)
   keeps the user "logged in" while offline; writes queue locally (§13) and replay
   once a token refresh + connectivity succeed.

⚠️ **Needs confirmation (§20):** whether drivers authenticate via email/password or
phone/OTP — field workers in a cab may not check email reliably.

---

## 6. Employee Invitation & Approval Flow

**Path A — Admin-initiated invite (primary v1 path):**

1. Company admin fills out invite form (email, name, role) → Edge Function
   `invite-user` (service role) creates an `invitations` row and calls Supabase
   Auth's admin invite API, or sends a branded email via a transactional provider
   with a signed, single-use, expiring token.
2. Invitee opens the link, sets a password → `auth.users` row created →
   `handle_new_user` trigger provisions `profiles` from the matching `invitations`
   row (`company_id`, `role`, `status='active'`) → `invitations.status='accepted'`.
3. Admin can revoke a pending invite (`invitations.status='revoked'`); revoked
   tokens are rejected server-side even if the link is still opened.

**Path B — Self-request join (optional, flagged as an open question in §20):**

1. User signs up with a company join code → `profiles` created with
   `role='unassigned'`, `status='pending_approval'`.
2. Supervisor/admin sees a pending-approval queue → assigns a role and approves
   (`status='active'`) or rejects (`status='rejected'`, account disabled).
3. A `pending_approval` user has **no** operational permissions — RLS grants them
   only read access to their own profile until `status='active'`.

Both paths write an `audit_logs` entry (`action = invite_created / invite_accepted /
approval_granted / approval_rejected`).

---

## 7. Role-Based Permission Model

Roles: `driver`, `mechanic`, `dispatcher`, `supervisor`, `company_admin`, and the
reserved future `super_admin`.

**Two enforcement layers — the DB layer is the actual security boundary; the app
layer is UX only:**

- **Database (source of truth):** RLS policies on every table using
  `current_company_id()` and `has_role(text[])` helpers. Example shape:
  `USING (company_id = current_company_id() AND has_role(array['mechanic']))`.
  Row-owner rules apply where relevant (a driver can only insert inspections for
  themselves; a mechanic can only update work orders assigned to them, unless
  supervisor/admin).
- **Application (UX only):** a declarative capability matrix,
  `lib/permissions/matrix.ts`, mapping `capability → role[]`, consumed via a
  `can(capability)` hook to show/hide/disable UI. This must never be the only
  check — it exists so the UI doesn't offer actions the server will reject anyway.

Representative matrix (abbreviated):

| Capability | Driver | Mechanic | Dispatcher | Supervisor | Admin |
|---|---|---|---|---|---|
| Submit pre/post-trip inspection (own vehicle) | ✅ | – | – | – | – |
| Submit mechanical inspection | – | ✅ | – | view | view |
| File breakdown report | ✅ | – | – | – | – |
| View breakdown queue / dispatch mechanic | – | – | ✅ | ✅ | ✅ |
| Create/update work order | – | ✅ | view | ✅ | ✅ |
| Decide damage review | – | – | – | ✅ | ✅ |
| Invite / approve / deactivate users | – | – | – | – | ✅ |
| Manage inspection templates | – | – | – | – | ✅ |
| View audit log | – | – | – | limited | ✅ |

⚠️ Role changes and invite/approve actions must go through the Edge Function, not a
direct client `UPDATE profiles SET role = …` — even RLS-guarded, keeping that
mutation server-side gives one place to enforce "you cannot promote yourself" and to
guarantee the audit-log write happens atomically with the change.

---

## 8. Route Map

```
/login
/invite/accept/:token
/(join-request)                      # only if Path B is enabled

/                                     # role-based redirect to the right dashboard

/driver
  /driver                            # dashboard: assigned vehicle, quick actions
  /driver/inspections/pre-trip
  /driver/inspections/post-trip
  /driver/inspections/:id
  /driver/breakdown/new
  /driver/breakdown/:id
  /driver/history

/mechanic
  /mechanic                          # dashboard: assigned work orders/dispatches
  /mechanic/inspections/new
  /mechanic/inspections/:id
  /mechanic/work-orders
  /mechanic/work-orders/:id

/dispatch
  /dispatch                          # breakdown queue / status board
  /dispatch/breakdowns/:id
  /dispatch/assignments

/supervisor
  /supervisor                        # fleet overview
  /supervisor/vehicles/:id
  /supervisor/damage-reviews
  /supervisor/damage-reviews/:id
  /supervisor/reports

/admin
  /admin/company
  /admin/users
  /admin/users/invite
  /admin/vehicles
  /admin/inspection-templates
  /admin/audit-log

/settings/profile
/settings/notifications

/offline                             # shown when app is offline and route needs network
*                                    # 404
```

Each top-level segment (`/driver`, `/mechanic`, …) is behind a `RoleGuard` layout
route; a user landing on a segment they don't hold the role for is redirected to
`/`, not shown a broken page.

---

## 9. Page List by Role

**Driver:** Dashboard (assigned vehicle + quick actions), Pre-trip inspection form,
Post-trip inspection form, Inspection history & detail, Report breakdown, Breakdown
status tracker, Profile & notification settings.

**Mechanic:** Dashboard (assigned work orders & dispatches), Mechanical inspection
form, Work order list & detail, Parts/labor entry, Vehicle history lookup.

**Dispatcher / Office Coordinator:** Breakdown queue, Breakdown detail (dispatch a
mechanic), Vehicle status board, Driver/mechanic directory, Notification center.

**Supervisor / Fleet Manager:** Fleet overview dashboard, Vehicle detail (full
history across inspections/work orders/damage), Damage review queue, Inspection
compliance reports, Maintenance schedule overview, Report export.

**Company Administrator:** Company settings, User management (invite / approve /
deactivate / change role), Vehicle CRUD, Inspection template management, Audit log
viewer.

**Super Administrator (future, not built in v1):** Company list & provisioning,
cross-company analytics, platform settings, audited impersonation.

Per the constraint "do not build decorative pages before the architecture is
defined" — this list is the ceiling for v1 scope, not a design-phase wishlist;
several items (e.g. template builder UI, report export) may be deferred to a
seeded/fixed config in v1 and formalized as UI later (see §18, §20).

---

## 10. Reusable Component Hierarchy

```
AppShell
  TopNav / BottomNav (mobile) / Sidebar (desktop)
  RoleGuard
    PageContainer
      Feature components:
        ChecklistForm (schema-driven, from inspection_template)
          ChecklistItem
            ConditionToggle (pass/fail/na)
            NotesField
            PhotoCaptureField ── camera access, client-side compress,
                                  geotag + timestamp capture, offline queue hook
        VehiclePicker / VehicleCard
        StatusBadge
        DataTable (shadcn table + sort/filter — used by work orders, users, vehicles)
        Timeline (audit trail — used on inspection/damage/work-order detail views)
        NotificationBell / NotificationList
        FormShell (React Hook Form + Zod resolver + shadcn Form primitives)

Base primitives: shadcn/ui (Button, Input, Select, Dialog, Sheet, Tabs, Card,
Badge, Table, Form, Toast, Skeleton)
```

`ChecklistForm` is the single component that renders both driver inspections and
mechanic inspections — it's driven entirely by the `inspection_template_items`
rows it's given, so a new checklist question is a data change, not a code change.

---

## 11. State-Management Strategy

- **Server state:** TanStack Query, exclusively, for all Supabase reads/writes.
  No parallel Redux-style store duplicating server data. Query keys are namespaced
  `['company', companyId, entity, ...params]` so a company switch (future) trivially
  invalidates the right cache slice.
- **Realtime:** Supabase Realtime channels feed the Query cache via
  `queryClient.setQueryData` / targeted `invalidateQueries` inside a small
  `useRealtimeChannel(table, filter)` hook — e.g. breakdown status changes, new
  dispatch assignments, new notifications all push live updates instead of polling.
- **Client/UI state:** local component state plus a few Contexts for genuinely
  cross-cutting concerns — `AuthContext` (session/profile/role), `OnlineStatusContext`,
  `ThemeContext`. No general-purpose global store is needed at this scope.
- **Forms:** React Hook Form per form, Zod schema resolver. Zod schemas live in
  `features/*/schemas` and are reused for both client validation and as the shape
  contract for the service-layer function, so the two can't drift apart silently.
- **Offline mutation queue:** a separate, deliberately non-Query store (see §13) —
  it has different lifecycle semantics (persisted, replayed, ordered) than the
  Query cache and mixing them causes subtle bugs.

---

## 12. File-Storage Strategy

- Supabase Storage, **private buckets only** — no public bucket for operational
  media. Buckets: `inspection-media`, `damage-media`, `work-order-media`,
  `company-assets`, `avatars`.
- Path convention enforces tenancy: `{company_id}/{vehicle_id}/{entity_id}/{filename}`.
  Storage policies check the leading `company_id` path segment against
  `current_company_id()`, mirroring the RLS pattern used on tables.
- Access is always via short-lived **signed URLs** minted on demand by an Edge
  Function — never a long-lived public link.
- Client compresses/resizes images before upload (mobile data + upload speed).
  Each media row stores both the **client-reported** capture metadata (timestamp,
  GPS, EXIF) and a **server-received-at** timestamp captured independently — the
  two are compared, not merged, so a spoofed client clock is visible rather than
  silently trusted (ties into §19/constraints).
- Deletion is soft (`deleted_at`) for anything tied to an inspection, work order, or
  damage report — media that might matter to a dispute is never hard-deleted from
  the app layer.

⚠️ Get the `{company_id}/{vehicle_id}/{entity_id}/...` path convention right in the
first migration — changing it later means rewriting every code path that mints a
signed URL and potentially physically moving every existing object.

---

## 13. Offline-Data Strategy

Drivers and mechanics will routinely be in poor-connectivity areas mid-route; an
inspection or breakdown report must be completable with zero signal.

- **Shell caching:** Vite PWA plugin (Workbox) caches the app shell and static
  assets for install-and-launch offline.
- **Local data:** IndexedDB (via Dexie or idb-keyval) holds (a) reference data
  needed offline — the driver's assigned vehicle(s) and the active inspection
  template, (b) in-progress/completed-but-unsynced submissions including photo
  blobs, (c) the mutation queue itself.
- **Sync engine:** a small queue processor replays queued mutations through the
  normal service layer on reconnect (Background Sync API where supported, else a
  reconnect/foreground listener). Every offline-created record carries a
  client-generated **idempotency key** so a retried replay can't create a
  duplicate row server-side.
- **Sync status is visible UI**, not hidden state: each pending record shows
  pending/syncing/synced/failed so a driver knows a submission hasn't actually
  left the device yet.
- Offline caching is scoped to the current user's own data — never caches other
  drivers' or other companies' records on-device.

⚠️ Design the mutation layer (service-layer functions + the hooks that call them)
to be "queue-friendly" from Phase 1 even though the actual offline queue ships in
Phase 4 (§18) — if early components assume a mutation always resolves immediately
online, retrofitting offline support later forces a UI rewrite rather than swapping
an implementation behind an existing seam.

---

## 14. Notification Architecture

- `notifications` (per-user, typed, jsonb payload) + `notification_preferences`
  (per-user, per-channel, per-type opt-in/out).
- Triggers: Postgres triggers or Edge Functions fire on the events that matter
  operationally — breakdown report created → notify dispatch/office; mechanic
  dispatched → notify that mechanic; work order status changes → notify driver and
  supervisor; damage report needs review → notify supervisor.
- **Channels**, behind a single `NotificationDispatcher` interface so a channel can
  be added/swapped without touching the triggering business logic:
  - In-app: Realtime subscription on `notifications`, feeding the bell/list UI.
  - Email: for high-priority alerts (breakdown filed), via an Edge Function.
  - Push: reserved for the Capacitor phase (FCM/APNs); web push is an optional,
    non-blocking v1 add-on (§20).

---

## 15. Audit-Log Architecture

- `audit_logs` is **insert-only** — RLS denies `UPDATE`/`DELETE` to every role,
  including `company_admin`; only a system/service-role process could ever alter it
  (in practice, never).
- Populated two ways: (1) Postgres triggers on sensitive tables (role changes,
  damage review decisions, inspection edits, work order status transitions) so
  capture happens even if something bypasses the app layer; (2) explicit
  Edge-Function logging for auth-adjacent events not visible to a table trigger
  (invite sent, approval granted/denied, suspicious login pattern).
- Each row: `actor_id`, `actor_role`, `action`, `entity_type`, `entity_id`,
  `before`/`after` (jsonb), `metadata` (jsonb — IP, device, GPS where relevant).
- Any record involving photo/GPS/timestamp evidence or a future AI result logs the
  underlying evidence **and** the human reviewer **and** the final decision as
  separate fields — never collapses "AI said X" and "human confirmed X" into one
  fact. This is what makes "don't treat AI/GPS/timestamps/photos as unquestionable
  proof" enforceable after the fact, not just a policy statement.
- Supervisors/admins can filter and export the trail by vehicle/user/date range for
  disputes.

---

## 16. Future AI-Service Architecture (v1: schema + interface only)

Per the constraint, **no real AI damage detection ships in v1.** What v1 does
build, so the later integration is additive rather than a rewrite:

- `ai_analysis_results` table (media_id, model_name, model_version, analysis_type,
  result jsonb, confidence, status, reviewed_by, review_status, reviewed_at) —
  exists and is migrated, but nothing writes to it yet.
- A TypeScript service interface, `AIAnalysisService.analyzeMedia(mediaId):
  Promise<AIAnalysisResult>`, with a stub implementation that returns
  `status: 'not_analyzed'`. Call sites (if any exist at all in v1) code against
  the interface, not a concrete provider.
- A placeholder Edge Function (`analyze-media`) deployed but effectively a no-op —
  this validates the deployment/permissions pipeline now, at zero behavioral risk,
  so plugging in a real model later isn't also a first-time infra exercise.
- No "AI Findings" panel ships in the UI in v1 (avoids building a decorative page
  ahead of the architecture, per the constraint). When it does ship, it renders
  `ai_analysis_results` alongside — never in place of — the human-entered
  inspection/damage record, and every AI result requires an explicit human
  `review_status` before it can influence any accountability decision.

---

## 17. Future Multi-Company SaaS Architecture

- v1 already behaves like a multi-tenant system with one tenant: `company_id` is
  non-null everywhere, every RLS policy is scoped by it, and no code path assumes
  "there is only one company."
- `profiles.company_id` is a **single** FK in v1 (one company per user). If a
  future need arises for a user to belong to multiple companies (e.g. a contract
  mechanic serving two street-sweeping companies), the plan is to introduce a
  `company_memberships (user_id, company_id, role)` join table and have
  `current_company_id()` resolve from an active-membership selection instead of the
  profile FK directly.
- ⚠️ **Isolate this risk now, cheaply:** every RLS policy and service-layer query
  calls `current_company_id()` / `has_role()` helper functions rather than reading
  `profiles.company_id` inline in dozens of places. If multi-membership is ever
  needed, only those helper functions change — not every policy and query that uses
  them. Skipping this indirection is the cheap-now/expensive-later trap for this
  particular future feature.
- Reserved (not built): `super_admin` role, `companies.plan`/`companies.status`
  billing fields, a company switcher / subdomain routing layer, cross-company
  analytics views.
- RLS isolation should be verified with an automated test (seed two companies,
  assert cross-company reads return zero rows) starting in v1 — this is far cheaper
  to write once now than to trust "it'll be fine" until a second real customer is
  onboarded.

---

## 18. Recommended Development Sequence

0. **Foundations** — repo scaffold (Vite/React/TS/Tailwind/shadcn), Supabase
   project + CI, env config, base router/auth shell, design tokens.
1. **Auth & tenancy foundation** — `companies`, `profiles`, `invitations`, base RLS
   helpers (`current_company_id`, `has_role`), login + invite-accept flow, role
   route guards, admin user-management pages.
2. **Vehicles & inspection templates** — vehicle CRUD; seed a fixed v1 checklist
   template rather than building the template-builder UI yet (defer per §20).
3. **Driver inspections (online-only first)** — pre/post-trip flow using
   `ChecklistForm`, photo capture, inspection history/detail. Prove correctness
   online before adding offline complexity on top.
4. **Offline support** — IndexedDB queue, sync engine, PWA service worker, applied
   to the inspection flow built in phase 3.
5. **Mechanic inspections & work orders** — mechanical inspection forms, defect →
   work order linkage.
6. **Breakdown & dispatch** — driver breakdown report → office queue → dispatch to
   mechanic → status tracking; notifications wired in here.
7. **Damage accountability & audit** — `damage_reports`/`damage_review` workflow,
   and a pass to confirm audit-log triggers actually cover phases 1–6, not just new
   work.
8. **Reporting & supervisor dashboards.**
9. **Notification polish** — web push, realtime polish across all flows.
10. **AI schema/interface stubs**, PWA installability polish, Capacitor spike
    (camera/permission parity check on real iOS/Android).
11. **Hardening** — security review, automated RLS/isolation tests, a second dummy
    company created end-to-end to prove tenant isolation before any real second
    customer is onboarded.

RLS and audit logging are called out in phase 1 and re-verified in phase 7
deliberately — retrofitting either across an already-built app is far more
expensive than building every subsequent table against a working pattern.

---

## 19. Security Risks & Prevention Measures

| Risk | Prevention |
|---|---|
| Cross-company data leakage | RLS on every table, `company_id` always server-derived, automated cross-tenant isolation tests |
| Privilege escalation via client-writable role field | Role changes only via an admin-only Edge Function with audit logging; RLS also blocks self-role-update as defense in depth |
| Invite token guessing/replay | Use Supabase's built-in invite/token mechanism (short-lived, single-use) rather than hand-rolled tokens |
| Cross-tenant file access / path traversal in Storage | Storage policies enforce the `company_id` path prefix; signed URLs only, short expiry, no public buckets |
| Spoofed photo/GPS/timestamp treated as proof | Never auto-adjudicate from client metadata; capture server-received-at independently; keep a mandatory human review step; log raw evidence immutably in `audit_logs` |
| Offline queue replay creating duplicate records | Client-generated idempotency key per offline submission, server-side dedupe on that key |
| Bulk data scraping by a compromised low-privilege account | RLS is the primary control; add pagination limits and rate limiting on Edge Functions |
| Service role key exposure | Service role key lives only in Edge Functions/server env, never in client bundle or repo |
| XSS via free-text notes/comments | Rely on React's default escaping; never use `dangerouslySetInnerHTML` on user content |
| Insecure session storage once wrapped by Capacitor | Store tokens in platform secure storage (Keychain/Keystore via Capacitor Preferences plugin), not `localStorage` |
| Supply-chain / dependency compromise | Lockfile pinning, periodic `npm audit`/Dependabot-style review |
| Unauthenticated invite-accept endpoint abuse | Rate limiting; consider a challenge (captcha) if abuse is observed |

---

## 20. Assumptions That Still Need Confirmation

- **Field-worker auth method** — email/password vs. phone/OTP for drivers who may
  not check email reliably from a truck cab.
- **Vehicle assignment model** — does a driver have one assigned vehicle per shift,
  or freely pick from a pool? Affects the vehicle-picker UX and RLS row-ownership
  rules on inspections.
- **Self-signup + approval (Path B, §6)** — is this needed for a single-company v1,
  or is admin-only invite sufficient to start? Affects whether `pending_approval`
  status and its queue are built in v1 or deferred.
- **Inspection template editability** — does v1 need an admin-facing template
  builder, or is a fixed, seeded checklist acceptable initially? Materially affects
  Phase 2 scope.
- **Regulatory / compliance requirements** — any DOT/FMCSA-style inspection record
  or retention requirements specific to street-sweeping fleets that should shape
  required fields or retention periods now rather than after the fact.
- **Push notification requirement for v1** — is web push needed before the
  Capacitor/native phase, or can notifications be in-app + email only until then?
- **Mechanic employment model** — company employees only, or also outside/contract
  shops? Affects how soon the `company_memberships` (multi-company user) design
  from §17 becomes urgent rather than speculative.
- **Offline duration/frequency in practice** — how long and how often are drivers
  genuinely offline on real routes? Shapes how aggressive the sync engine (Phase 4)
  needs to be for v1 versus a later iteration.
- **Reporting/export requirements** — PDF export of inspections, CSV, a specific
  compliance report format for regulators or insurers?
- **Data retention policy** — how long photos/videos and audit records must be
  retained, and any deletion obligations, which affects Storage cost and the soft-
  delete design in §12.
- **Branding/design constraints** beyond shadcn's defaults (the company's own
  colors/logo, if any, for the PWA install icon and theme).
