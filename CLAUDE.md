# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Quick Start Commands

```bash
# Install dependencies
npm install

# Development
npm run dev                      # Start Next.js dev server on http://localhost:3000
npm run dev -- -H 0.0.0.0       # Bind to all interfaces (for Docker or remote access)

# Database
npm run db:generate             # Generate Prisma client
npm run db:migrate              # Create and run new migrations
npm run db:push                 # Push schema to DB without migrations
npm run db:reset                # Drop DB, re-run migrations, run seed
npm run db:seed                 # Run seed script (creates example users)
npm run db:normalize-emails     # One-shot script: re-normalize all existing user emails
npm run db:studio               # Open Prisma Studio UI on http://localhost:5555

# Linting & Formatting
npm run lint                    # Run ESLint
npm run format                  # Auto-format with Prettier
npm run format:check            # Check formatting without changing files

# Testing
npm test                        # Run all tests (vitest, node environment)
npm run test:watch              # Run tests in watch mode

# Build & Production
npm run build                   # Build for production (lints, checks format, migrates, builds)
npm run build:next              # Build Next.js only (skip migrations, lint, format)
npm start                       # Run production server

# Docker
docker compose -f docker/docker-compose.yml up --build          # Start full stack (app on :3000)
APP_PORT=3001 docker compose -f docker/docker-compose.yml up --build  # Use a different host port
docker compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml up --build  # Prod mode (next build + start): no on-demand compiling, no hot reload
docker compose -f docker/docker-compose.yml up postgres mailpit # Infra only (no app container)
docker compose -f docker/docker-compose.yml down -v             # Stop and remove volumes

# Simulated time (for date-dependent testing)
FAKETIME='@2026-01-01 00:00:00' docker compose -f docker/docker-compose.yml -f docker/docker-compose.timemock.yml up --build
```

## Architecture Overview

**Framework**: Next.js 15 with App Router, TypeScript, TailwindCSS (v4), Radix UI
**Backend**: Next.js API Routes
**Database**: PostgreSQL 17 with Prisma ORM (v7.4)
**Auth**: NextAuth.js v5 with Credentials provider
**UI Components**: Shadcn UI + Radix UI primitives
**Testing**: Vitest (node environment)
**Email**: Nodemailer (Mailpit for local dev)
**Deploy**: Vercel (with cron support)

### Project Structure

```
src/
├── app/                          # Next.js App Router (pages & API routes)
│   ├── (public)/                 # Public pages (landing, about, spaces, news, events, policies)
│   │                             #   STATIC/ISR since milestone 25 (P2): see §19
│   │   └── news/[yyyy]/[mm]/[dd]/[slug]/  # Noticia detail. Public URLs are English:
│   │                             #   "/noticias" 308-redirects here (next.config.ts)
│   ├── (gate)/policies/accept/   # "Actualizamos nuestras políticas" gate (milestone 19)
│   ├── (gate)/oauth/authorize/   # OAuth consent screen for the MCP connector (milestone 20)
│   ├── .well-known/              # OAuth metadata (RFC 8414 + RFC 9728) for the MCP connector
│   ├── forms/                    # Public, UNAUTHENTICATED event registration
│   │   ├── [slug]/               # Submit a registration (+ /submitted confirmation)
│   │   └── response/[token]/     # Edit/cancel via one of the participant's edit links
│   │       └── request-link/     # «Pedir un enlace nuevo» (milestone 25, S5)
│   ├── (management)/             # Auth-gated section; its layout.tsx mounts ServerTimeProvider +
│   │                             #   the server-resolved session (moved out of the root layout, §19)
│   │   ├── auth/                 # Sign-in, sign-up, password reset, magic-link
│   │   ├── user/                 # Logged-in user pages
│   │   │   ├── dashboard/        # User dashboard with stats
│   │   │   ├── spaces/[slug]/    # Reservation booking UI (dynamic; resolves Space by slug)
│   │   │   ├── events/           # Events the user can see/register for
│   │   │   ├── calendar/         # Calendario de actividades del usuario (milestone 32, §22)
│   │   │   └── settings/         # Sectioned settings (milestone 17): profile/ identity/
│   │   │                         #   security/ account/ — /user/settings redirects to profile
│   │   ├── admin/                # Admin-only section (guards by role in middleware)
│   │   │   ├── dashboard/        # Admin overview
│   │   │   ├── reservations/     # Admin reservation management
│   │   │   ├── calendar/         # Calendario de actividades, solo lectura (milestone 32, §22)
│   │   │   ├── users/            # User list, search, ban management
│   │   │   ├── checkin/          # Check-in/out system
│   │   │   ├── incidents/        # ⚠️ NOT FUNCTIONAL: the API is a 501 stub, so the
│   │   │   │                     #   page shows an "unavailable" notice. Not in the
│   │   │   │                     #   nav — URL-only. See milestones-10 F1.6
│   │   │   ├── events/           # Event CRUD (+ participants, sessions)
│   │   │   ├── forms/            # Reusable form templates
│   │   │   ├── news/             # Noticias authoring/approval (COMUNICADOR)
│   │   │   ├── reports/          # Usage reports (+ print.css)
│   │   │   ├── audit/            # Audit trail viewer (superadmin)
│   │   │   ├── spaces/           # Superadmin: Space CRUD
│   │   │   ├── resources/        # Superadmin: Resource CRUD
│   │   │   ├── reservation-types/# Superadmin: ReservationType CRUD
│   │   │   ├── site/             # Superadmin: site config
│   │   │   ├── maintenance/      # Superadmin: ventanas de mantenimiento (milestone 22)
│   │   │   ├── themes/           # Superadmin: seasonal landing themes
│   │   │   ├── roles/            # Superadmin: Role CRUD + permission checklist
│   │   │   └── profile-requests/ # Approve/reject DNI & reasonToJoin change requests
│   │   └── banned/               # Fallback page when user is banned
│   │
│   └── api/
│       ├── auth/                 # NextAuth routes + custom endpoints
│       │   ├── [...nextauth]/    # NextAuth handler
│       │   ├── register/         # Registration endpoint
│       │   ├── confirm-email/    # Email verification
│       │   ├── signup/           # Profile completion after email verify
│       │   ├── reset/            # Password reset request
│       │   ├── magic-link/       # Magic-link sign-in
│       │   └── passkey/options/  # Public: WebAuthn sign-in challenge (milestone 17)
│       ├── user/
│       │   ├── profile/          # GET/PUT user profile (PUT: name/lastName/institution only)
│       │   │   └── change-requests/ # Own DNI/reason change requests (create/list/cancel)
│       │   ├── passkeys/         # List/register/rename/delete own passkeys
│       │   ├── assistants/       # List/disconnect own MCP assistants (OAuth grants)
│       │   ├── events/           # GET events for the current user
│       │   └── stats/            # GET user dashboard stats
│       ├── admin/                # reservations, users, stats, incidents, events,
│       │                         #   forms, news, reports, resources, spaces,
│       │                         #   reservation-types, site-config, themes, checkin
│       ├── forms/                # Public form submit/edit/cancel + uploads
│       ├── spaces/ events/ reservation-types/   # Public read endpoints
│       ├── resources/[spaceId]/  # Available resources & calendar for a Space
│       ├── session/              # GET current session (session validation)
│       ├── mcp/                  # MCP endpoint (milestones 20–21): Bearer-token; tools in src/lib/mcp/tools/
│       ├── oauth/                # OAuth 2.1 AS: register (DCR), token, revoke, authorize (consent decision)
│       ├── maintenance/          # Public GET: current/upcoming windows (notice + the middleware gate)
│       ├── cron/
│       │   ├── maintain-reservations/  # Daily 5am UTC (scheduled in vercel.json)
│       │   ├── report-snapshot/  # Monthly, day 1 06:00 UTC (vercel.json): snapshot + retention
│       │   └── sync-holidays/    # Monthly, day 1 07:00 UTC (vercel.json): proposes holidays
│       └── dev/
│           └── server-time/      # GET server time (dev only, checks faketime)
│
├── components/
│   ├── ui/                       # Shadcn UI components (button, form, dialog, etc.)
│   ├── atoms/                    # Small single-purpose components (status-badge, etc.)
│   ├── molecules/                # Composed components (forms, info blocks)
│   ├── organisms/                # Page-level complex components
│   ├── templates/                # Layout wrappers
│   ├── providers/
│   │   ├── session/              # NextAuth SessionProvider
│   │   ├── user/                 # Current-user context
│   │   └── server-time.tsx       # ServerTimeProvider (client-side time sync)
│   └── organisms/layouts/        # user-layout.tsx, admin-layout.tsx, public-layout/
│
├── lib/
│   ├── auth.ts                   # NextAuth config & verifyCaptcha()
│   ├── prisma.ts                 # Singleton Prisma client with PrismaPg adapter
│   ├── clock.ts                  # Server wall clock (now(), nowMs()) — respects libfaketime
│   ├── unix-ms.ts                # Helpers: dateToUnixMs(), unixMsToDate()
│   ├── prisma-auth-bridge.ts     # Prisma extension to convert NextAuth Date ↔ BigInt timestamps
│   ├── ratelimit.ts              # Rate limiting via DB (checkRateLimit())
│   ├── utils.ts                  # General utilities
│   ├── json-bigint.ts            # BigInt serialization helpers
│   │
│   ├── db/                       # Database query helpers (organized by domain)
│   │   ├── users.ts              # User queries: getRegisteredUserByEmail(), getUserByEmailAndPassword(), getUsersWithPagination()
│   │   ├── reservations.ts       # Reservation logic: createReservation(), approveReservation(), getReservationsByUser()
│   │   ├── resourceCalendar.ts   # Calendar/availability: getUnavailableSlots(), getResourceCalendar()
│   │   ├── adminReservations.ts  # Admin-specific reservation queries
│   │   ├── adminStats.ts         # Admin dashboard metrics
│   │   ├── dashboardStats.ts     # User dashboard metrics
│   │   ├── verificationTokens.ts # Email verification token management
│   │   └── ...
│   │
│   ├── email/
│   │   ├── confirmation.ts       # Email confirmation template & send logic
│   │   ├── reset.ts              # Password reset email
│   │   ├── identity/             # Email validation (Gmail dot rules, MX checks)
│   │   └── identity-server/      # Server-side email normalization
│   │
│   ├── schemas/
│   │   └── auth.ts               # Zod schemas for auth inputs (registerSchema, signInSchema, etc.)
│   │
│   ├── constants/
│   ├── admin/                    # Admin utilities (timezone, timeline calculations)
│   └── utils/
│       ├── string.ts
│       └── date.ts
│
├── types/
│   ├── prisma.ts                 # Type definitions mirroring Prisma enums (keep in sync with schema)
│   ├── navigation/               # Navigation types for typed links
│   └── admin/                    # Admin-specific types
│
└── assets/
    └── policies/<key>/<version>.mdx  # One IMMUTABLE file per policy version (milestone 19)
```

### Database Model Overview

**Auth Models** (NextAuth-compatible via PrismaAdapter):

- `User`: Email, passwordHash, emailVerified (BigInt ms)
- `Account`: OAuth provider accounts
- `Session`: JWT sessions
- `VerificationToken`: Email verification tokens

**Core Domain** (custom models):

- `RegisteredUser`: User profile after signup (name, lastName, DNI, institution, role, bans, relationships)
- `Reservation`: Booking record (can be recurring with RRULE)
- `ReservationException`: Overrides for a single occurrence of a recurring reservation
- `ReservationLedger`: Expanded bookings by 15-min bucket (used for capacity/availability checks)
- `CheckIn`: User entry/exit records (linked to reservation)
- `Space`: Reservable space (coworking, lab, auditorium, meeting room) with capacity/exclusive/reservable flags. **Since milestone 24 it also stores _amenities_** (`kind = AMENITY`: kitchen, garden, living room — shown, never reserved, no events, `capacity` nullable); see §18. Spanish public name: «Amenities» / «áreas comunes» — superadmin CRUD at `/admin/spaces`. Booking UI is the single dynamic route `/user/spaces/[slug]` (resolves the Space by its editable `slug`; 404s if missing or not reservable) — there are no per-space hardcoded folders. The user sidebar's space links are built from `getReservableSpaces()` in the user layout and passed to `ManagementLayout` (`spaceNav`), so a renamed/added space stays in sync automatically.
- `Resource`: Physical equipment inventory (superadmin CRUD at `/admin/resources`)
- `ReservationType`: Catalog of reservation/event types (was the `event_types` Postgres enum). `code` is the stable identifier stored on `Event.eventType` / `Reservation.eventType` (text FK, `ON UPDATE CASCADE`, delete restricted while in use); `name` is the display name. Superadmin CRUD at `/admin/reservation-types`; public read at `GET /api/reservation-types`. Migration `20260706110000` seeded MEETING/WORKSHOP/CONFERENCE/OTHER and recreated the SQL functions with `text` params.
- `Role`: RBAC role (milestone 9) — `key`, `name`, `permissions String[]`, `isSystem` (protected from edit/delete), `isSuperadmin` (implicit all-permissions). `RegisteredUser.roleId` FKs here with `onDelete: Restrict`, so an in-use role can't be deleted. Superadmin CRUD at `/admin/roles`.
- `Ban`: User suspension record (time-bounded)
- `ProfileChangeRequest`: a user's request to change their **DNI** or **reasonToJoin** (milestone 17) — those fields are never edited directly by anyone; see §14 below.
- `PasskeyCredential` (→ `User`) + `WebAuthnChallenge`: WebAuthn passkeys and their single-use challenges (milestone 17).
- `OAuthClient`, `OAuthGrant` (→ `User`), `OAuthAuthorizationCode`, `OAuthToken`: the MCP
  connector's OAuth server (milestone 20, see §16). `Reservation.origin` (`WEB`/`ASSISTANT`)
  marks reservations requested by an assistant.
- `MaintenanceWindow`: a maintenance window (title, markdown reason, mode, areas, optional start/end, `endedAt`); never deleted, kept as history (milestone 22, §17).
- `PolicyAcceptance` (→ `User`): append-only evidence that an account accepted one version of one policy (milestone 19, see §15). A trigger rejects every `UPDATE`.

