# CampusHub

CampusHub lets students find rooms, labs and equipment, reserve an available time and manage their own bookings. The API rejects overlapping active reservations with HTTP 409. Cancelling a booking releases the interval.

[Live application](https://campushub-client.onrender.com) · [API health](https://campushub-api-6as5.onrender.com/api/v1/health) · [GitHub Actions](https://github.com/PumpkinKing12138/campushub-backend/actions)

[Watch the CampusHub screencast (5:38)](https://drive.google.com/file/d/1hgwvY88hhcMImz3xjxq0dHlbTWCjbuzY/view?usp=sharing)

## Architecture

```mermaid
flowchart TD
    Student[Student browser] --> React[React components and reservation hook]
    React --> Client[Typed Fetch client]
    Client -->|HTTPS /api/v1| Routes[Express routes and middleware]
    Routes --> Controllers[HTTP controllers]
    Controllers --> Services[Reservation and resource services]
    Services --> Models[Mongoose models]
    Models --> DB[(MongoDB)]
    Shared[Shared TypeScript contracts] -.-> Client
    Shared -.-> Controllers
```

The client keeps the student token in memory. Sign in with the ID and one-hour token supplied by an administrator. Reloading clears the session. The API verifies the bearer token and enforces ownership. Health and resource listing are public. See the [OpenAPI contract](docs/openapi.yaml).

## Run with Docker Compose

Use Docker Desktop with Linux containers and Compose v2 or later. Run commands from the repository root. Create an untracked `.env` with a fresh local signing key. Generate it privately with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` or a password manager. Keep it out of screenshots, recordings and commits.

```dotenv
JWT_SECRET=<replace-with-a-random-local-secret>
MONGO_HOST_PORT=27018
```

```sh
docker compose up -d --build --wait
docker compose ps
docker compose exec backend node dist/scripts/seed.js
docker compose exec backend node dist/scripts/create-token.js user-456
```

Open [the local frontend](http://localhost:3000), use `user-456` and paste the generated token privately. Check [the local API](http://localhost:5000/api/v1/health). Nginx proxies API calls to the backend. MongoDB listens on port 27017 inside the network. The optional host port avoids collisions with a native MongoDB installation. Run `docker compose down` to stop the stack while retaining the database volume.

## Run with Node.js

Use Node.js 24.21 or later, npm 11.19.1 or later and a running local MongoDB. Stop Compose first if it occupies port 3000. Install both dependency trees with `npm ci` and `npm --prefix client ci`. Set these values in the root `.env` for native development.

```dotenv
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/campushub
JWT_SECRET=<replace-with-a-random-local-secret>
CLIENT_ORIGIN=http://localhost:5173
```

Run `npm run seed` once, then `npm run token -- user-456` privately. In separate terminals start `npm run dev` and `npm --prefix client run dev`. Open [Vite](http://localhost:5173). Its proxy forwards `/api` to port 3000. The native health endpoint is [here](http://localhost:3000/api/v1/health).

## Verify a change

After installing both dependency trees, install Playwright browsers with `npx playwright install`. On Linux CI use `npx playwright install --with-deps`. The first run also needs access to a MongoDB test binary.

```sh
npm run typecheck
npm run lint
npm --prefix client run lint
npm test
```

- `npm run test:unit` runs Jest service and HTTP integration suites. All four coverage measures must exceed 80% across controllers and services. Use the terminal summary for the current revision. The tracked Lab 7 HTML report is historical.
- `npm run test:e2e` builds React and runs Playwright in Chromium, Firefox and WebKit. Leave `COMPOSE_TEST_URL`, `E2E_API_BASE_URL` and `VITE_API_BASE_URL` unset for isolated tests. The test host uses loopback port 4189, an ephemeral signing key and a fresh MongoDB process. No personal credentials are needed.
- Run `npm run test:compose` with Docker Compose 2.24.4 or newer and Chromium installed to build both images and test a fresh stack. This reserves loopback ports 13000 and 15000, keeps MongoDB internal and removes only the generated test project and its volume.
- For a separate local Compose check, set `COMPOSE_TEST_URL=http://localhost:3000` in the shell after seeding the containers. Use the matching local signing key in `.env`. Clear overrides afterwards. Browser scenarios create and cancel real records on any external target.
- Build production artifacts with `npm run build -- --project tsconfig.build.json` and `npm --prefix client run build`.

## Deployment and operating limits

Render hosts the static frontend and the API. Set `NODE_ENV=production`, the Atlas `MONGODB_URI`, a private `JWT_SECRET` and the exact HTTPS `CLIENT_ORIGIN` on the API. Set only the public API base URL ending in `/api/v1` as `VITE_API_BASE_URL` at client build time. Rebuild the client after changing it. A successful health response verifies that Express answers requests. Check the resource list and a test booking separately.

The Render Blueprint in `render.yaml` targets `lab12-capstone` for both services. Set the Blueprint source branch to `lab12-capstone` as well. Verify the deployed revision on each service before recording. The reservation queue coordinates a single API process. Keep one replica until database-level coordination is implemented and tested.

[Deployment record](docs/deployment.md) · [Architecture audit](docs/architecture-audit.md) · [Prompt trajectory report](docs/prompt-trajectory-report.md)
