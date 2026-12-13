# CampusHub deployment

## Local stack

Use Node 24 Alpine to match the application's Node >=24.21 requirement. Both Docker builds use the repository root so that TypeScript can resolve the shared API types.

Set a random JWT_SECRET in the ignored .env file. If local MongoDB already uses port 27017, also set MONGO_HOST_PORT=27018. The containers always use database:27017 internally.

    docker compose up -d --build --wait
    docker compose exec backend node dist/scripts/seed.js
    docker compose exec backend node dist/scripts/create-token.js user-456

Open http://localhost:3000 and enter the ID and the one-hour token. The API health endpoint is http://localhost:5000/api/v1/health.

## Render and MongoDB Atlas

Create a free Atlas cluster and a database user with readWrite access to the campushub database. Allow the Render API service's outbound IP ranges in Atlas. Use the Atlas driver URI with /campushub before the query string.

Use the existing Render Blueprint with source branch `lab12-capstone` and path `render.yaml`. Both service branches in that file must match the Blueprint source. Check the sync preview before applying changes. Preserve the existing database connection and signing key. Supply MONGODB_URI only on the API service. Set CLIENT_ORIGIN to the exact static site HTTPS origin and VITE_API_BASE_URL to the API HTTPS origin followed by /api/v1. Verify both settings against the assigned service URLs and rebuild the static site after changing its build-time variable.

Run the compiled seed and token commands in a trusted environment configured for the deployment database and signing secret. Give the test student only their short-lived token.

## Public verification

Live application URL: https://campushub-client.onrender.com
Live API health URL: https://campushub-api-6as5.onrender.com/api/v1/health
Public reservation check: passed on December 7, 2026. Chromium completed both the successful reservation and conflict rejection scenarios against the public frontend, Render API, and Atlas database. Test reservations were cancelled after verification. Open the live site, sign in with the test student token, select a seeded room and book an available future time. Verify the POST returns 201 and that the reservation appears in My Bookings.

## Verified deployment

Both Compose images built successfully and all three containers passed health checks. Backend Jest: 26 tests passed. Chromium against Compose: 2 tests passed. Chromium against the public deployment: 2 tests passed. Frontend and backend builds and lint completed; backend lint reported two existing security warnings.

Atlas uses the free CampusHub cluster in AWS Oregon. The application database user has readWrite access to campushub. Render outbound ranges 74.220.48.0/24 and 74.220.56.0/24 were allowed.

The UI accepts an administrator-issued, one-hour student token. Tokens are retained in memory and cleared on sign out or page reload. The JWT signing secret belongs only in the trusted administrative environment and API service.
