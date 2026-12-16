# Chat Application Backend (Node.js + Express + MongoDB + Socket.IO)

Production-ready real-time chat backend with JWT auth, REST APIs, and Socket.IO messaging.

## Features
- JWT authentication (register/login/logout/me/profile)
- User search and online/offline presence
- One-to-one and group conversations
- Message persistence with pagination (cursor/page)
- Read receipts and message deletion (for me / for everyone)
- Real-time delivery, typing indicators, presence, and conversation updates via Socket.IO
- Security: Helmet, CORS, rate limiting, validation (Zod), centralized error handling
- Ready for Postman testing and Render deployment

## Tech Stack
- Node.js (ES Modules)
- Express.js
- MongoDB + Mongoose
- Socket.IO
- JWT (`jsonwebtoken`) + `bcryptjs`
- Zod validation

## Project Structure
```text
src/
  config/        # env + DB config
  controllers/   # request handlers
  middleware/    # auth, validation, errors, rate limits
  models/        # Mongoose schemas
  routes/        # API routes
  services/      # business logic (shared by REST + Socket.IO)
  sockets/       # socket auth and event handlers
  utils/         # helpers (AppError, jwt, async wrapper)
  app.js         # Express app setup
  server.js      # HTTP + Socket.IO bootstrap
tests/           # Node test suites (mongodb-memory-server)
```

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Copy `.env.example` to `.env` and fill values:

```bash
# Windows PowerShell
Copy-Item .env.example .env
```

Required variables:
- `NODE_ENV` (`development` | `test` | `production`)
- `PORT` (e.g. `5000`; Render sets this automatically)
- `MONGODB_URI` (MongoDB or MongoDB Atlas URI)
- `JWT_SECRET` (long random secret, min 16 chars; use a strong random value in production)
- `JWT_EXPIRES_IN` (e.g. `7d`)
- `CORS_ORIGIN` (comma-separated allowed frontend origins, e.g. `https://your-frontend.onrender.com,https://yourdomain.com`)
- `RATE_LIMIT_WINDOW_MS`
- `RATE_LIMIT_MAX`
- `AUTH_RATE_LIMIT_WINDOW_MS`
- `AUTH_RATE_LIMIT_MAX`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (password-reset emails; see "Password Reset" below)
- `FRONTEND_URL` (public frontend origin used in reset links; defaults to `http://localhost:3000`)
- `PASSWORD_RESET_RATE_LIMIT_WINDOW_MS`, `PASSWORD_RESET_RATE_LIMIT_MAX` (defaults: 15 min / 5)

### 3. Run locally
```bash
# development (Node watch mode)
npm run dev

# production mode
npm start
```

Server default: `http://localhost:5000`

Health check:
- `GET /api/health`

## Scripts
- `npm run dev` - start with Node watch
- `npm start` - start server (production entrypoint)
- `npm test` - run automated tests (`node --test`)
- `npm run check` - syntax check for app entry files

## API Overview
Base URL: `http://localhost:5000/api`

### Auth
- `POST /auth/register` - register
- `POST /auth/login` - login
- `POST /auth/logout` - logout (JWT blacklist, per-process/in-memory)
- `POST /auth/forgot-password` - request a password reset email (generic response for unknown accounts and resend cooldown; safe delivery error when sending fails)
- `POST /auth/reset-password` - reset password with a single-use token (`{ token, password, confirmPassword }`)
- `GET /auth/me` - current user
- `PATCH /auth/me` - update profile
- `GET /auth/users?q=alice&limit=20` - search users

### Password Reset
Flow: `POST /auth/forgot-password { email }` → the server generates a cryptographically secure token (`crypto.randomBytes(32)`), stores only its SHA-256 hash with a 15-minute expiry, and emails `${FRONTEND_URL}/reset-password?token=<token>` via SMTP (nodemailer) → the reset page posts `POST /auth/reset-password` → the new password is bcrypt-hashed by the User model, the token is cleared (single-use), and JWTs issued before the reset are rejected.

Security properties: plain-text tokens/passwords are never stored or logged; forgot-password returns the same generic message whether or not the email is registered; SMTP failures return a safe error and invalidate the undelivered reset token; issuing a new token invalidates the previous one; a 60-second per-account resend cooldown and a strict IP rate limiter (`PASSWORD_RESET_RATE_LIMIT_*`, default 5 per 15 minutes, applied to both reset endpoints) guard against abuse. SMTP acceptance confirms handoff to the provider, not inbox delivery. Configure and verify the sender domain with your provider, publish its SPF/DKIM (and DMARC) records, and check spam/quarantine folders if recipients cannot find messages.

Required SMTP environment variables (never hardcode credentials): `SMTP_HOST`, `SMTP_PORT` (default `587`), `SMTP_SECURE` (`true`/`false`), `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, plus `FRONTEND_URL`.

Local development without SMTP: set `MAIL_CAPTURE_FILE=./dev-mail-capture.jsonl` (non-production only) and reset emails are captured as JSON lines to that file instead of being delivered — use it to copy the reset link locally. In production, always configure real SMTP.

### Conversations
- `GET /conversations` - list my conversations
- `POST /conversations/direct` - create/get one-to-one conversation
- `POST /conversations/group` - create group
- `GET /conversations/:conversationId` - conversation details
- `PATCH /conversations/:conversationId` - update group name/avatar (admin)
- `POST /conversations/:conversationId/members/:memberId` - add group member (admin)
- `DELETE /conversations/:conversationId/members/:memberId` - remove group member (admin)
- `POST /conversations/:conversationId/leave` - leave group

### Messages
- `GET /conversations/:conversationId/messages?limit=20&cursor=<ISO_DATE>` - list messages (paginated)
- `POST /conversations/:conversationId/messages` - send message
- `POST /conversations/:conversationId/read` - mark conversation as read
- `DELETE /messages/:messageId?mode=me|everyone` - delete message

## Postman Testing

### Auth header
For protected endpoints:
```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

