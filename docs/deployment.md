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

Connect the private GitHub repository to a Render Blueprint on lab11-deployment. Supply MONGODB_URI only on the API service. Set CLIENT_ORIGIN to the exact static site HTTPS origin and VITE_API_BASE_URL to the API HTTPS origin followed by /api/v1. Verify both settings against the assigned service URLs and rebuild the static site after changing its build-time variable.

Run the compiled seed and token commands in a trusted environment configured for the deployment database and signing secret. Give the test student only their short-lived token.

## Public verification

Live application URL: pending provisioning.
Live API health URL: pending provisioning.
Public reservation check: pending. Open the live site, sign in with the test student token, select a seeded room and book an available future time. Verify the POST returns 201 and that the reservation appears in My Bookings.
