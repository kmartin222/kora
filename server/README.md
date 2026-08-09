# FleetGuard server

Node.js/Express REST API backed by MongoDB — the backend for the mechanic
readiness inspection system (and the landing point for future features
migrating off Supabase/Postgres per the architecture change). Vehicle
master data and the driver pre-trip flow still live in the existing
Supabase/Postgres project; this service owns exactly the data listed below
and nothing else.

## Architecture

```
React/Vite frontend → API service layer (src/lib/api/*, src/features/*/api/*)
  → Express REST API (src/routes)
  → Auth middleware (src/middleware/auth.js)
  → Business logic/services (src/services)
  → MongoDB models/repositories (src/models, src/repositories)
  → MongoDB Atlas
```

Repositories are behind a small interface (`src/repositories/mongoose/*`
for production, `src/repositories/memory/*` with the same method surface
for tests) — `src/app.js` takes an injected repository set, so the exact
same Express app + business logic is exercised in both.

## Running locally

Requires a MongoDB connection (Atlas, or a local `mongod`) — see
`mongodb-memory-server` if you want an ephemeral local instance for
development and have unrestricted network access to download its binary
(it did not work in the sandboxed environment this was built in; the test
suite uses the in-memory fake repositories instead, see below).

```bash
cp .env.example .env   # fill in MONGODB_URI, JWT_SECRET
npm install
npm run seed            # seeds the mechanic readiness checklist template
npm run dev              # http://localhost:4000
```

The frontend expects `VITE_BACKEND_API_URL` (see the repo root's
`.env.example`) pointed at this server's `/api` base path.

## Testing

```bash
npm test
```

Runs `node:test` against the real Express app wired up with the in-memory
repositories (`src/test/testApp.js`) — real HTTP requests via `supertest`,
real auth middleware, real business logic, no MongoDB required. Includes a
pure unit-test suite for `computeFinalReleaseStatus()` (the three-status
combination rule) with zero dependencies.

## Auth bridge

This API has its own JWT (`POST /api/auth/token`), separate from Supabase
Auth. See the comment at the top of `src/routes/authRoutes.js` for why and
how the frontend bridges an existing Supabase session to it — in short,
this API never calls any Supabase service, but can optionally verify a
Supabase access token's signature (pure JWT cryptography, given
`SUPABASE_JWT_SECRET`) as an anti-forgery check before trusting the
identity the frontend asserts.