**Features** (expanding):

- `Organization`, `Team`, `OrgMembership`, `TeamMember`: Group management
- `Event`: Admin-run workshops/classes booked on a resource with a weekly cadence. Each
  event owns its reservations (`reservableType=EVENT`, `reservableId=event.id`) and an
  optional custom form.
- `Form`, `FormField`: a form's structure (name, description, fields à la Google Forms).
  A `Form` is either a reusable **template** (`isTemplate=true`, managed in the admin Forms
  section) or a per-event **instance** (`isTemplate=false`) cloned from a template at bind time.
- `EventForm`: binds a cloned instance `Form` to an event, carrying the public `slug`,
  registration open/close window, and `isPublished` flag (`@@unique` on both `eventId` and
  `formId`; `templateId` records the source template).
- `EventParticipant`: A registration, keyed by **normalized email** per event
  (`@@unique([eventId, email])`), with `displayEmail`, edit links (`EventParticipantEditToken`,
  SHA-256 only — see "Edit links" below) and a nullable `userId` linked if the participant later
  registers.
  A `ParticipantStatus` enum (PENDING/APPROVED/REJECTED/CANCELLED) drives the lifecycle
  (replaced the old `cancelled` boolean); `decisionReason`/`decidedAt` record an admin's
  approve/reject. See "Participant approval" below.
- `Incident`, `IncidentUser`: Incident tracking
- `Proposal`, `ProposalComment`, `ProposalLike`: Suggestions system
- `Inventory`, `PurchaseOrder`: Stock management
- `RateLimit`: DB-backed rate limiting

**Key Fields**:

- Timestamps stored as **BigInt milliseconds** (Unix epoch \* 1000) via dbgenerated `EXTRACT(EPOCH FROM clock_timestamp())::bigint`
- `RegisteredUser.createdAt/updatedAt`, `Reservation.startTime/endTime`, etc. are all BigInt
- NextAuth expects `Date`, so `prisma-auth-bridge.ts` extension converts Date ↔ BigInt for User/Session/VerificationToken

### Complex DB Features

**Reservation System**:

1. Reservations can be one-time or recurring (RRULE-based)
2. `ReservationLedger` table stores 15-min buckets for each reservation occurrence
3. Ledger entries track capacity usage and allow fast availability checks
4. SQL functions in migration `20251019204243_functions_and_triggers`:
   - `create_reservation()`: Creates reservation & populates ledger; rejects if no capacity
   - `approve_reservation()`: Approves a reservation and auto-rejects conflicting pending ones
   - `get_unavailable_slots()`: Returns busy time windows for a resource type
   - `get_user_next_reservations()`: Expands recurring reservations via `generate_series()`
   - `get_actor_size()`: Computes how many users are represented (1 for USER, count of members for TEAM/ORG)
   - `reservation_occurrences(from, to, [type, id, space])` (milestone 25, C3): every occurrence of
     every reservation whose effective start falls in the window, expanded with **the ledger's
     rule** (RRULE step, 1-year cap, `effective_occurrence_window` for exceptions). It reads
     `reservations`, not the ledger — the daily cron prunes past ledger buckets.

**Timestamps**:

- All user-facing times stored as BigInt ms
- Conversions happen at Prisma client layer via `prisma-auth-bridge.ts` (User, Session, VerificationToken only)
- Other tables (Reservation, CheckIn, etc.) read/write BigInt directly
- Client receives times as numbers; ServerTimeProvider syncs client clock with server

### Authentication Flow

1. **Sign-up**: `/auth/signup` → POST `/api/auth/register` → email + password hashed (bcryptjs, 12 rounds)
2. **Email Verification**: GET `/api/auth/confirm-email?token=...` → marks `emailVerified`
   - **Expired link (24 h)**: `resendEmailConfirmationIfExpired()` (`db/verificationTokens.ts`) sends a new one when an unconfirmed account signs in with the right credentials or asks for a reset (without a profile there is no reset). Only if no valid token is left → at most 1 email per account every 24 h (SMTP anti-spam). Never reveal to the client whether it was sent.
   - **No SMTP, no sign-up or reset**: `/api/auth/register` and `POST /api/auth/reset` first call `assertMailerAvailable()` (`src/lib/email/transport.ts`, 503 if the mailer doesn't respond) — before creating the account/token and, on reset, before knowing whether the email exists (it doesn't reveal accounts). If sending fails anyway, the token is deleted (`discard*Token`) so no link nobody received is left behind.
3. **Profile Completion**: POST `/api/auth/signup` → creates `RegisteredUser` (name, DNI, institution, reason)
4. **Sign-In**: POST `/api/auth/signin` → Credentials provider validates email + password, checks `emailVerified`. Rate-limited inside `authorize` (per IP and per normalized email, counted **before** bcrypt) and a missing account still runs a dummy `bcrypt.compare`, so timing doesn't reveal which emails exist (milestone 25, S3); the screen maps `code=rate_limited` to a toast. Or **passkey** (milestone 17): `POST /api/auth/passkey/options` → browser → `signIn("passkey", …)`, a second `Credentials` provider whose `authorize` verifies the WebAuthn assertion (`src/lib/passkeys/server.ts`); same `jwt()` pipeline after that
5. **Session**: NextAuth JWT strategy (7-day expiration); ban status **and pending policies** (`policiesPending`, milestone 19) checked in `jwt()` callback
6. **Role-based (RBAC)** — ⚠️ **roles are DATA, not an enum** (milestone 9). A role is a row in `roles` (`prisma/models/roles.prisma`); `RegisteredUser.roleId` replaced the old `UserRole` enum column, and **NULL means the base tier**. The permission _catalog_ stays code-defined in `src/lib/rbac.ts` (`PERMISSIONS`, `hasPermission()`, `isAdminRole()`) because each string maps to a real call site; _which_ of those a role carries is `Role.permissions`, edited by a superadmin at `/admin/roles` (`roles:manage`). Full rationale: `docs/design/03-auth-and-permissions.md`.
   - **Protected rows**: `Role.isSystem` blocks rename/delete/re-scope (403) — seeded on `USER` and `SUPERADMIN`. `Role.isSuperadmin` makes `hasPermission()` return true for _everything_, including permissions added in a later deploy; it can never be set from the UI (`createRole` hardcodes both flags false). Seeded roles: USER / ADMIN / SUPERADMIN / COMUNICADOR, with the exact permission sets they had pre-migration. COMUNICADOR is an admin-panel role scoped to authoring Noticias (`news:manage`) — it cannot approve its own posts.
   - **Middleware** (fast path, no DB): the JWT carries the _resolved_ permission list (`token.permissions` + `token.isSuperadmin`), not a role name. `/admin` needs `admin:access`; `ADMIN_PATH_PERMISSIONS` in `src/middleware.ts` additionally gates `/admin/spaces`, `/admin/resources`, `/admin/reservation-types`, `/admin/site`, `/admin/themes`, `/admin/roles`, `/admin/audit`, `/admin/maintenance` and `/admin/profile-requests` on their own permission. Keep that table, this list, and `configNavigation`'s per-child `permission` in sync.
   - **API routes**: `requirePermission()` (`src/lib/api-auth.ts`) checks the permissions on the session `auth()` returns and answers 401/403. Authoritative: `auth()` runs the `jwt()` callback on **every** call (verified in `@auth/core`), which re-reads the profile and role from the DB in that same request — so no second role read (milestone 25, DB1). Only the cookie the **middleware** reads can lag. The lookups `jwt()` makes are wrapped in React `cache()`, so the 2–4 `auth()` calls of one server render share them (DB2); keep new per-request reads in `jwt()` cached the same way.
   - **Pages/layouts**: `requirePagePermission()` (`src/lib/page-auth.ts`, same session check). **Every `/admin` page must call it or sit under a section `layout.tsx` that does** — `src/lib/admin-page-guards.test.ts` enforces it (only the dashboard is exempt). Until 2026-11-17 events/forms/reservations/users/reports had no page guard and `/admin/events/[id]/participants` server-rendered registrations to any `admin:access` role. Events are guarded per page, not by a layout, because `/admin/events/checkin` needs `events:checkin` instead; the admin/user layouts resolve the set and pass it into `UserProvider`, so client components call `hasPermission(user, "…")` on the user object directly (both `Session` and `CurrentUser` structurally _are_ a `PermissionSet`).
   - **Role cache**: `src/lib/db/roles.ts` keeps a module-scoped snapshot (30 s TTL) invalidated by every role write. Call `invalidateRoleCache()` if you add a new write path. It is the seam for a future Vercel Global Config provider (see `docs/OPEN_QUESTIONS.md`).
   - Assigning a role to a user is `users:roles:manage` (`PATCH /api/admin/users/[id]` takes `roleId`; never your own). _Defining_ what a role can do is `roles:manage` — a deliberate split. Seed superadmins: `sa1`/`sa2@lanube.local`.
   - ⚠️ The `jwt()` callback takes only `{ token }` — it deliberately ignores NextAuth's `trigger`/`session` arguments and recomputes `signedUp`/`banned`/`role`/`permissions` from the DB on every call. That is what makes a client-side `useSession().update({...})` unable to forge session state; don't "fix" it by merging the client-supplied session.

**Special Cases**:

- Users banned mid-session: ban `endTime` becomes new session expiration (forces re-auth at ban end)
- `displayEmail`: Preserves user's original email input (before normalization) for display

### Email Handling

- **Identity/normalization**: `src/lib/email/identity/` applies Gmail dot-stripping rules (user+tag@gmail.com → usertag@gmail.com), plus optional MX validation
- **Identity Server**: `src/lib/email/identity-server/` is server-side version (deterministic, no MX lookup)
- **Sending**: Nodemailer via SMTP env vars; local dev uses Mailpit (port 1025 SMTP, UI at :8025)
- **Templates**: Confirmation & password reset via `src/lib/email/*.ts`

### Rate Limiting

- Database-backed (RateLimit table with `(key, endpoint)` unique constraint)
- Endpoint-specific windows (configured per route)
- Blocked IPs can be temporarily locked; used for auth endpoints (register, reset, confirm-email)

### Time Handling (Non-Obvious)

1. **Server clock**: `src/lib/clock.ts` returns `new Date()` / `Date.now()`
2. **Under libfaketime** (Docker + timemock overlay): Node process sees faked time
3. **Client time**: Browser sends real time; ServerTimeProvider syncs client to server via `serverNowMs`
   - **Display language is always Spanish**: format with `"es-AR"` (24 h, `hourCycle: "h23"`), never the
     browser locale (`undefined`) — the viewer's _timezone_ is kept, the _language_ is not. `LocalDate*`
     (`molecules/local-date.tsx`) already do this; a bare `toLocaleDateString()` is a bug.
4. **Verification**: `/api/dev/server-time` endpoint (dev-only) lets you verify fake time is working
5. **RRULE expansion**: Calculated in SQL (`generate_series`) using Postgres `now()`; must be in sync

## Key Patterns & Non-Obvious Behavior

### 1. Recurring Reservations via RRULE

- Stored as a single Reservation row with `isRecurring=true` + RRULE string + recurrenceEnd
- Ledger entries created for each 15-min bucket of each occurrence
- Expansion happens in two places: SQL functions (for availability) & client (for UI calendars)
- ReservationException table allows overriding a single occurrence (cancel, reschedule, rescind)
- **Counts are per occurrence** (milestone 25, C3): usage reports, the user and admin dashboards
  and the date-range views of `/admin/reservations` count each occurrence in the period (with its
  exceptions), never a series by its `start_time` (the series start: a weekly booking made months
  ago used to vanish from "this week" and count once in a report). Go through
  `reservation_occurrences()` — `src/lib/db/occurrences.ts`, `adminReports.ts`,
  `adminReservations.ts` — and aggregate with `GROUP BY` in SQL. The pending/rejected counters
  stay per series (a series is approved or rejected as a whole). Reports count reservations only
  from the raw-retention boundary (`coverage.rawFromMs`), so the "not counted in the totals"
  banner is literal; the rest lives in the monthly snapshots.

### 2. Reservation Approval Logic (in SQL)

- New reservations start as PENDING
- Admin approval: `approve_reservation()` in SQL
  - For **exclusive** resources: only one approved reservation allowed; pending conflicts auto-rejected
  - For **non-exclusive** (capacity-based): pending ones rejected if capacity exceeded
- ReservationLedger powers this; queries sum actor_size over time windows

### 3. Email Normalization (No MX Checks in Identity Server)

- Client: validates format, does NOT do MX lookup
- Server (`identity-server.ts`): applies Gmail dot-stripping deterministically, no MX
- Same canonical email must be used for sign-in & registration (normalize on input)

### 4. Cron Job (Vercel)

- `/api/cron/maintain-reservations` scheduled daily at 5am UTC
- Vercel injects `Authorization: Bearer <CRON_SECRET>` automatically
- **Correctness requirement, not just cleanup**: if it misses, recurring reservations stop being materialized forward and conflict checks silently fail

### 5. Events & Custom Forms

- **Events create reservations**: an event creates one weekly-recurring reservation per
  selected weekday via the `create_event_reservation()` SQL function (specific resource,
  status `APPROVED`, `actor_size` = resource capacity so the resource is fully blocked).
