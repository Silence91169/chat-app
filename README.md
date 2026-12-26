# MyChatApp

[![CI](https://github.com/Silence91169/chat-app/actions/workflows/ci.yml/badge.svg)](https://github.com/Silence91169/chat-app/actions/workflows/ci.yml)
[![License: ISC](https://img.shields.io/badge/license-ISC-blue.svg)](LICENSE)

A full-stack, one-to-one chat application built with React, Express, MongoDB, and Socket.IO. It combines OTP registration, JWT authentication, friend workflows, persistent conversations, unread counts, presence, and avatar uploads in a responsive interface.

## Service status

The [React frontend](https://chat91169.vercel.app/) proxies HTTP requests under `/api` to the [Render backend](https://silence91169-chat-api.onrender.com/health/live). Socket.IO connects directly to Render.

- [Liveness](https://silence91169-chat-api.onrender.com/health/live) checks whether the process responds.
- [Readiness](https://silence91169-chat-api.onrender.com/health/ready) returns 503 until MongoDB and both signing keys are available. Email and avatar flags indicate configuration only. Test delivery and uploads separately.

## Architecture

```mermaid
flowchart LR
    Browser[React + Vite client] -->|JWT-authenticated HTTP| API[Express API]
    Browser <-->|authenticated Socket.IO| Realtime[Socket.IO handlers]
    API --> Mongo[(MongoDB)]
    Realtime --> Mongo
    API --> Cloudinary[Cloudinary avatars]
    API --> Brevo[Brevo OTP email]
```

The backend authorizes HTTP and realtime operations independently. Joining or publishing to a room requires membership; messaging additionally requires an accepted friendship. Realtime broadcasts use the room stored with the message rather than a client-supplied destination.

### Security controls

- Short-lived access tokens and rotated, HTTP-only refresh cookies
- SHA-256 refresh-token digests in MongoDB instead of plaintext tokens
- Cryptographically generated six-digit OTPs, a 60-second resend cooldown, five-attempt limit, and five-minute expiry
- Participant checks on room reads, writes, joins, read receipts, and unsend notifications
- Recipient-scoped friend-request acceptance
- JPEG, PNG, or WebP avatar uploads limited to one 5 MB file; temporary files are removed after Cloudinary upload
- Explicit CORS allowlist, 100 KB JSON request limit, bounded user pagination, and generic server errors

## Repository layout

```text
.
├── backend/
│   ├── controllers/       HTTP application logic
│   ├── middleware/        JWT and upload middleware
│   ├── model/             Mongoose schemas
│   ├── routes/            Express routes
│   ├── socket/            Authenticated realtime handlers
│   ├── test/              Node test-runner security regressions
│   └── server.js
├── frontend/
│   └── src/               React UI, API client, and Socket.IO client
└── .github/workflows/     Reproducible CI
```

## Local setup

Prerequisites: Node.js 20.19 or newer, npm, MongoDB, and credentials for Brevo and Cloudinary.

```bash
git clone https://github.com/Silence91169/chat-app.git
cd chat-app

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

cd backend
npm ci
npm run dev
```

In another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Development defaults to `http://localhost:5000`. Production defaults to the origin serving the frontend. For a separate API host, set `VITE_API_URL` to its origin before building. The hosted site uses the HTTP proxy and direct WebSocket origin described above.

### Backend environment

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `ACCESS_TOKEN_SECRET` | Access-token signing secret |
| `REFRESH_TOKEN_SECRET` | Refresh-token signing secret |
| `FRONTEND_URL` | Production browser origin allowed by CORS |
| `BREVO_API_KEY` | Brevo transactional-email key |
| `EMAIL` | Verified OTP sender address |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary account name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

Never commit populated `.env` files.

## Verification

Run the same checks as CI:

```bash
cd backend
npm ci
npm test
find . -path ./node_modules -prune -o -name '*.js' -print0 | xargs -0 -n1 node --check
npm audit --audit-level=low

cd ../frontend
npm ci
npm run lint -- --max-warnings=0
npm run build
npm audit --audit-level=low
```

The security suite covers room authorization, accepted-friend messaging, recipient-scoped friend acceptance, identifier handling, and refresh-token hashing. Database-backed integration and browser end-to-end tests remain future work.

## Core API

All routes except authentication require `Authorization: Bearer <access-token>`.

| Area | Routes |
| --- | --- |
| Authentication | `POST /api/auth/send-otp`, `/verify-otp`, `/login`, `/refresh-token`, `/logout` |
| Friends | `POST /api/friends/request`, `/accept`, `/reject`, `/remove`, `/cancel`; `GET /pending`, `/sent`, `/list`, `/rejected`, `/status/:friendId` |
| Rooms | `GET /api/rooms/my`, `/with/:friendId`; `POST /api/rooms/:roomId/mark-read` |
| Messages | `GET /api/messages/:roomId`; `POST /api/messages`; `PUT /api/messages/unsend/:messageId` |
| Profile | `PUT /api/profile/update`, `/avatar`, `/change-password` |

## Known limitations

- Online-user state is process-local, so horizontal scaling needs a shared Socket.IO adapter such as Redis.
- The current refresh-token model supports one active session per account.
- The free Render instance can take time to wake after inactivity.
- Automated coverage currently focuses on security-critical pure and realtime logic; MongoDB integration and browser flows are not yet covered.

## Attribution

Originally built and maintained by [Shitanshu Singh (@Silence91169)](https://github.com/Silence91169). The Git history also preserves commits attributed to Raj Singh. Contributions should retain original authorship and be submitted through pull requests.

Licensed under the [ISC License](LICENSE).

### Google and Apple sign-in

Set the following public client IDs on the backend. Leave an ID empty to hide that provider. The UI fetches enabled providers from `/api/auth/social` with a short-lived browser challenge. Existing accounts retain their original sign-in method. A matching email alone never links accounts.

- For Google Identity Services, register a Web client and add `https://chat91169.vercel.app` under authorized JavaScript origins. Set `GOOGLE_CLIENT_ID` to its client ID. Local testing also needs `http://localhost:5173`.
- For Sign in with Apple, link a Services ID to a Sign in with Apple enabled primary App ID. Register `chat91169.vercel.app` and the return URL `https://chat91169.vercel.app/login`. Set `APPLE_CLIENT_ID` to the Services ID. Apple web login requires HTTPS.
- Redeploy the backend, then test a fresh account, repeat login, cancellation, logout and an email collision in a private window. No OAuth secrets belong in the browser or repository.
