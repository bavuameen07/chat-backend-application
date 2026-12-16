# CHIT CHAT frontend

Next.js App Router frontend for the existing Express, MongoDB, and Socket.IO backend in the parent folder.

## Run locally

```powershell
Set-Location frontend
Copy-Item .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`. Start the backend separately with `npm run dev` from the repository root. The backend's `CORS_ORIGIN` must include `http://localhost:3000` (it already does in the supplied `.env.example`).

Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SOCKET_URL` to the backend origin at deployment time. No deployed backend URL is documented in the current backend project.

## Backend integration notes

- Auth calls use `POST /api/auth/register`, `POST /api/auth/login`, and `GET /api/auth/me`. The backend returns a JWT in the JSON body, not an HTTP-only cookie. The frontend keeps it in tab-scoped `sessionStorage`, sends `Authorization: Bearer …`, and passes `{ auth: { token } }` to Socket.IO.
- Registration follows the actual schema: name, email, password. The backend does not accept phone. Profile edits support name, bio, and avatar URL.
- Chat uses the documented conversation, message pagination, read, delete, group member, and leave endpoints. Socket events and payloads match `src/sockets/index.js`.
- The backend has no message search, group description, file upload, notification preferences, or unread-count endpoint; those controls are not presented as functional features.
- Socket.IO messages are sent over the socket when connected, with REST fallback while disconnected. Message IDs deduplicate a REST/socket echo.

The MongoDB connection, JWT secret, CORS allowlist, and backend deployment remain configured by the existing backend. No database or backend code is changed by this frontend.