### Example requests

#### Register
`POST /api/auth/register`
```json
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "Password123!"
}
```

#### Login
`POST /api/auth/login`
```json
{
  "email": "alice@example.com",
  "password": "Password123!"
}
```

#### Update profile
`PATCH /api/auth/me`
```json
{
  "name": "Alice Updated",
  "bio": "Building cool things",
  "avatarUrl": "https://example.com/avatar.png"
}
```

#### Create direct conversation
`POST /api/conversations/direct`
```json
{
  "participantId": "<OTHER_USER_ID>"
}
```

#### Create group conversation
`POST /api/conversations/group`
```json
{
  "name": "Project Team",
  "participantIds": ["<USER_ID_2>", "<USER_ID_3>"],
  "avatarUrl": ""
}
```

#### Send message (REST)
`POST /api/conversations/<CONVERSATION_ID>/messages`
```json
{
  "text": "Hello from Postman"
}
```

#### List messages (cursor pagination)
`GET /api/conversations/<CONVERSATION_ID>/messages?limit=20&cursor=2026-12-15T10:00:00.000Z`

## Socket.IO Testing

### Connection
- URL: `http://localhost:5000` (local) or your Render service URL (production)
- Auth (recommended): send JWT in Socket.IO auth payload

Client example:
```js
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  auth: { token: "<JWT_TOKEN>" }
});

socket.on("connect", () => console.log("connected", socket.id));
socket.on("socket:error", console.error);
```

You can also pass token as:
- `Authorization: Bearer <token>` handshake header
- `?token=<token>` query param

### Client -> Server events
- `conversation:join` `{ "conversationId": "<id>" }` (ack supported)
- `conversation:leave` `{ "conversationId": "<id>" }` (ack supported)
- `message:send` `{ "conversationId": "<id>", "text": "Hello", "clientMessageId": "optional-client-id" }` (ack supported)
- `typing:start` `{ "conversationId": "<id>" }`
- `typing:stop` `{ "conversationId": "<id>" }`
- `message:read` `{ "conversationId": "<id>" }` (ack supported)

### Server -> Client events
- `socket:ready` `{ userId, socketId }`
- `conversation:joined` / `conversation:left`
- `conversation:error` / `message:error` / `typing:error`
- `message:new` `{ conversationId, message, clientMessageId? }`
- `conversation:updated` `{ conversationId, lastMessage }`
- `typing:start` / `typing:stop` `{ conversationId, user }`
- `message:read` `{ conversationId, userId, readAt, modifiedCount }`
- `message:deleted` `{ messageId, conversationId, mode, message }` (when deleted for everyone)
- `user:presence` `{ userId, isOnline, lastSeen }`

### Socket.IO Postman notes
- Postman supports Socket.IO requests (beta/Socket.IO client). Use the same base URL and pass `auth.token`.
- Join the conversation room before expecting `message:new` events for that conversation.

## Deployment (Render)

### Recommended Render settings (Web Service)
- **Build command:** `npm install`
- **Start command:** `npm start`
- **Health check path:** `/api/health`
- **Runtime:** Node (uses `package.json` `engines.node >= 18`)

### Environment variables (Render Dashboard)
Set these in Render (do not commit secrets):
- `NODE_ENV=production`
- `PORT` (Render injects this automatically; the app reads `process.env.PORT`)
- `MONGODB_URI` (MongoDB Atlas connection string)
- `JWT_SECRET` (strong random secret, 32+ bytes recommended)
- `JWT_EXPIRES_IN=7d` (or your preferred expiry)
- `CORS_ORIGIN=https://your-frontend-domain.com` (comma-separated if multiple; must match frontend origin exactly for browser clients)
- `RATE_LIMIT_WINDOW_MS=900000`
- `RATE_LIMIT_MAX=200`
- `AUTH_RATE_LIMIT_WINDOW_MS=900000`
- `AUTH_RATE_LIMIT_MAX=20`

### Render deployment checklist
1. Push the backend repo to GitHub/GitLab (ensure `.env` is **not** committed).
2. In Render, create a **Web Service** from the repo.
3. Set build/start commands to `npm install` / `npm start`.
4. Add the environment variables above (MongoDB Atlas + JWT secret + frontend CORS origin).
5. Deploy and verify `GET /api/health` returns success.

### Production notes / limitations (important)
- **CORS:** Express and Socket.IO use the same allowed-origin logic (`CORS_ORIGIN`). Configure your real frontend URL(s) in production (avoid `*` except temporary local debugging).
- **JWT logout blacklist is in-memory (per process):** Logged-out JWTs are blacklisted only in the running instance memory. This is fine for a single instance, but **not shared across multiple instances** and is reset on restart.
- **Socket.IO scaling:** Real-time rooms/presence are process-local. A single Render instance works out of the box, but **horizontal scaling requires shared infrastructure** (e.g., Redis adapter for Socket.IO and a shared store for auth blacklist/presence if needed).
- **Secrets:** Never commit `.env` or real credentials. Rotate any secrets that were exposed.

## Testing Notes
- Automated tests use `mongodb-memory-server` and may download a MongoDB binary on first run.
- If your environment blocks that download, run tests on a machine with internet access or use a local MongoDB by adapting tests/env.

## Manual Configuration Required
- Provide a real MongoDB URI (`MONGODB_URI`) for local/dev/prod use.
- Set a strong `JWT_SECRET`.
- Configure `CORS_ORIGIN` for your frontend domains.
- For production multi-instance deployments, replace in-memory logout blacklist with shared storage and add a Socket.IO adapter.
