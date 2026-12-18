# ProcureFlow API

ProcureFlow is a NestJS capstone backend for a purchase request and approval workflow. It uses in-memory storage (`Map` in services), JWT authentication, role-based authorization, request lifecycle rules, WebSocket notifications, and an AI-assisted request analysis endpoint with a safe fallback.

## Stack

- NestJS 12 (ESM, Node platform)
- TypeScript
- class-validator / class-transformer (global `ValidationPipe`)
- Passport JWT + bcrypt
- @nestjs/throttler
- Socket.IO gateway (`@nestjs/websockets`)
- sharp (supplier logo processing)
- Swagger (`@nestjs/swagger`) at `/api/docs`
- Vitest

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env` with real values (never commit secrets).

## Run

```bash
# development
npm run start:dev

# production build/run
npm run build
npm run start:prod
```

API base URL: `http://localhost:3000` (default).  
Swagger docs: `http://localhost:3000/api/docs`.

## Environment variables

See `.env.example`.

- `PORT` - HTTP port (default `3000`)
- `CORS_ORIGIN` - allowed browser origin
- `JWT_SECRET` / `JWT_EXPIRES_IN` - JWT signing config
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` - optional admin seed on startup
- `THROTTLE_TTL_MS` / `THROTTLE_LIMIT` - global rate limit window/max
- `AI_ENABLED` - enable/disable AI analysis (`true`/`false`)
- `AI_BASE_URL` - OpenAI-compatible base URL (default OpenAI)
- `AI_API_KEY` - provider API key (secret)
- `AI_MODEL` - model name
- `AI_TIMEOUT_MS` - AI request timeout; fallback is used on timeout/error

## Response format

Global interceptor wraps successful JSON responses:

```json
{ "success": true, "data": "...", "requestId": "..." }
```

`204 No Content` responses remain empty.

Global exception filter returns errors as:

```json
{
  "success": false,
  "statusCode": 400,
  "error": "Bad Request",
  "message": "...",
  "path": "/requests",
  "requestId": "...",
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

## Roles and access (high level)

Roles: `admin`, `manager`, `procurement_officer`, `employee`.

- Public: `POST /auth/register`, `POST /auth/login`, `GET /` (and Swagger docs route)
- Authenticated: `GET /auth/me`, suppliers read, requests (ownership rules apply)
- Admin only: `/users/*`, supplier create/update/delete/logo upload
- Manager/Admin: approve/reject requests, read purchase orders
- Procurement/Admin: mark ordered/received, create purchase orders
- Manager/Procurement/Admin: `POST /requests/:id/analyze`

Registration always creates an `employee`. Admin can be seeded from env on startup.

## Core workflow

Request status flow:

`DRAFT -> SUBMITTED -> APPROVED -> ORDERED -> RECEIVED`

Rejected path: `SUBMITTED -> REJECTED` (reason required).

Invalid transitions return `409 Conflict`. Ownership/role violations return `403`.

## API testing (manual)

Use `request.http` (VS Code REST Client). It contains captured tokens/ids and cases for:

- auth/register/login and guard checks
- users CRUD (admin)
- suppliers CRUD + logo upload (valid PNG and forged-bytes case)
- request lifecycle (submit/approve/reject/order/receive)
- purchase order creation from approved request
- AI analysis endpoint
- throttling checks

## WebSocket notifications

Socket.IO gateway authenticates the handshake JWT (`auth.token` or `Authorization: Bearer ...`) and joins:

- `role:<role>` room
- `user:<userId>` room

Events:
- `request:awaiting-approval` -> emitted to manager/admin rooms when a request is submitted
- `request:approved` -> emitted only to the request owner's user room when approved

Manual check (two terminals):

```bash
node test-assets/ws-listener.mjs
WS_EMAIL=employee@test.com WS_PASSWORD=password123 node test-assets/ws-listener.mjs
```

Then submit/approve a request via `request.http`.

## AI analysis

`POST /requests/:id/analyze` returns:

```json
{
  "summary": "...",
  "riskLevel": "low|medium|high",
  "flags": ["..."],
  "recommendation": "approve|review|reject",
  "source": "ai|fallback"
}
```

The service sends only request data needed for analysis. It uses a timeout (`AI_TIMEOUT_MS`) and returns a deterministic `fallback` result when AI is disabled, missing credentials, slow, or returns invalid output. AI is advisory only and does not change request status.

## Security

- **AuthN:** JWT bearer tokens (`JWT_SECRET`, expiry via `JWT_EXPIRES_IN`); protected by default via global `JwtAuthGuard`, with explicit `@Public()` opt-out.
- **AuthZ:** global `RolesGuard` + `@Roles()` metadata for RBAC.
- **Passwords:** bcrypt hashing; login uses a dummy hash compare path to reduce timing differences for unknown emails.
- **Validation:** global `ValidationPipe` with `whitelist`, `forbidNonWhitelisted`, and `transform`.
- **Transport/security headers:** `helmet()` enabled; CORS restricted by `CORS_ORIGIN`.
- **Rate limiting:** global throttler plus stricter limits on auth register/login endpoints.
- **Uploads:** multer file-size limit + MIME/type checks + magic-byte validation; images resized/re-encoded with sharp to WebP (corrupt/invalid image -> 422).
- **Errors/logging:** consistent error shape via global filter; request-id middleware logs method/path/status/duration and propagates `x-request-id`.
- **Secrets:** `.env` is ignored; `.env.example` contains placeholders only. Rotate any exposed keys immediately.
- **Known limitation:** in-memory storage is non-persistent and not multi-instance safe.

## Tests

```bash
npm test
npm run test:e2e
```

Current automated tests are focused unit tests (guards, uploads, notifications, AI service behavior). Manual end-to-end checks are in `request.http`.