- **Forms are templates; events bind instances**: admins build reusable form templates in
  their own section (`/admin/forms`, `db/forms.ts`). Creating/editing an event optionally
  picks a template; binding **clones** the template into an instance `Form` (fresh field ids)
  plus an `EventForm` carrying the registration window. The clone is a snapshot — editing or
  deleting a template never alters a bound event's fields or its participants' answers (answers
  are keyed by field id). On event edit, re-cloning happens only when the template is swapped,
  which is blocked once anyone has registered; otherwise only the window/publish state changes,
  keeping the slug + field ids stable. `deleteEvent` drops the instance `Form` explicitly (the
  event FK doesn't cascade to it).
- **Polymorphic `reservable_id`**: the `reservations.reservable_id → registered_users` FK
  was dropped (migration `20260622000000`) so EVENT reservations can point at an event.
  The Prisma `Reservation.registeredUser` relation is kept (joins on the column; yields
  `null` for non-USER rows). ⚠️ A plain `prisma migrate dev` may propose re-adding this FK —
  **discard that**; the hand-written migration is the source of truth.
- **Calendar display**: `getEventOccurrencesForSpace()` surfaces APPROVED EVENT occurrences
  as named, read-only cards instead of anonymous unavailable blocks (see `resourceCalendar.ts` +
  `WeekCalendar.tsx`). Since milestone 29 the detail dialog shows no status (an event is always
  approved) and links "Ver evento" + "Inscribirse"; an event that is **not public** (draft, paused)
  still blocks the slot but shows as «Reservado para un evento», with no name or links.
- **Event reservations are not managed from `/admin/reservations`.** They are born `APPROVED`
  with the event and are changed with the event tooling (edit, cancel/reschedule sessions).
  Every admin reservation view — the list, the timeline, the per-day counts and the dashboard's
  pending/approved/rejected counters — filters `EXCLUDE_EVENT_RESERVATIONS`
  (`src/lib/db/adminReservations.ts`), and `PATCH /api/admin/reservations/[id]` answers 409 for
  an `EVENT` reservation (and only decides **PENDING** ones: `APPROVED`/`REJECTED`, reject needs
  a reason — milestone 26). A new admin reservation query must include that filter (the SQL ones
  over `reservation_occurrences()` say `r.reservable_type <> 'EVENT'`). Usage reports
  (`adminReports.ts`) still count events on purpose — one per session since milestone 25.
- **Public form flow**: unauthenticated routes under `/forms/[slug]` (submit) and
  `/forms/response/[token]` (edit/cancel); APIs under `/api/forms/*` (rate-limited).
  Participant email uses the same normalization + `displayEmail` rules as registration.
  Public pages show the **event** name + description + image (`EventHero`); the internal
  form name is never exposed (`getPublicForm` returns `eventName/eventDescription/eventImageUrl`).
- **Edit links are hashed and never rotated** (milestone 25, S5; `src/lib/events/edit-token.ts`).
  A `/forms/response/<token>` link is a bearer credential, so the DB keeps only its SHA-256 in
  `event_participant_edit_tokens` (N per registration). Since a link can't be rebuilt from the
  DB, **every email that carries one issues a fresh token** (`freshEditLinkUrl` in
  `src/lib/email/edit-link.ts`, only when the email is really sent) and **older ones keep
  working** — rotating was rejected because it broke the confirmation email's link on every
  session change. All of a registration's links **expire when the event ends**
  (`editLinkExpired`, computed at use; the daily cron prunes them). A dead or expired link
  answers **410** `EDIT_LINK_GONE` and the page shows why, with «Pedir un enlace nuevo»
  (`/forms/response/request-link` → `POST /api/forms/request-link`: captcha, per-IP and
  per-email rate limit, same answer with or without registrations, sending runs in `after()` so
  timing doesn't tell either). Never store or log a raw token; a new email with a link must go
  through `freshEditLinkUrl`.
- **Event image**: `Event.imageUrl`, uploaded via `POST /api/admin/events/upload`
  → `getStorage().upload()`. The reusable `ImageUpload` molecule drives it. **Required**
  at the schema layer (`eventInputSchema`) — same for a Noticia's `coverImageUrl`
  (`newsPostInputSchema`). The DB columns stay nullable for pre-existing rows, so the
  cover-less fallbacks in `EventCover` / `NewsCover` must stay; `eventToFormDefaults`
  maps a null to `""` so editing a legacy row surfaces the validation error.
  `NewsCover`'s fallback is a generated brand cover, **deterministic per slug**
  (`coverPattern()` in `src/lib/news/cover-pattern.ts` — pure, no `Math.random`, so it
  renders identically on server and client). Public news pages: milestone 15.
- **Uploaded covers are never cropped**: `FramedImage` (`molecules/framed-image.tsx`) keeps a
  fixed frame (set by the parent) and draws the whole image `object-contain` over a blurred,
  darkened copy of itself — uploaders reuse Instagram flyers (4:5, 9:16) and `object-cover`
  was cutting off their titles. `NewsCover`, `EventCover`, `EventHero`, the news detail page
  (4:3, `max-h-[70vh]`) and the `ImageUpload` preview all use it; only tiny thumbnails pass
  `fit="cover"`. Don't reintroduce `object-cover` for user-uploaded images. The upload widget
  takes `hint={<CoverImageHint />}`: recommended size **in px** (1920 × 1080, Canva's
  «Presentación») with the ratio in parentheses — uploaders aren't specialists — plus a
  non-blocking toast if the image's long side is < 1080 px.
- **Form picker**: events choose a template via `FormPicker` — a searchable dialog (shadcn
  Command) showing each template as a card with a field-type-chip preview. `listFormTemplates`
  includes a lightweight `fields` summary for the preview. Field-type labels/icons live in
  `src/lib/constants/form-fields.ts` (shared by the picker + form builder).

### Storage abstraction (`src/lib/storage/`)

`getStorage()` returns a `StorageProvider` (`upload`/`remove`). Selection: `STORAGE_PROVIDER`
env (`vercel-blob` | `local`), defaulting to Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set,
else a `local` filesystem provider (writes `public/uploads`, dev only — not serverless-safe).
Add a future S3/custom provider by implementing the interface + registering it in the factory;
no call sites change. Allow new public image hosts in `next.config.ts` (`STORAGE_PUBLIC_HOST`).
A provider also implements `privateKeyOf(url)` (canonical key or `null`; no `..`) — the admin
file proxy uses it to require the participant-uploads prefix of the current environment.

**Participant uploads are untrusted end to end** (milestone 25, S1/S2). The file descriptor
`{ url, name, size, type }` comes back inside the form answers, i.e. from the client:

- The **server** picks the MIME type from the extension (`contentTypeForName`); never store or
  serve `file.type` or the answer's `type`. The admin proxy serves inline only PDF and raster
  images (`isInlineSafe`), everything else as an attachment with `CSP: sandbox` — serving a
  participant's `text/html` on our origin was a stored XSS against admins.
- The upload signs the descriptor (`signUploadedFile`, HMAC with `NEXTAUTH_SECRET`, bound to the
  event); submit/edit accept only signed descriptors or ones already stored on that registration
  (`verifiedAnswerFiles` in `db/participants.ts`). A new path that stores answers must do the same.
- Public upload routes call `participantUploadRateLimit()` **before** touching the DB.

Reusable UI: `CopyField` (molecule) backs `CopyFormUrl` — generic copy-to-clipboard for any
text (box or button variant).

### Event description (markdown)

### Event sessions (per-occurrence cancel / reschedule)

Events stay **weekly-recurring** (one reservation per weekday). Individual sessions are
cancelled/rescheduled as **`ReservationException`s** — the reservation machinery applies them
(`effective_occurrence_window` + `rebuild_reservation_ledger_forward`). A **reason is required**
for event exceptions (business rule; the `reason` column is optional) and it is **per session**
(milestone 44): each `cancel`/`reschedule` in `sessionActions` carries its own `reason`, asked in
its row of the panel (there is no batch `sessionReason` any more). The save still sends **one
email per participant** listing every change with its reason (a reason shared by all changes is
printed once — `batchReasonLayout`). Email HTML escapes user text with `src/lib/email/escape.ts`. The pure occurrence logic
(weekly expansion + exception overlay, drop detection, and the saved-vs-staged merge
`effectiveExceptions`) lives in `src/lib/events/occurrences.ts` (unit-tested).

- **Sessions commit with the event, not on their own.** The `Sesiones` panel
  (`event-sessions.tsx`, **inline in the event form's "Agenda" section** since milestone 14: a
  live summary line + "Gestionar sesiones" → a 10-per-page list; the `?sessions=1` card shortcut
  expands it and scrolls to it) is a **client-side staging UI**: it previews occurrences from the _live form recipe_ (`planEventOccurrences`
  - `expandEventOccurrences`) overlaid with the saved exceptions (`getEventSessionExceptions`,
    passed as `existingExceptions`) and the not-yet-saved `SessionAction[]` held in the form. Editing
    a session only mutates that local array (rows show a **"Sin guardar"** badge; the button shows a
    count). **Nothing persists — and no email is sent — until the event is saved.** So date-range
    edits reflect in the list instantly, without a save round-trip. Actions are keyed by
    **weekday + nominal occurrence date** (not reservation id) so they survive recipe edits.
- On save the form sends `sessionActions` with the `PUT`; `updateEvent` (`opts.sessionActions`)
  resolves each to a reservation by weekday **after** the recurrence diff, writes/clears the
  exception (one per date), rebuilds the ledger, and **collects notifications sent only after the
  transaction commits** (never on a rolled-back edit). `revert` emails a **"restored"** notice.
  Each action must name a **real, upcoming** session (`isUpcomingOccurrence`, the same rule as the
  panel's list) and a reschedule must be same-day on the 15-min grid — otherwise 400 (milestone 26).
- **Editing preserves exceptions:** `updateEvent` diffs weekdays and updates reservations in place
  (no delete+recreate). It throws `EventEditDropWarning` (→ **409** with the dropped sessions) only
  when an edit would **drop** a saved exception (removed weekday / out-of-range date / resource
  change); the event form confirms, then resends `force: true`.
- **Notifications** (`src/lib/email/event-occurrence-update.ts`, kinds cancelled/rescheduled/restored)
  email all non-cancelled participants. **⚠️ Sent synchronously in the request** — fine at current
  scale, but for ~100+ participants move to a background job/queue (Vercel has little background
  capacity). See the `TODO(scale)` at `notifyEventParticipants`.

### Event lifecycle status

`Event.status` is an `EventStatus` enum — **DRAFT / PUBLISHED / PAUSED** (migration
`20260629000000`). **ENDED is derived, never stored** (`eventDisplayStatus()` returns ENDED once
`recurrenceEnd ?? endTime` is in the past). Only PUBLISHED events are public: `getPublicForm` /
`submitForm` / `getUpcomingPublicEvents` gate on `status === PUBLISHED` (+ window/capacity/not-ended).
`EventForm.isPublished` is kept as a mirror of `status === PUBLISHED` (set on save) for the
calendar query. The admin sets status via a Select in the event form (no separate publish
toggle); PAUSED takes a published event down without deleting it. Admin Events + Forms lists
are paginated (`listEvents`/`listFormTemplatesPage`, newest first) via the `Pagination` molecule

- `?page=`; the form picker still loads all templates via `listFormTemplates`.

**Soft delete:** `Event.deletedAt` (migration `20260630000000`). `deleteEvent` is a soft delete —
it sets `deletedAt`, frees the reservations (resource no longer blocked), and keeps the event +
form + participant history. Cancelled events show as **CANCELLED** (derived, highest precedence
in `eventDisplayStatus`) and are excluded from every public surface; editing + saving revives
one (clears `deletedAt`). Delete is triggered from the event edit page (`DeleteEventButton`).

**Admin events list:** filterable by status / resource type / date-range overlap
(`listEvents(filters)` → `buildEventListWhere`; derived ENDED/CANCELLED map to date/`deletedAt`
conditions) via the `EventFilters` bar (wrapped in `Suspense` for `useSearchParams`); pagination
preserves filters. Since milestone 16 it is a **table** (`EventsAdminTable`, one card per row on
phones) — event (thumbnail, ★ if featured, type · space) / dates + weekdays + time / status /
registrations + window / actions — with checkboxes + bulk **Destacar / Quitar destacado /
Cancelar eventos** (`POST /api/admin/events/bulk`), and a "Destacados" tab (`?featured=1`,
unpaginated, in featured order) where the same table is reordered. The shared `DateRangePicker` molecule (shadcn Popover + Calendar
range mode) drives both the event form's date range and the filter bar. Landing cards show the
registration phase (`getUpcomingPublicEvents` returns `registration` + window): open →
"Inscribirme" + closes-on date; upcoming → disabled "Disponible el …"; closed → quiet note.

An event's description is **markdown**, required (min 100 chars), authored with `MarkdownEditor`
(toolbar: heading/bold/italic/quote/code/link + ordered/bullet list, write/preview tabs, and a
"Soporta markdown" badge linking to external Spanish docs) and rendered with `Markdown`
(`molecules/markdown.tsx`) on the public form (`EventHero`). `Markdown` uses react-markdown +
remark-gfm only — raw HTML is **not** parsed (react-markdown escapes it) and URLs are sanitized
by react-markdown's default transform, so admin-authored content is safe to show publicly.

### Participant approval

`Event.requiresApproval` (migration `20260801200000`) toggles per-event whether registrations
are auto-approved (default `false`) or filtered by an admin.

- **Status model:** `EventParticipant.status` is a `ParticipantStatus` enum
  (PENDING/APPROVED/REJECTED/CANCELLED) that **replaced the `cancelled` boolean**. PENDING is
  admin-awaiting; APPROVED is in; REJECTED is admin-declined; CANCELLED is self-cancelled.
- **The one capacity rule:** a participant "holds a spot" (counts toward capacity/cupo) while
  **PENDING or APPROVED** — `SPOT_HOLDING_STATUSES` in `src/lib/constants/participants.ts`, used
  by _every_ count (`getPublicForm`, `submitForm`, `resourceCalendar`, the landing/event cards).
  So for auto events it equals the old `cancelled=false` count; for manual events the cupo caps
  **registrations**, not the final approved headcount. Don't reintroduce ad-hoc status filters —
  reuse `SPOT_HOLDING_STATUSES`.
- **Registration (`submitForm`):** initial status is PENDING when `requiresApproval`, else
  APPROVED. Re-registering a **CANCELLED** row reactivates it (clears the prior decision); a
  **REJECTED** one is refused untouched with the same «Ya estás inscripto» message, so nobody can
  learn who was rejected (`blocksReRegistration()`, milestone 25 S5).
  The confirmation email (`event-registration.ts`) has a manual-approval variant reinforcing
  "inscribirte no garantiza tu lugar"; the public form + submitted screen show the same notice.
- **Admin decisions:** the participants table (`participants-table.tsx`) shows a status column;
  for manual events it adds row checkboxes + a bulk **Aprobar/Rechazar** bar → a confirm dialog
  (lists the selected people, optional shared reason, type-**APROBAR**/**RECHAZAR** to arm).
  `POST /api/admin/events/[id]/participants/decision` → `decideParticipants()` (scoped to the
  event; which statuses each decision takes is `DECISION_SOURCE_STATUSES`: approve takes
  PENDING + **REJECTED**, reject takes PENDING + APPROVED — so approving never re-emails the
  already-approved). The dialog lists only the rows the decision applies to and says how many
  of the selection are skipped. **Emails send after the write commits** via
  `notifyParticipantsDecision` (`event-decision.ts`): approval = "you're in"; rejection = the
  reason if given, else a neutral generic message. Same synchronous fan-out caveat as
  `notifyEventParticipantsBatch` (TODO(scale) at ~100+ recipients).
- **Re-approving a REJECTED participant** (milestone 25, follow-up to S5) is the only way back —
  they can't re-register. It re-occupies a spot, so `decideParticipants` takes the same advisory
  lock as `submitForm`, recounts `SPOT_HOLDING_STATUSES` and applies `reapprovalFits()`
  **all-or-nothing** (user decision): if they don't all fit, 409 and nothing changes; the dialog
  warns before that. The reject dialog warns that rejecting is final unless there's room later.

### Event check-in (milestone 30)

Full design + what was built: `docs/milestones/milestones-30-event-check-in.md`.

- **Optional per event** (`Event.checkInEnabled`, switch in the event form's «Inscripción»). The door
  screen is `/admin/events/[id]/checkin`; the entry point for a reception role is
  `/admin/events/checkin` («Check-in», in the nav's «Eventos» section). Everything needs `events:checkin`, a
  permission **separate from `events:manage`** so a reception role doesn't edit events.
- **A check-in belongs to one session**, keyed by its **nominal** start (`EventCheckIn.occurrenceStart`
  = `occurrenceDateMs`, same key as session actions). `reservationId` has **no FK**: editing an event's
  weekdays deletes reservations and must not delete recorded attendance. Only sessions of today or
  earlier (by day, admin tz) and never a cancelled one. Pure rules in `src/lib/events/checkin.ts`.
- **The screen is one table of people** (milestone 34): session + counter (people, not registrations),
  then one row per **person** — whoever registered and each team member — with one column per field of
  the form's **participant shape** (name, DNI…) and a client-side search over emails and all those
  fields (accent-, case- and dot-insensitive). Other form answers are never shown. A match on one team
  member shows the whole team; the registrant's row has «Todo el equipo (N)». An empty search offers
  «Registrar sin inscripción» with that email.
- **Walk-ins** (`EventParticipant.source = WALK_IN`, a source, not a status): the admin fills the
  event's full form; the person becomes `APPROVED` **without capacity/window checks and without any
  email**, and holds a spot for later sessions (user decisions). Same rule for checking in a
  `PENDING`/`REJECTED`/`CANCELLED` registration: it needs `admit: true` (the UI asks «¿Dejar pasar?»)
  and becomes `APPROVED` — no `decideParticipants`, no email. Undoing a check-in never reverts that.
- Audited on the `Event` entity like `participant.decide`: `participant.checkIn` (with
  `admittedFrom`), `participant.checkInUndo`, `participant.walkIn`.

### Participant field & team registrations (milestone 34)

Full design: `docs/milestones/milestones-34-participant-field-and-group-check-in.md`.

- **Participant shape** = `Form.schema.participant.fields` (JSON, no migration): what is asked of each
  person besides the fixed email (types: short text, DNI, phone, date, single select). Missing = email
  only (older forms). **Whoever registers is implicit**, not a node: the registration email plus
  `answers.__primary` (`PRIMARY_PARTICIPANT_KEY`). Extra people are `kind: "participant"` nodes, alone or
  inside a repeating group; their answer is `{ email, <key>: value }`. The builder picks them as the
  «Participante» type. Every walker of the form tree must handle the third node kind (TypeScript forces
  it: `FormNode = InputNode | GroupNode | ParticipantNode`).
- **People are materialized** in `event_participant_members` (`PRIMARY`/`MEMBER`) by
  `syncRegistrationMembers()` (`src/lib/db/participantMembers.ts`) on submit, edit-by-link and walk-in,
  inside the registration transaction (after the form's advisory lock). Rules: an email is in **one
  active** registration of the event and once per registration (409 with a readable message; the
  whole registration rolls back); removing a person who already checked in is blocked; re-approving a
  REJECTED registration whose member is now elsewhere is refused (all-or-nothing). **Capacity still
  counts registrations** (a team of 5 is one spot) — `SPOT_HOLDING_STATUSES` is unchanged.
- **Check-ins are per person**: `EventCheckIn.memberId` (unique with `occurrenceStart`);
  `participantId` stays for grouping and for «dejar pasar», which admits the whole registration. A
  walk-in team checks in all its people. Reports' attendance reference (`approvedRegistered`) counts
  **people** of approved registrations. No emails go to team members (user decision).

### Calendar subscriptions (milestone 45)

Full design: `docs/milestones/milestones-45-calendar-export.md`.

- ICS feeds people add to Google/Apple/Outlook; **each feed is its own calendar** (own color and
  toggle): «Mis reservas», «Mis eventos» and, with `reservations:manage`, one per space — no
  "whole building" feed (user decision). Content lives in `src/lib/db/calendarFeeds.ts`, the ICS
  writer is the pure `src/lib/calendar/ics.ts` (UTC times, stable UIDs, RFC 7986 `COLOR` with CSS
  names — most clients ignore per-item color, so the calendar is the color).
- **No token table:** links carry an HMAC (`NEXTAUTH_SECRET`) over the person, the feed and
  `RegisteredUser.calendarFeedVersion` (`src/lib/calendar/feed-token.ts`); «Regenerar enlaces» bumps
  the version, `calendarFeedEnabled` turns them all off. Public routes under `/api/calendar/**`
  answer a bare 404 on any failure and re-check admin permissions on every read.
- The registration confirmation email carries a per-registration feed (signed by participant id, read
  only — never the edit link) plus a `.ics` attachment. Settings → «Calendario».

### Event reports (milestone 31)

Full detail: `docs/milestones/milestones-31-event-reports.md`.

- `/admin/reports` has an «Eventos» block for the same period (`GET /api/admin/reports/events`, its own
  endpoint, loaded in parallel); each row opens `/admin/reports/events/[id]` (whole-life report: attendance
  per session, registration curve, choice-answer totals). The monthly snapshot stores it under `events`.
- Sessions are expanded with `expandAllEventOccurrences` (not `reservation_occurrences()`, which lacks the
  nominal start check-ins key on and cancelled sessions); a session counts in the period it **starts**.
  Pure counts in `src/lib/events/report-stats.ts` (tested), loading in `src/lib/db/eventReports.ts`.
- Attendance % = registered check-ins ÷ **currently** approved registrations (no status history), averaged
  over held sessions; walk-ins are reported separately.

### Private events & invitees (milestone 43)

Full design: `docs/milestones/milestones-43-private-events.md`.

- `Event.isPrivate`: a published private event is **not listed anywhere public** (landing, `/events`,
  `/events/[id]` → 404, sitemap, other people's calendars, «Eventos disponibles»); it is reached
  through its form link (`/forms/[slug]`, `noindex`). **One rule:** `PUBLIC_EVENT_WHERE` /
  `isEventPubliclyListed()` (`src/lib/events/visibility.ts`) — a new public read of events uses it,
  never its own `status`/`deletedAt` check. A private event can't be featured (schema refine; bulk
  «Destacar» skips it).
- People registered to a private event still see it in their own calendar (activity calendar checks
  their spot-holding registration); the space calendar shows it as «Reservado para un evento».
- **Invitees** (`event_invitees`, `/admin/events/[id]/invitees`, `events:manage`): optional. With at
  least one, `submitForm` only accepts listed emails (`isInvitedToRegister`, normalized like
  participants); without a list, anyone with the link. The list never restricts a public event.
  Walk-ins at the door are not checked. «Mandar invitaciones» (`…/invitees/send`) emails the form link
  (no edit link), records `invitedAt` per successful send, respects the `event-emails` maintenance
  area, max 200 per call. Audited as `event.inviteesAdd|inviteesRemove|invitationsSend`.

### Event card summary + featured

- `Event.summary` (nullable, ≤200 chars, plain text) is the blurb shown on landing/event cards.
  The markdown `description` is for the detail page only — cards render `summary` (never raw
  markdown; empty → no blurb). Authored via the "Resumen" field in the event form.
- `Event.isFeatured` + `Event.featuredOrder` (migration `20260801100000`) mark events that lead
  the landing "Próximos eventos" section. Featured events sort first (`isFeatured desc`,
  `featuredOrder asc`, then `startTime desc`) and render in a distinct emphasized row (ring +
  "Destacado" star badge) above the normal grid (`EventsSection` splits featured vs rest; the
  `EventCard` `featured` prop drives the emphasis). Set via the "Destacar en el inicio" switch.
- **The featured order is not a form field** (milestone 14): it is set with "Reordenar
  destacados" on the Events list (and "Reordenar destacadas" on News, `news:approve` only) —
  since milestone 16 a link to the list's "Destacados/as" view (`?featured=1&reorder=1`), which
  reorders **in the same table** (no modal) → `POST /api/admin/{events,news}/featured-order`.
  Bulk "Destacar" appends to the end of that order (`setEventsFeatured`/`setNewsPostsFeatured`). Event/news
  updates pass `featuredOrder: undefined`, so saving a form never overwrites that order.

### Landing "Próximos eventos"

`getUpcomingPublicEvents()` (public, auth-free) returns events whose last occurrence hasn't
passed, newest start first. Featured events lead (see above); the section renders right after
the hero on the landing. The landing `EventsSection` (`templates/landing/events/`) renders
them in a dependency-free scroll-snap `EventsCarousel`; the **section returns `null` when
there are none** (no empty placeholder). Cards link to `/forms/[slug]` when registration is
open. The public `/forms` pages (`app/forms/layout.tsx`) use the public site's header and footer
(`PublicLayout`, like `(public)/`) but stay **outside** `(public)` because they read the DB per
request. The form page is two columns from `lg` — the **event** identity (`EventHero` +
`EventMeta`) left, the form in a card right — via `EventFormLayout`; short messages (submitted,
dead link, request-link) use the narrow `FormMessageCard` (`organisms/forms/form-page.tsx`).
Shared event labels (type + weekday) live in `src/lib/constants/events.ts`.

### 6. Prisma Config & Schema

- `prisma/schema.prisma` contains only datasource & generator; models live in `prisma/models/*.prisma` (imported via `include`)
- Business logic lives in DB functions, not application code — search migrations for `CREATE OR REPLACE FUNCTION`
- PrismaPg adapter with connection pooling via `pg.Pool`

### 7. Component Structure

- Pages are Server Components by default; add `"use client"` at the component level when needed
- Forms: react-hook-form + Zod; toasts: Sonner; path alias `@/` → `src/`

### 8. Frontend data-fetching & error conventions

- **Never call `fetch` directly from a component.** Use `apiGet` / `apiSend`
  (`src/lib/api/client.ts`) or the `useApi` hook (`src/hooks/use-api.ts`). They
  carry `ApiError` with the server's `message`, dedupe concurrent GETs, and give
  you `apiErrorMessage(err, fallback)` for the toast. A few raw `fetch` call sites
  remain (the auth forms and the public form, which need captcha/token handling);
  they all now have a `catch` — don't add more without one.
- **Always handle `useApi`'s `error`.** Rendering only `data`/`firstTime` makes
  a failed request look like an empty result set — the empty state then reads as
  "the data is gone." Use the `LoadError` molecule
  (`src/components/molecules/load-error.tsx`) for an inline message + retry;
  every current caller does (milestone-10 F1.2).
- **API routes must use the envelope** (`apiSuccess` / `apiError` / `apiCatch`
  from `src/lib/api/response.ts`) so failures are logged server-side and the
  client never sees internal error text. Every route now has a `try`/`catch`;
  ~11 still hand-roll `NextResponse.json` for their _success_ shape — migrate
  rather than copy them.
- **Error boundaries exist per route group** (`src/app/error.tsx` and one each in
  `(public)/`, `(management)/user/`, `(management)/admin/`, `forms/`, plus
  `global-error.tsx` for a root-layout crash). They share
  `ErrorBoundaryScreen`; note it never renders `error.message`, only the `digest`.

### 9. Styling & accessibility

- **Use the design tokens, not raw palette classes.** `bg-*`/`text-*` literals
  like `bg-green-100` need a `dark:` sibling or they break dark mode. Prefer
  `--background`/`--card`/`--muted-foreground`/`--border` and friends. For status
  chips use `ToneBadge` / `StatusBadge` (`src/components/atoms/status-badge.tsx`),
  which defines every tone for both themes in one place — don't write a new
  status→color `switch`.
- **⚠️ The token contrast ratios are asserted by a test.** `src/lib/contrast.test.ts`
  parses `globals.css` and fails if `--muted-foreground`, `--foreground`, `--ring`,
  `--border` or `--input` drop below AA. If you change a token and that test fails,
  the token is wrong — don't relax the test. (This exists because
  `--muted-foreground` had silently drifted to 3.06:1 across ~220 usages.)
- **Public-site brand pieces (milestone 18, experiment on branch `experimental`).**
  `la-nube-ink` (#0e2a47, public headings in light mode) and `la-nube-night` (#0a1a2e, dark
  bands + footer) live in `@theme`; the `brand` Button variant is the public primary action
  (admin keeps shadcn's neutral `--primary`). Public section headers use `SectionHeading`
  (`templates/landing/shared/section-heading.tsx`) — don't hand-roll the `~/ eyebrow▌` block
  again. Scroll effects are limited to `Reveal` (fade-up once, never in the hero) and
  `ParallaxImage` (content photos only); both no-op under `prefers-reduced-motion`. The hero's
  `AnimatedIsologo` intro plays once per session (`sessionStorage`). Ecosystem numbers live in
  `src/lib/constants/ecosystem-stats.ts` and are shown only on About (`StatsBand`, transparent
  background) — they're the city's figures, not La Nube's, so they stay off the landing. The
  public header pills use `.glass-nav` (`globals.css`): a specular gradient rim + shadow that
  fades in once `ScrollAwareHeader` marks `data-scrolled` — don't swap it for a flat `border`.
- **Never define `--container-*` tokens in `globals.css`.** In Tailwind v4 that namespace
  _is_ the `max-w-*` scale: a leftover `--container-2xl: 1400px` from the v3 bootstrap made
  `max-w-2xl` 1400px site-wide until 2026-10-04. Page width comes from the `Container` atom
  (`max-w-7xl`).
- **`ParticlesLayout` must never wrap `children` in `ParticlesProvider`** (only the canvas):
  in `@tsparticles/react` 4.x it renders `null` until the engine loads in the browser, which
  left every public page server-rendered **empty** (and `notFound()` answering 200) from
  2026-05-23 to 2026-10-04. Client components under it now SSR, so no `window`/`matchMedia`/
  `innerWidth` reads during render — measure in an effect (`useViewportWidth`) or use
  `useMediaQuery` (its server snapshot keeps hydration consistent).
- **Brand-colored text uses `text-la-nube-selected dark:text-la-nube-secondary`.**
  `text-la-nube-primary` measures 3.06:1 on the light background and fails AA at
  body size. It is fine for borders, icons, spinners, gradient stops, and large
  bold text (≥18.66px, where 3:1 is the AA threshold).
- **The auth pages force the light theme** (`auth/layout.tsx`, `forcedTheme="light"`), so their
  missing `dark:` classes don't show. Their primary action is the `brand` Button and it is disabled
  only while submitting — never until the form is valid (it read as broken; milestone 40, F2).

### 10. Navigation

- **Management pages don't hand-roll a back button.** `ManagementLayout` renders
  `ManagementBreadcrumbs` above every page in both shells; the trail comes from
  `managementCrumbs(pathname, userType, spaceNav)` in
  `src/lib/constants/management-crumbs.ts`, so a **new page under `/admin` or `/user`
  gets navigation for free** — there is nothing to opt into. Breadcrumbs rather than a
  bare back link because the section reaches four levels
  (`/admin/events/[id]/participants`), where "back" is ambiguous, and because no sidebar
  item highlights on a detail page, so the trail is also the "where am I".
- **Adding a route means adding its label** to `SEGMENT_LABELS` (or
  `SECTION_LEAF_LABELS` when Spanish gender needs "Nueva" instead of "Nuevo"). A segment
  with no entry is treated as a **dynamic** one and labelled with the action ("Editar"),
  never the raw cuid2 — which is also the fallback if you forget. A grouping prefix with
  no page of its own goes in `NON_NAVIGABLE` so its crumb isn't a dead link
  (`/user/spaces` is the only one today). `management-crumbs.test.ts` covers all of this.
- **Public URLs are English** (`/news`, `/spaces`, `/events`, `/forms`) even though the
  UI copy is Spanish. Renaming one means adding a permanent redirect from the old path in
  `next.config.ts` — shared links live forever (`/services` → `/spaces`,
  `/noticias` → `/news`).
- **The admin sidebar is grouped in sections** (`NavigationItem.section`: Personas, Reservas, Eventos,
  Contenido, Análisis, Sistema): a small heading is printed whenever the section changes, computed from
  the permission-filtered items, so a section with nothing visible disappears. A new admin item needs a
  `section` and its place in the list next to its siblings.
- **The logo is always a link to `/`** — public header (desktop + mobile drawer, also
  on `/forms`), the sign-in card, and both management sidebars. Sign-in additionally has
  an explicit "Volver al inicio", since **signing out lands there** (`signOut({ callbackUrl:
"/auth/signin" })` in `user-profile`) and there may be no history to go back through.

### 11. Audit trail

- **Every admin route that mutates state must write an audit entry.** This is enforced:
  `src/lib/audit/actions.test.ts` walks `src/app/api/admin/**/route.ts` and fails if a
  file exports a `POST`/`PUT`/`PATCH`/`DELETE` without calling `beginAudit`, `emitAudit` or
  `recordAudit`. If a route
  genuinely shouldn't be audited, add it to that test's `AUDIT_EXEMPT` map **with a
  reason** — don't weaken the check.
- **The registry is the single source of truth** (milestone 16, `src/lib/audit/registry.ts`):
  `AUDIT_ENTITIES` (chip label, sentence phrase, `subject` field, and **which fields are audited
  and their type** — `fields.ts`: `text`/`longText`/`bool`/`number`/`enum`/`date`/`dateTime`/
  `monthDay`/`image`/`set`/`items`/`order`, each with its own diff in the panel) and
  `AUDIT_EVENTS` (entity, `kind` create/update/delete/custom, label, verb, `cascaded`).
  `AUDIT_ACTIONS` (`actions.ts`) only names the ids for call sites and is type-checked against
  the registry. Never a free-text action string. Action ids are persisted in
  `audit_logs.action`, so **renaming one orphans existing history**. `registry.test.ts` fails if
  a piece is missing.
- **In routes: `const audit = await beginAudit("Entity", id)` before writing, then
  `await audit.commit(session, AUDIT_ACTIONS.x, { entityId?, reason?, requestId?, extra? })`**
  (`src/lib/audit/emit.ts`). It snapshots the record before/after (`snapshots.ts`, names
  resolved at write time) and stores only the registered fields per `kind` (`pick.ts`): a
  create stores the non-empty "after", a delete the "before", an update **only what changed —
  and nothing at all if nothing audited changed**. `context` comes from the entity's `subject`.
  For `custom` events (decisions, check-in, reorders) use `emitAudit(session, action, {...})`.
  Both never throw — a broken audit pipe must not break the mutation — and fan out through
  `AUDIT_SUBSCRIBERS` (today: the `audit_logs` writer via `recordAuditFromSession`).
- **Adding something auditable** = declare the entity (fields + `subject`) and its loader in
  `SNAPSHOTS`, the event in `AUDIT_EVENTS` + its name in `AUDIT_ACTIONS`, then
  `beginAudit`/`commit` in the route. Don't hand-pick fields in the route.
- **Everything outside "Información del sistema" must be human-readable** (`humanize.ts`).
  Never put only an id in `before`/`after` — record the name alongside (`role` next to
  `roleId`); `*Id`/`*Ids` keys are hidden from the readable diff. Reorder routes record
  `before/after: { order: [{ id, name }] }` via `snapshotOrder()` (`src/lib/db/auditOrder.ts`);
  a new reorderable list needs a loader there.
- **Bulk actions write one entry per record** (milestone 16 `events|news/bulk`), sharing a
  `requestId` — no "bulk" action id.
- **Cascades share a `requestId`.** One admin action can change records the admin never
  touched — approving a reservation auto-rejects conflicting ones inside
  `approve_reservation()`. Those get their own entries, attributed to the _approving
  admin_ (not "system"), all carrying one `requestId` so `/admin/audit` can group them.
  Add new cascading actions to `CASCADED_ACTIONS` so the view de-emphasises them.
- ⚠️ `approve_reservation()` returns `auto_rejected_ids`; read it with `$queryRaw`.
  `$executeRaw` returns a row count and silently discards the result set — that was a
  real bug that made the cascade invisible for months.

### 12. Notification system

- **Pluggable by design** (milestone 13, `src/lib/notifications/`): a call site builds a
  typed `NotificationEvent` (`types.ts`) and calls `notify(event)` — it never talks to a
  channel directly. `notify()` fans out to every `NotificationProvider` in `dispatch.ts`'s
  `PROVIDERS` array (today: `in-app`, `email`); adding SMS/WhatsApp/push is a new provider
  file plus one line there, no call site changes. Like `recordAudit`, `notify()` **never
  throws** — a broken notification pipe must not fail the mutation that triggered it.
- **Renderers are pure functions per channel** (`render/in-app.ts`, `render/email.ts`,
  switched on `event.type`), so they're unit-tested without touching Prisma or nodemailer.
  A renderer returning `null` means "this event type has nothing to say on this channel" —
  used by `event.sessionChanged`'s email renderer, since that event's email is still sent
  by the pre-existing batched sender (see below).
- **In-app channel** writes one `Notification` row per (event, recipient) via
  `src/lib/db/notifications.ts`; the bell UI (`NotificationBell`, in the shared
  `ManagementLayout` header) polls `/api/user/notifications` every 60s (`useApi`'s `refreshIntervalMs`, which pauses while the tab is hidden — milestone 25, P1).
- **`event.sessionChanged` is additive, not a replacement**:
  `notifyEventParticipantsBatch` (`src/lib/email/event-occurrence-update.ts`) keeps its own
  bespoke **one email per participant covering a whole batch of changes** — a per-event
  `notify()` call can't reproduce that batching — and separately calls `notify()` once per
  (participant-with-an-account, change) for the in-app channel only.
- Same synchronous-fan-out trade-off as every other email sender in this codebase (see the
  `TODO(scale)` on `notifyEventParticipantsBatch`): `notify()` dispatches inline, inside the
  triggering request. Fine at current scale; Vercel Queues is the named next step if that
  changes. Full design: `docs/milestones/milestones-13-notifications.md`.

### 13. Mobile layout & form conventions (milestone 14)

Full design + decisions: `docs/milestones/milestones-14-mobile-redesign.md`.

- **Admin lists use `DataTable` (`src/components/ui/data-table.tsx`), never a hand-rolled
  `<Table>`.** Below `md` it renders **one card per row** from each column's
  `meta.mobile` role (`title` | `meta` (default) | `badge` | `actions` | `leading` |
  `hidden`) and `meta.label` (the "Etiqueta: valor" text). Small static lists use
  `useStaticTable(data, columns)`; clickable rows use `onRowClick`. ⚠️ **`data` must keep a
  stable identity between renders** (the array from `useApi`, or `useMemo` if you sort/filter
  it): TanStack resets pagination whenever it gets a new array, which re-renders, which builds
  another new array… — a sort in the render body froze the browser the moment any state changed
  (`MaintenanceManager`, milestone 22; `SpacesManager` and the `/admin/reports` tables had the
  same bug, milestone 25). `useStaticTable` now passes `autoResetPageIndex: false` as a safety
  net; a hand-rolled `useReactTable` without pagination should do the same. Don't add an
  `overflow-x-auto` table "fix" — a wrapper alone still makes a phone scroll sideways.
- **Choosing columns** (milestone 29): `DataTableColumnPicker` + `usePersistedColumnVisibility(key)`
  (`molecules/data-table-column-picker.tsx`) — pass the state to `useReactTable` and put the button in the
  filter bar; the choice is per browser (`localStorage`). A column that identifies the row gets
  `enableHiding: false`. Used by the users and participants tables.
- **Dialogs: `ResponsiveDialog*` (`molecules/responsive-dialog.tsx`)**, same API as
  `ui/dialog` — a centered Dialog from `md`, a bottom Drawer (vaul) below. **Dialog vs page
  rule:** a form stays in a dialog only if it has ≤ ~4 simple fields, fits a phone without
  scrolling and has no rich editors / nested pickers; otherwise it gets its own page (e.g.
  `/admin/themes/new`, `/admin/roles/[id]/edit`).
- **Page forms** use `molecules/form-layout.tsx`: `FormPageLayout` (main column + aside,
  aside sticky on `lg` and stacked **last** on phones), `FormSection` (title + one-line
  description; `tone="danger"` for a "Zona de peligro"), `FormJumpIndex` (lg only),
  `StickySaveBar` (Guardar/Cancelar always reachable; `fixed` to the window bottom, right of the sidebar, with a measured spacer — not `sticky`, which floated mid-page on short forms / wide windows), plus
  `useUnsavedChangesGuard` + `UnsavedChangesDialog` (`hooks/use-unsaved-changes-guard.tsx`:
  `beforeunload` + internal-link interception; call `guard.release()` right before a
  post-save `router.push`). The browser Back button is not intercepted (known limit).
- **No numeric order/priority fields.** Ordering is the shared **"Reordenar" mode**
  (`@dnd-kit`, grip handle at row end, keyboard sensor, explicit Guardar/Cancelar). Since
  milestone 16 admin lists reorder **inside the same `DataTable`**: `useTableReorder(items,
onSave)` + `ReorderBar` (`molecules/table-reorder.tsx`) and `DataTable`'s `reorder` prop
  (hides `actions`/`leading` columns while active). `ReorderList` (`molecules/reorder-list.tsx`)
  remains only for lists inside a form (form builder, space FAQs). Backed by an audited bulk
  endpoint per entity
  (`spaces/reorder`, `reservation-types/reorder`, `themes/reorder` — list order **is** the
  priority, top wins — `events|news/featured-order`). Edits never write the order columns.
- **Bulk actions** (milestone 16, `molecules/bulk-actions.tsx`): `selectionColumn()` +
  `BulkActionBar` + `BulkConfirmDialog` (lists what will be touched) + `useBulkAction(endpoint)`
  against a `POST …/bulk` route (`{ ids, action }` → `{ done, skipped: [{ id, reason }] }`,
  `src/lib/schemas/bulk.ts`). The route re-applies the same per-record permission rules and
  skips with a reason instead of failing the batch. Used by events and news.
- **Yearly windows ("MM-DD", landing themes)** use `AnnualRangePicker`
  (`molecules/annual-range-picker.tsx`): the shadcn range calendar with month-only captions,
  able to cross the year end; helpers in `src/lib/landing-themes/month-day.ts`.
- **Slugs are derived, never typed** (news, spaces): slugified from the title/name on
  create, **stable afterwards**, tucked behind "Editar" / "Avanzado" for the rare manual
  fix; collisions get a numeric suffix server-side (`-2`).
- **KPI tiles** use `StatGrid` / `StatTile` (`molecules/stat-grid.tsx`): 2×2 compact on
  phones, tones with built-in `dark:` variants.
- **Booking calendar** (`organisms/calendar/`): `WeekCalendar` shows 1 / 3 / 5 days by width
  (`calendar-utils.ts`, unit-tested), `DayStrip` on narrow views, tap-a-slot → booking drawer
  on touch (drag-select is mouse-only), opens on the first week/day with a slot still ahead of now (no
  minimum notice since milestone 26). Pure date logic lives in `calendar-utils.ts`; keep it there.
- **El calendario dibuja más de lo que se reserva** (v1.1.1): la grilla va de la apertura a medianoche
  (`DISPLAY_HOURS`, 08–24; el último rótulo se lee «00:00») y lo posterior al cierre se raya como no
  disponible; reservar sigue siendo `BUSINESS_HOURS` (08–19) y un toque/clic después del cierre no hace
  nada. Un evento que termina tarde se ve entero. `getSlotStyle` usa el rango dibujado.
- **Un fin `00:00` es la medianoche que cierra el día** (v1.1.1): en la hora de fin de un evento
  (`TimeSelect isEnd`) y en «Reprogramar» la última opción es «00:00 (medianoche)»; `endTimeToMs()`
  (`lib/events/plan.ts`) la guarda como las 00:00 del día siguiente, y la sesión sigue siendo «del mismo
  día» (el schema compara el último ms). Un evento no puede empezar y terminar a las 00:00.
- **Booking horizon** (milestone 26): users can book from `now` to the end of local day today + 14 (a
  sliding window, not "this week + next"). The one rule is `src/lib/reservations/booking-horizon.ts`;
  the server enforces it in `validateUserReservationWindow` (web + MCP) and `computeFreeWindows`, and
  the calendar drops (doesn't grey) days past it. Roles with **`reservations:extended-horizon`** (milestone 42) get a
  sliding **365-day** horizon instead: a person's horizon always comes from
  `bookingHorizonDaysFor(permissions)` (session on the web, `ctx.permissions` in MCP, the `user`
  object in the calendar) and is passed down as `horizonDays` — never compare against the constants.
  It is meant for management roles (the ones who also schedule events), so the "no user booking past
  the horizon" guarantee is knowingly relaxed for them. Past days stay greyed. Booking hours are
  `BOOKING_OPEN/CLOSE_HOUR` in `booking-window.ts` (08–19); there is no minimum notice.
- **Mobile screenshots:** `node scripts/mobile-shots.mjs <name> [filter]` (Playwright, signs
  in as `u1` / `sa1`) captures every route at phone 390 (light + dark) / tablet 820 /
  desktop 1440 into gitignored `.mobile-shots/<name>/` and prints **OVF** lines for
  page-level horizontal overflow. Run it for any layout change; the agreed baseline is
  `.mobile-shots/baseline/`.
- The management nav drawer is a `Sheet` at `z-[120]` (the sticky header is `z-100`); the
  WhatsApp floating button is hidden under `/admin` and `/user`. A dialog opened **from
  inside** a Sheet must use `<ResponsiveDialogContent aboveSheet>` (`z-[130]`), or it renders
  behind the panel (the reservation-approval confirm did, on phones).
- **Approving a reservation only asks for confirmation when it would auto-reject others**
  (the `preview: true` call returns `autoRejectedIds`); with none, it approves straight away.
  When there are some, `ApprovalConflictsDialog` shows each affected reservation in full —
  requester + contact, every overlapping window, headcount, motive, requested-at, and _why_ it
  would be rejected — from `getApprovalPreview()` (`src/lib/reservations/approval-conflicts.ts`
  for the shared types). Never go back to listing bare ids.

### 14. Account settings, protected profile fields & passkeys (milestone 17)

Full design + decisions: `docs/milestones/milestones-17-account-settings-and-passkeys.md`.

- **`/user/settings` is sectioned, one route per section** (`profile`, `identity`,
  `security`, `account`; `SETTINGS_SECTIONS` in `organisms/settings/settings-nav.tsx`). A new
  section = a route + an entry there + its crumb label.
- **DNI and `reasonToJoin` are never edited directly — by the user or by an admin.** The user
  files a `ProfileChangeRequest`; someone with `users:profile-requests:review` approves or
  rejects it at `/admin/profile-requests` (never their own; reject requires a reason; approval
  writes the field in the same transaction). `updateOwnPersonalInfo` deliberately can't take
  those fields — don't add a path that writes them outside `decideProfileChangeRequest`.
- **Passkeys** use `@simplewebauthn` (not NextAuth's experimental Passkey provider). Policy: a
  passkey is never the only credential (`hasNonPasskeyCredential`), max 10 per account.
  The rpID/origin come from the request's `Host`/`X-Forwarded-*` headers, **not
  `request.url`** (it says `0.0.0.0` under `next dev -H 0.0.0.0`); `WEBAUTHN_RP_ID` /
  `WEBAUTHN_ORIGIN` override. A passkey only works on the domain it was created on.
- Show passkey errors with `passkeyErrorMessage()` — `apiErrorMessage()` drops non-`ApiError`
  messages.
- **Recovery codes** (`src/lib/recovery-codes/`): 10 × 60-bit Crockford codes, SHA-256 at
  rest (high entropy, like reset tokens — not bcrypt), generating requires the current
  password, redeeming (`POST /api/auth/recovery`, captcha + per-IP and per-email rate limits,
  one generic error) consumes the code **and sets a new password** in one transaction.
- Request decisions notify the requester via `notify()` (`profileChange.decided`: bell +
  email). **OAuth, when built, must ask for the password before linking** and lives in
  Seguridad ("Conectar tu cuenta de X").

### 15. Policies & mandatory acceptance (milestone 19)

Full design + what was built: `docs/milestones/milestones-19-policies-and-acceptance.md`
(including the **step-by-step for publishing a new version**).

- **Policy text lives in code, acceptances in the DB.** `src/lib/policies/registry.ts` is the
  single source of truth: each policy has `versions` (in order), each with `effectiveAt`,
  `requiresAcceptance`, `reacceptance` (`required` = substantive change, everyone re-accepts;
  `not-required` = editorial) and the file's `sha256`. Who must accept what is the pure
  `pendingPolicies()` (`pending.ts`, unit-tested) — reuse it, never re-derive the rule.
- **A published version is never edited.** `registry.test.ts` checks every file's hash and that
  the text is **self-contained** (no `import`/`export`/`{…}` — a policy that imported a contact
  email rendered it empty for a month). Changing the text = new file + new entry + its line in
  `POLICY_CONTENT` (`components/organisms/policies/policy-content.tsx`).
- **The gate is the invariant; the sign-up checkbox is UX.** Pending policies block `/user`,
  `/admin` and `/auth/signup` (middleware, after the ban check, before profile completion) **and
  again in the user/admin layouts** via `redirectIfPoliciesPending()` — the middleware reads the
  cookie JWT, which lags until the client hits `/api/auth/session`. The API answers 403
  `code: "POLICIES_PENDING"` from `requireActiveSession()`; `apiGet`/`apiSend` redirect on it.
  Admins and superadmins are gated too; public pages are not.
- **Every `/api/user/**`and`/api/resources/**`route must use`requireActiveSession()`** (or
  `requirePermission()`) — enforced by `src/lib/api-auth.test.ts`. It's the only ban + policy
  check on the API. The accept endpoint is `POST /api/policies/accept` for that reason.
- Leaving the gate refreshes the session (`getSession()`) **before** a full navigation;
  redirecting server-side from the gate would loop on a stale cookie. `next` goes through
  `safeGateNext()` (no open redirect).
- **Reading time + progress pill on policies**: `PolicyDocument` computes `readingMinutes()` from
  the source markdown (`readPolicyMarkdown`) and mounts the same `ReadingProgress` pill as the
  news detail, measuring the `#politica` article. The news detail's text column is
  **left-aligned** (`max-w-3xl`, no `mx-auto`) — centering it left a wide dead margin.
- `prisma/seed.ts` accepts the current policies for the example users; an older local DB will
  send `u1`/`sa1` to the gate once.

### 16. MCP connector & OAuth server (milestone 20)

Full design + what was built: `docs/milestones/milestones-20-mcp-connector.md`.

- **`/api/mcp` is a regular route, not a separate server.** MCP 2026-07-28 is stateless and the
  SDK v2 (`@modelcontextprotocol/server`) builds a fresh `McpServer` per request
  (`createMcpHandler(factory).fetch(request)`), so it runs the same on Vercel (free tier
  included: short JSON requests) and under `next start` on a VPS. 2025-era clients are served
  by the SDK's stateless legacy fallback (one-message SSE).
- **La Nube is its own minimal OAuth 2.1 AS** (`src/lib/oauth/`): authorization code + PKCE
  S256 + rotating refresh, public clients only, registered by DCR or CIMD. Tokens are opaque,
  stored as SHA-256, bound to the `resource` (`<origin>/api/mcp`). Reusing a code or a rotated
  refresh token revokes the whole grant. `redirect_uri` is exact-match (loopback port excepted);
  until `client_id` + `redirect_uri` validate, `/oauth/authorize` shows the error and **never
  redirects**. The CIMD fetch is SSRF-guarded at connect time (`cimd.ts`) — don't replace it
  with a plain `fetch`.
- **Public URLs come from `X-Forwarded-Host`/`Host`** (`src/lib/oauth/origin.ts`, like
  passkeys), `OAUTH_ISSUER` overrides. Behind a VPS proxy, forward those headers.
- **The tools reuse the web's rules because they call the same code**:
  `requestUserReservation` / `cancelUserReservation` (`src/lib/reservations/user-actions.ts`,
  pure checks in `user-rules.ts`). Never call `createReservation()` directly from a new client.
  A `DomainError` becomes a tool result with `isError: true` and the same Spanish message.
- **Account state is a tool error, not a 401** (`src/lib/mcp/auth.ts`): no profile / banned /
  policies pending → every tool returns a readable message with the web link; a 401 would make
  the client loop on OAuth. Only a bad/missing token is a 401 with `WWW-Authenticate`.
- **Who gets which tool is one table**: `TOOL_ACCESS` in `src/lib/mcp/access.ts` (milestone 21)
  — each tool needs its OAuth **scope** (a ceiling the user consented to) **and** any of its
  **permissions** (the same catalog the panel uses, resolved fresh per request). `defineTool()`
  (`src/lib/mcp/tools/shared.ts`) doesn't even register a tool the caller can't use. Adding a
  tool = an entry there + `defineTool` in the right module; `access.test.ts` pins the matrix.
- **Never exposed** (user decision, `FORBIDDEN_PERMISSIONS`, enforced by the test): audit,
  reservation types, space management, contact-info editing, roles, landing themes.
- **Management is read-only**, except news **drafts**: `create/update_news_draft` only write
  `DRAFT` (require `confirmed_by_user: true` after a preview, are audited with
  «Vía: Asistente»), and return the panel link; a human adds the cover and publishes. No tool
  publishes, submits, approves or rejects anything. Contact info, policies and "Quiénes somos"
  are public tools (no scope; they work even for a blocked account). The About text lives in
  `src/lib/about/content.ts`, shared with the page.
- Management scopes (`management:read`, `news:write`) are only offered/stored for accounts with
  matching permissions (`scopesForAccount`); a role change needs a reconnect. Rate limits per
  grant: 60 reads/min, 20 writes/h.
- `/oauth/*` is in the middleware matcher + `requiresSession`; sign-in honors a validated
  `callbackUrl` (`src/lib/signin/callback-url.ts`). Password reset and recovery-code redemption
  revoke every grant (`revokeAllGrantsForUser`). The daily cron prunes expired codes/tokens.
- Users connect/disconnect in Configuración → Seguridad → «Asistentes de IA»; admins see a
  «Vía asistente» chip on the reservation detail.

### 17. Maintenance mode (milestone 22)

Full design, migration runbook and discarded alternatives: `docs/milestones/milestones-22-maintenance-mode.md`.

- **The middleware now also runs for `/api/**`** (`apiGate`in`src/middleware.ts`): without touching any route, it answers 503 `{ code: "MAINTENANCE" }`when a live window blocks the request.`src/lib/maintenance/gate.ts`decides, using the pure rules in`evaluate.ts`. There is no database in the middleware (edge): it reads the windows with a `fetch`to the app's own`GET /api/maintenance?fresh=1`, cached for 15 s, and **fails open**.
- **Fails on the safe side**: global read-only blocks every method that writes except `READ_ONLY_EXEMPT_PREFIXES` (`areas.ts`: sign-in/NextAuth, passkey options, OAuth token, policies, cron, mcp, the maintenance panel itself, the notification bell). **A new route that writes is blocked automatically**; if it must keep working in read-only mode, add it to that list with the reason.
- **Areas** (`MAINTENANCE_AREAS`): defined by route prefixes (`paths`) or `effect: "code"` (`event-emails`: the event email senders call `areEventEmailsSuspended()` and skip sending; the bell keeps working). Adding an area = one entry in the catalog.
- **What is protected inside**, because the middleware can't see it: the `maintain-reservations` cron skips itself under global read-only (idempotent, catches up the next day) and so do the write tools of the MCP connector (`defineTool`; `/api/mcp` is always POST).
- **UI**: `MaintenanceProvider` (root layout) → `MaintenanceBanner` (site, panel, `/forms`) and `AreaMaintenanceNotice` + `useAreaWriteBlock(area)` inside the disabled forms (sign-up, password reset, event registration). A maintenance 503 refreshes the notice immediately (`client.ts`).
- Permission `maintenance:manage`: SUPERADMIN only, outside the connector. Every create/edit/end is audited (`MaintenanceWindow`).
- Server Actions don't go through `/api` (the repo uses none): if any are added, the gate won't see them.
- **Emergency button**: `maintenance_status()`, `maintenance_start(...)`, `maintenance_end(id)` and `maintenance_end_all()` (migration `20261006110000`, recreated by `20261220100000` with `audience`) manage the windows from `psql` without the app. They don't audit. Details in the milestone doc.
- **Audience & the users' reservation pause (milestone 47, v1.4.0)**: `MaintenanceWindow.audience` (role `key`s or `"@none"` = accounts with no role; **empty = everyone**). Only areas with `supportsAudience` (today `user-reservations`, `effect: "code"`) accept one — the middleware can't see the role, so path areas ignore it and the schema rejects it. **A superadmin is never affected** by an audience-capable area (`audienceApplies()` in `evaluate.ts`, one place). The pause is enforced in `requestUserReservation()` (web + MCP share it) via `getUserReservationsBlock()`: reads the DB **without cache and fails closed**; cancelling is never blocked. Any mode other than `NOTICE` suspends. Banner: `MaintenanceBanner` takes `placement` (`public` | `auth` | `management`); «member-only» windows (with an audience, or only audience-capable areas) never show on public pages, show on `/auth/*`, and inside the app only to the audience (`CurrentUser.roleKey`). Pause/resume runbook: `docs/milestones/milestones-47-user-reservations-pause.md`.

### 18. Amenities / common areas (milestone 24)

Full design: `docs/milestones/milestones-24-amenities.md`.

- **One model, `Space.kind` (`SPACE` | `AMENITY`)**, not a second table — they share image, markdown, FAQs,
  order, admin CRUD and audit. An amenity is never reservable/exclusive, never hosts an event, and may have
  **no capacity** (`capacity` is nullable; a `SPACE` always has one). Enforced **in the DB**: `CHECK
spaces_kind_invariants` + triggers `reservations_reject_amenity` / `events_reject_amenity` /
  `spaces_reject_amenity_if_in_use`, mirrored by `spaceInputSchema.superRefine` and `getSpaceCapacity()`.
  The `kind` is chosen at creation (`/admin/spaces/new?kind=amenity`) and **never changed on edit**.
- **`getPublicSpaces()` returns BOTH kinds.** Anything that needs bookable places / event hosts uses
  `getSpacesByKind("SPACE")` or `getReservableSpaces()`; `src/lib/db/spaces-kind.test.ts` fails if
  `getPublicSpaces` shows up in a new file (add it to `ALLOWED` with a reason only if that surface should
  show amenities too).
- Public: the landing's «Nuestros espacios» filters to `SPACE`; `AmenitiesSection` follows it (photo tiles,
  returns `null` when empty). `/spaces` has two blocks (`#amenities`). Admin `/admin/spaces` has
  Espacios / Áreas comunes tabs, each reordered on its own (order compares only within a kind).
- The MCP connector does **not** expose amenities (`list_spaces` = reservable only).

### 19. Cacheable public site (milestone 25, P2)

Full detail: `docs/milestones/milestones-25-performance-security-audit.md` (P2).

- **The root layout must not depend on the request** — no `auth()`, `cookies()`, `headers()`,
  `connection()` or uncached DB reads in `src/app/layout.tsx` or under `src/app/(public)/`
  (`src/lib/cache/public-cache.test.ts` fails otherwise). Before, it did all three and **every**
  page was dynamic. `ServerTimeProvider` and the server-resolved session now live in
  `(management)/layout.tsx`; the public site gets the session in the browser
  (`SessionProvider` without `session` in `(public)/layout.tsx` — `null` would mean "known
  logged out" and never fetch).
- **Public reads go through `src/lib/cache/public-reads.ts`**: `unstable_cache` + tags
  (`PUBLIC_TAGS`: site-config, events, news, spaces, landing-themes) + a
  `PUBLIC_REVALIDATE_SECONDS` (300 s) expiry for what depends on the clock (upcoming events,
  registration phase, scheduled news, the day's theme). BigInt/Date survive via
  `cache/serialize.ts`. A new public read is added there, never called from a page directly
  (the test forbids `@/lib/db/*` value imports in public pages/sections/layout).
- **Every admin write that changes what the public site shows calls
  `revalidatePublic(PUBLIC_TAGS.x)`** right after its audit entry — events, news, spaces, themes,
  site-config, reservation types (type names on event cards), the participant decision, and the
  public register/cancel (the "completo" phase of a card). Enforced for `api/admin/{events,news,
spaces,themes,site-config,reservation-types}` by the same test. Without it the site catches up
  only when the 300 s expire.
- Public pages export `revalidate = 300` (a literal — Next requires it; the test pins it to the
  constant). `/`, `/about`, `/spaces` and the policies are prerendered at build time;
  `/events/[id]` and news details are ISR on first visit (`generateStaticParams` → `[]`); `/news`
  stays dynamic (`searchParams`) but its data comes from the cache. The build needs the DB
  (it already does, for migrations).
- **SEO / share previews (milestone 41): every public page builds its metadata with
  `pageMetadata()`** (`src/lib/seo/metadata.ts`) — never a hand-rolled `openGraph` (Next merges
  metadata shallowly: a page's `openGraph` replaces the layout's whole object, dropping
  `siteName`/`locale`/the default image). Titles go **without** the « · La Nube» suffix (the root
  `title.template` adds it). Pages with their own image pass it (`image:`); the fallback is the
  static brand image `public/og-default.png` (`scripts/og-default.mjs`), **never** the municipal
  seal on its own (since v1.3.1 the brand image carries the seal small, next to «Municipalidad de /
  Concepción del Uruguay»). The municipal seal on the site is `atoms/logos/municipio`: a CSS mask
  over the text color (`municipio-seal.png`, white on transparent), brand blue in light mode and
  `la-nube-secondary` in dark — never a fixed-color image.
  Absolute URLs come from `siteUrl()` (`NEXT_PUBLIC_SITE_URL`, a build-time repo variable),
  never the request. `robots.ts` / `sitemap.ts` live in `src/app/`; a new public page goes into
  `STATIC_PATHS` of the sitemap.
- **The global CSP in `next.config.ts` overrides route headers.** A route that needs its own CSP
  must be excluded from the global rule's `source` (today only the participant-file proxy;
  `src/lib/security-headers.test.ts`).

### 20. VPS deploy (`deploy/`)

Full runbook and decisions: `deploy/README.md`. Migration from Vercel (database + Blob → disk, test through a
tunnel, cut-over and rollback): `deploy/MIGRATION.md`; `lanube-import-vercel` rewrites the Blob URLs in the dump.
Caddy has a loopback-only listener (`127.0.0.1:8080`) because, without `X-Forwarded-For`, `getClientIp()` is `null` and
the rate-limited endpoints reject the request: never test the app by hitting port 3000 directly.

- **Paths** (`deploy/README.md` §«Rutas»; `/etc/lanube/deploy.conf` is read by every script): `APP_DIR=/data/docker`
  (compose + `.env`), `DATA_DIR=/data/volumenes/lanube` (`postgres/`, `uploads/`, `autodeploy/`),
  `BACKUP_DIR=/data/backup/lanube`, `SCRIPT_DIR=/data/script/lanube` (with symlinks in `/usr/local/bin`; also holds
  `offsite.sh` and the Caddy template). These are defaults, configurable when running the bootstrap.
  `compose.yml` mounts the data with **relative** paths (`../volumenes/lanube/…`): `DATA_DIR` must be
  `<APP_DIR>/../volumenes/lanube` (the bootstrap checks it). A new script reads the paths from `deploy.conf`,
  never hardcodes them.
- **Caddy runs on the host, never in Docker**: Docker publishes ports bypassing UFW. The app only binds to
  `127.0.0.1:3000`; Postgres publishes nothing. Don't add public `ports:` to `compose.yml`.
- **Behind Cloudflare**: UFW opens 443 only to Cloudflare's ranges (`update-cloudflare-ips`, weekly timer); Caddy
  requires the Authenticated Origin Pulls client certificate **and** a secret `X-Origin-Token` header that Cloudflare
  adds only in our zone (the IPs and that certificate are shared by all Cloudflare customers: they don't prove the
  request comes from OUR zone). That is what makes `TRUST_CF_CONNECTING_IP=true` safe (§Rate limiting / `request-ip.ts`).
- **Image** (`deploy/Dockerfile`): `runner` (Next standalone, enabled with `NEXT_OUTPUT=standalone`) and `migrator`
  (Prisma CLI). The build needs a migrated Postgres (prerender, §19): CI starts a throwaway one. `NEXT_PUBLIC_*` is baked
  in at build time (a GitHub repo variable, not the server's `.env`). The `.npmrc` (`legacy-peer-deps`) must reach
  `npm ci`: `@tsparticles/react` declares a `workspace:^` peer.
- **Uploaded files on disk**: `STORAGE_PROVIDER=local` + `STORAGE_LOCAL_DIR` (volume) + `STORAGE_ENV_ROOT=prod`
  (there is no `VERCEL_ENV`). Public ones are served by `src/app/uploads/[...key]/route.ts` (raster images only, by
  extension, canonical keys); private ones still go through the admin proxy.
- **Pull deploy** (GitHub doesn't reach the server over SSH: there is no CI key with access): push to `main` →
  `.github/workflows/deploy.yml` builds and pushes the images to GHCR and **moves the `production` tag** →
  `lanube-autodeploy` (timer Mon–Thu 20:00 ART, **never Friday**: the guard is in the script as well as the timer;
  outbound HTTPS only, conditional ETag) sees it and runs `lanube-deploy`: backup, migrate, recreate, healthcheck,
  image rollback (migrations are **not** rolled back: write them backward-compatible). Manual deploy at any time:
  `sudo lanube-autodeploy --now` or `sudo lanube-deploy deploy <sha>` (README «Deploy manual»).
  SSH: `SSH_ALLOW_FROM` (01-bootstrap) limits port 22 by source, and `02-lock-ssh.sh` sets who gets in and how —
  `ADMIN_USER` and `SSH_KEY_USERS` with a key only, `SSH_PASSWORD_USERS` with a password only. It writes a single
  drop-in of its own and touches no other file in `sshd_config.d`.
- **Re-running the bootstrap must not override anyone else's config.** It writes only uniquely named files
  and lets later/admin definitions win: fail2ban `jail.d/00-lanube.conf` (a `.conf`, so any `.local` overrides
  it; fail2ban's last definition wins), apt `52lanube-unattended`, sysctl `60-lanube-hardening.conf` (below any
  `99-*`), UFW rules identified by our exact comments (`lanube-ssh`, `lanube-ssh-allowed`, `cloudflare-443`),
  and the Caddyfile (marked on its first line; a foreign one is backed up first). sshd is the opposite
  (first value wins): `00-lanube-hardening.conf` sorts early on purpose. New provisioning steps follow the same rule.
- **Diagnostics**: `sudo lanube-doctor` (`deploy/scripts/lanube-doctor`, read-only, no secrets) checks containers and
  published ports (via `docker inspect`: with `userland-proxy: false` `ss` doesn't list them), Caddy/certificates, UFW,
  fail2ban, effective SSH and timers. It can run without re-running the bootstrap.
- **Crons**: systemd timers replace them (`deploy/systemd`, same schedules as `vercel.json`). If a cron is added to
  `vercel.json`, add it to `deploy/systemd` and to `lanube-cron`'s list as well.

### 21. Versioning, changelog & build verification (milestone 28)

Full design, legal notes and the release procedure: `docs/milestones/milestones-28-versioning-and-build-verification.md`.

- **Semver; the version lives in `src/lib/changelog/registry.ts`** (`RELEASES`, last entry = `APP_VERSION`), mirrored in
  `package.json`/`package-lock.json` (`registry.test.ts` enforces it). MAJOR = someone must change what they do
  (removed feature/URL, incompatible MCP/API contract); MINOR = something new to use; PATCH = fixes/internal. Each
  version must be the next step (`isNextVersion`), no prereleases.
- **Every change that reaches the server needs a version bump + a changelog entry** (`RELEASES` +
  `src/assets/changelog/<version>.md`, plain markdown written for users, in Spanish). `scripts/check-release.ts`
  (`npm run release:check`, runs in CI before tests) fails if `v<version>` is already tagged and `APP_PATHS` changed
  since; tests and `src/assets/changelog/` don't count. CI creates the `v<version>` tag on publish and never moves one.
  A new root file that changes what runs goes into `APP_PATHS`.
- Public pages: `/changelog` (timeline + «Cómo leer los números» aside) and `/changelog/[version]` (policy-style:
  sticky index via `TableOfContents targetId/selector`, `Markdown headingIds`, `ReadingProgress`), both static
  (`dynamicParams = false`), linked only from the footer (version badge + «Novedades»), never the navbar.
- **Build identity**: `src/lib/build-info.ts` (commit from `APP_COMMIT_SHA` — the Dockerfile's `GIT_SHA` build-arg —
  or `VERCEL_GIT_COMMIT_SHA`), `GET /api/version` (public on purpose; `?files=1` adds the manifest), Next's `buildId`
  = commit, and `release-manifest.json` (SHA-256 of `.next/static`, written by `scripts/release-manifest.mjs` after
  `next build`). The footer links the source at the exact commit (AGPL §13 offer) from code, not site config.
- `npm run release:verify -- <url>` (`scripts/verify-deployment.mjs`) compares a live site against the CI image for
  its commit (provenance attested in CI). It proves client code only — server-only code can't be verified remotely;
  don't claim otherwise.

### 22. Activity calendar & report exports (milestone 32, v1.1.0)

Full design, decisions and verification: `docs/milestones/milestones-32-activity-calendar.md`.

- **Calendario de actividades** (`/admin/calendar` con `reservations:manage`, `/user/calendar`):
  **solo lectura**, vistas día / 3 días / semana / mes, organismo propio
  (`organisms/activity-calendar/`) — `WeekCalendar`/`DayColumn` son para reservar y no se usan.
  Datos por rango visible: `GET /api/{admin,user}/calendar?from&to` →
  `getActivityCalendar()` (`src/lib/db/activityCalendar.ts`) sobre `reservation_occurrences()`.
  Reglas puras en `src/lib/calendar/activity.ts`: rango ≤ 45 días y navegación hasta el fin del
  año próximo (también en el servidor), «Ocupado», cierres y mantenimiento como ítems.
- **⚠️ La vista de usuario nunca expone reservas ajenas**: salen unidas por espacio como
  «Ocupado» (`mergeBusy`), sin id, nombre, motivo ni estado; los eventos no publicados, igual. Un
  campo nuevo en `CalendarItem` con datos de una persona va solo en la rama `admin`.
- **Exportar reportes**: `GET /api/admin/reports/export` (`reports:view`; query en
  `src/lib/reports/export/request.ts`). Los reportes se traducen **una vez** al modelo de
  `model.ts` (`build.ts`, puro) y de ahí salen CSV (`csv.ts`) y Excel (`xlsx.ts`, ExcelJS). Un
  bloque nuevo del reporte en pantalla se exporta agregándolo en `build.ts`, no en cada formato.
- **Gráficos de Excel nativos**: ExcelJS no los escribe; `xlsx-charts.ts` inyecta las partes
  DrawingML en el paquete (orden de elementos del esquema OOXML estricto — Excel declara dañado el
  archivo si no). Las series apuntan a las celdas de su tabla.
- **Cada tabla exportada se describe sola** (cada fila con `Desde`/`Hasta` o su evento) y cada hoja
  tiene nombre propio: es lo que permite juntar exportes en una planilla. No se acepta subir una
  planilla para agregarle hojas (ExcelJS pierde lo que no entiende al reescribirla).
- CSV: RFC 4180, UTF-8 con BOM, valores neutros de idioma, y **todo texto pasa por
  `neutralizeFormula`** (inyección de fórmulas). Varias tablas → .zip.
- Descargas desde el cliente con `apiDownload` (`src/lib/api/client.ts`), nunca un `fetch` suelto.
- `reports/print.css` se carga en el `layout.tsx` de la sección: aplica a `/admin/reports` y al
  reporte de cada evento (clase `admin-report`).

### 23. Reservation title, calmer lists & no-modal details (milestone 35, v1.1.0)

Full design and decisions: `docs/milestones/milestones-35-reservation-title-and-calmer-ui.md`.
**Milestone status at a glance: `docs/milestones/STATUS.md`** — update it whenever a milestone is created or
changes status (`seed` / `promoted` / `done` / `parked` / `dropped`; a `dropped` one carries its reason).

- **A reservation has a `title` (required, ≤ 80) and a description (optional, ≤ 1000) — the description is the
  `reason` column** (not renamed: SQL functions and the ledger read it). Rules in `reservations/user-rules.ts`;
  display name = `title || reason` for rows from before the title. The title is written in the same transaction as
  `create_reservation()` (no SQL signature change). MCP `request_reservation` still works with only `reason`
  (`titleFromDescription`). A new read of reservations must select `title`.
- **The booking form no longer asks for a «tipo de reserva»**; the server defaults it (`preferredTypeCode`). The
  catalog stays for events.
- **Admin dashboard = one section per space** (`templates/admin/admin-space-board.tsx`): this week + next
  (navigable by weeks), days as cards (count, pending, «Se pisan»), click → day Gantt
  (`AdminServiceDayTimeline`, blocks show title + person) → click a block → `ReservationPopover`
  (`organisms/admin/reservation-popover.tsx`, approve/reject inside). No side drawer anywhere; the admin
  needs overlaps in view to decide, so it is **not** a flat list like the user's.
- **Don't open a modal to show a detail.** Details open in a **popover anchored to the card**
  (`OccurrenceDetails`, `ItemPopover`) or **in the row** (`molecules/expandable-list.tsx`: one container with
  dividers, never a card inside a card). Modals are kept for _creating_ from a grid slot and for confirming an
  action with side effects. Reuse `ReservationDecisionActions` for approve/reject in place.
- **The user's dashboard has three sections** — Eventos / Reservas / Reservas pasadas (paginated full history),
  all per occurrence (`db/userActivity.ts`). **The user's activity calendar shows only their reservations and
  published events** — other people's reservations are never queried (no «Ocupado»); admins get **occupancy chips** («Coworking 12/20
  · 2 pend.», `lib/calendar/occupancy.ts`: with «Todos los espacios» **one block per time segment for the whole building** —
  «N reservas / M pend.», no per-space lanes, so it scales with any number of spaces; per-space breakdown is in
  its popover. With one space selected: per-space segments, a lone reservation stays a card) in the
  time views, **per-day counts** in the month view, and Eventos/Pendientes/Aprobadas filters. A space is a lane
  only while occupied — spaces are configurable and can be many, so never one fixed column per space.
- **Calendar cards: title (+ space) only, top-aligned** (`flex flex-col items-start justify-start` — a `<button>`
  centers vertically by default). Colors are the status; `occurrence-style.ts` is the single source for the space
  calendar's cards and its `CalendarLegend`. Exact time lives in the detail.

### 24. Documentación de usuario (`/docs`)

**La documentación es parte del producto** (en la interfaz se llama «Documentación», nunca «Manual»; los identificadores de código `manual/MANUAL` se quedaron). Vive en el propio sitio (`/docs`, estático, enlazado desde el pie) y
explica el sistema a quien lo usa (sección «Cuenta» y «Usar La Nube»), y a gestión, en español, con capturas y diagramas.

- **Regla: toda funcionalidad nueva o cambiada actualiza su página del manual en la misma sesión** — igual que el
  changelog (§21) — y la fecha `updated` de esa página en el registro. Una función sin explicar en el manual no está
  terminada. Si la pantalla cambió, se regeneran las capturas (abajo); si no existe página donde encaje, se crea.
- **Acceso por permisos (protegido en el servidor)**: una página de la sección de gestión declara `requires: [permisos]` en el registro (cualquiera alcanza; la misma tabla de permisos del panel). **No se genera en el build**: `app/docs/gestion/[page]` es dinámica, lee la sesión (`canCurrentUserViewPage`, `lib/manual/private.ts`) y solo si hay permiso lee y envía el markdown; si no, dibuja `DocsLocked` y el texto ni se abre. Sus capturas **no están en `public/`**: viven en `src/assets/manual/private/img` y las sirve `app/docs/gestion/img/[name]` (404 igual para todo lo demás: sin sesión, sin permiso o no citada; `private, no-store`). En el markdown se citan como `/docs/gestion/img/<id>.png`; `shots.mjs` decide la carpeta con `PRIVATE_SHOTS` — **una captura que también cita una página pública (la guía de reservas y su PDF) queda pública**. Una página con `requires` **solo puede citar** imágenes privadas o públicas, nunca poner texto sensible en una página pública (`registry.test.ts` lo vigila). El índice, el inicio y «Anterior/Siguiente» además ocultan en el navegador lo que no corresponde (`canViewManualPage`, hooks en `organisms/manual/use-docs-access`; es comodidad, la protección es la del servidor); la sección entera desaparece si no queda ninguna. **Una página = una función = un permiso**: si una explicación mezcla funciones con permisos distintos, se parte en páginas. Van con `noindex` y fuera del sitemap. Lo que **no** protege: los títulos y resúmenes (están en el registro, que viaja al navegador) — no poner nada reservado ahí.
- **Pestañas** (una explicación por opción: Claude / ChatGPT, Google / Apple…): `:::tabs` / `::tab Nombre` / `:::`, cada marcador en su línea **con línea en blanco alrededor** (si no, Prettier los pega a la lista anterior); sin títulos dentro. Agregar un asistente nuevo = agregar un `::tab` en `cuenta/asistentes-de-ia.md`. Las parte `splitManualBlocks` (`lib/manual/text.ts`) y las dibuja `DocsTabs`.
- **Registro** `src/lib/manual/registry.ts` (`MANUAL`: secciones → páginas con `slug`, título, resumen, `file`, `updated`,
  `pdf` opcional). El texto de cada página es `src/assets/manual/<sección>/<página>.md` (markdown común, voseo, sin
  jerga; el público no es técnico; las secciones son `## Título` —«En esta página» lista los `##`— y las subsecciones `###`). Las páginas se dibujan con `Markdown` (`size="reading" headingIds zoomImages`; las imágenes se abren en un visor con zoom, `ZoomImage`) en `organisms/manual/docs-article.tsx`, que usan
  `app/docs/[section]/[page]/page.tsx`: **estáticas** (`generateStaticParams`, `dynamicParams = false`,
  **sin** `export const revalidate`) y por eso sujetas a `public-cache.test.ts`. **Tiene su propio shell** (`app/docs/layout.tsx`: barra fina, índice fijo a la izquierda, todo el ancho para el texto, «En esta página» desde `xl`), **fuera** de `(public)`: no usa el encabezado flotante, el pie, las partículas ni `Container` — es para leer, no para presentar La Nube; el botón de WhatsApp tampoco aparece. Una página nueva entra sola al
  sitemap. `registry.test.ts` falla si un archivo no está registrado (o al revés), si una imagen/diagrama/PDF citado no
  existe o si un enlace interno no llega a una página.
- **Capturas reproducibles** (nunca a mano): `scripts/manual/demo-data.mjs` + `demo-content.mjs` arman un escenario
  ficticio (personas `@ejemplo.com.ar`, reservas, eventos, noticias…) **solo en una base local descartable** (se niegan
  si `DATABASE_URL` no es localhost) usando las rutas reales de la app; `shots.mjs [filtro]` saca las capturas
  (`public/manual/img/<id>.png`) con marcas numeradas que se citan en el texto («1. …», «2. …»); `diagrams.mjs` hace los
  SVG (`public/manual/diagrams`). Si movés una marca, revisá la lista numerada del texto. Entorno aislado: otro Postgres
  (puerto propio), `NEXT_DIST_DIR` y puerto distintos, para no pisar el `npm run dev` de nadie.
- **Guías en PDF**: una página puede ofrecer su PDF (`pdf` en el registro). `scripts/manual/build-pdf.mjs <slug>` lo arma
  desde el markdown (pandoc + Chromium) y se versiona en `public/manual/pdf/`. Hay que regenerarlo cada vez que cambie
  el texto o las capturas de esa guía. Su primera línea tras el `# Título` es una línea en cursiva (portada).
- **Registro formal e institucional** (propio de un servicio estatal): se trata de «usted» o en forma impersonal («Seleccione…», «Debe consignarse…»), nunca voseo; el texto de la interfaz que se cita (botones, avisos) se transcribe tal cual. Vale también para los textos del shell de `/docs` y para la guía en PDF (regenerarla).
- **Dicho con precisión**: el manual afirma solo lo que el sistema hace hoy (verificado en código o en pantalla). Si el
  comportamiento tiene una arista (p. ej. un rechazo automático no lleva motivo), se dice, no se disimula.

## Testing & Seeding

**Vitest Configuration** (`vitest.config.ts`):

- Node environment (no jsdom)
- Includes all `*.test.ts` files under `src/`
- Alias `@/` set to `./src`

**Example Tests**:

- `src/lib/email/identity/identity.test.ts`: Email normalization logic
- `src/lib/admin/admin-timezone.test.ts`: Timezone calculations
- `src/lib/admin/admin-timeline.test.ts`: Timeline/availability logic

**Database Seeding** (`prisma/seed.ts`):

- Creates 30 regular users (u1-u30@lanube.local) + 10 admins (a1-a10@lanube.local)
- Password: `123123123` (local dev only)
- Hashed with bcryptjs (12 rounds)
- Marks all as `emailVerified` (skips email confirm flow)
- Run via `npm run db:seed` or auto-run in `docker compose up migrate`

## Environment & Deploy

**Local Development**:

- `.env` file (example in `env.example`)
- Database: Postgres 17 (Docker or local)
- Email: Mailpit SMTP (Docker)
- Optional: Libfaketime for simulated dates

**Vercel Deploy**:

- Build command: `npm run build` (lint + format check + migrate + next build)
- Env vars: DATABASE*URL, NEXTAUTH_SECRET, NEXTAUTH_URL, SMTP*\_, TURNSTILE\_\_, CRON_SECRET
- Database must be reachable from Vercel runners (migrations run at build time)
- Preview deployments can use separate DB or shared (must handle concurrent migrations)

**Docker Stack** (`docker/docker-compose.yml`):

- **postgres**: Custom image (Dockerfile.postgres) with optional libfaketime
- **app**: Next.js dev server, source mounted, node_modules in volume
- **migrate**: One-shot Prisma migrate + seed
- **mailpit**: SMTP server + web UI
- Health checks ensure correct startup order

## Coding Conventions

- **Imports**: Use absolute imports (`@/...`) via tsconfig paths
- **Unused variables**: Prefix with `_` (ESLint rule configured)
- **Database IDs**: CUID2 via `@paralleldrive/cuid2` (not UUID)
- **Timestamps**: Always BigInt ms in DB; convert at boundaries with `unixMsToDate()` / `dateToUnixMs()`

## Useful Debug/Development Tips

1. **Check fake time**: `curl http://localhost:3000/api/dev/server-time | jq` (dev only)
2. **Inspect emails**: Mailpit UI at http://localhost:8025
3. **Prisma Studio**: `npm run db:studio`
4. **Raw SQL**: `prisma.$queryRaw` / `prisma.$executeRaw` (see `src/lib/db/reservations.ts` for examples)
5. **Attach Node debugger** (Docker): VS Code/Cursor → F5 → "Next.js: attach (Docker, port 9229)"
6. **Log BigInt**: `BigInt(timestamp).toString()` — `JSON.stringify` will throw on BigInt values
7. **After a Prisma schema change** (local Docker): run `npm run db:generate`, then **restart the app container** (`docker restart lanube-app`) — the running dev server caches the old client, so new columns/enums throw `Unknown field …` until it reloads. Vercel builds regenerate the client fresh, so this only affects local dev.
8. **Applying migrations locally**: `npm run db:migrate` (`prisma migrate dev`) **hangs** on this repo — it prompts about re-adding the dropped polymorphic `reservable_id` FK. Use `npx prisma migrate deploy` (a.k.a. `npm run db:migrate:deploy`) to apply pending migrations non-interactively; the build (`npm run build`) already uses `migrate deploy`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:

- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
