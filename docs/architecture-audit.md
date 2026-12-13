# CampusHub architecture audit

**Scope** — Lab 12, based on Lab 11 commit `58d12b6`. The Express and React layers follow the intended dependency direction. A reproduced race in booking creation is now covered by a regression test for a single API instance.

## Request flow and evidence

| Boundary | Evidence | Assessment |
| --- | --- | --- |
| HTTP entry | `src/app.ts` mounts health, resources and reservations under `/api/v1`, followed by centralized error handling. | All three route modules delegate to controllers. Reservation routes require authentication and sanitize creation input. |
| Controllers | `src/controllers/` parses HTTP inputs, checks caller identity and selects response codes. | No direct model or Mongoose imports. The resource controller validates query parameters before calling the service. |
| Services and storage | `src/services/` checks resource availability and reservation overlap, then maps Mongoose records into API responses. | No service imports Express. Cancellation and confirmation queries include the caller ID. |
| React and API | `client/src/api/campushubApi.ts` wraps Fetch. Both sides import types from `shared/campushub.d.ts`. | The reservation hook refreshes bookings after creation and cancellation. The booking form handles HTTP 409. |

For an existing active booking, the service checks whether the existing start precedes the requested end and the existing end follows the requested start. Adjacent slots remain valid. An overlap produces `DOUBLE_BOOKING`, which the error middleware maps to HTTP 409.

## Findings and changes

1. **Simultaneous writes.** The original overlap check and insert returned two HTTP 201 responses for overlapping requests in the integration test. The service now queues writes by normalized resource ID. A failed request releases its place, and unrelated resources have independent queues. The new test checks one 201, one 409 and a single stored record. Adjacent bookings return two 201 responses. The queue lives inside one process. Before scaling horizontally, serialize competing writes through a shared database mechanism and repeat this test against separate instances.
2. **Test orchestration.** The original root test script only ran Jest. The new command runs Jest with coverage, builds the React client and runs the three Playwright projects. The default setup launches a seeded, temporary MongoDB and serves the client with Express on loopback. The CI workflow separates Jest from browser checks so developers can identify the failing stage.
3. **API documentation.** The OpenAPI document now describes the health route and bearer authentication for all four reservation operations. The two student ID checks document HTTP 403. The Compose frontend proxies API requests to the backend.
4. **Response validation.** The Fetch wrapper now checks successful responses against resource and reservation shapes before rendering. A browser test supplies malformed resource data and checks the visible error.

## Verification

| Check | Result | Scope |
| --- | --- | --- |
| Jest | 29 of 29 passed in four suites | Service logic, API requests, database and CORS |
| Coverage | Statements 91.80%, branches 88.40%, functions 100%, lines 91.59% | Controllers and services only. The Lab 7 HTML snapshot is historical. |
| Local Playwright | 12 of 12 passed in 12.3 seconds at `c0fd363` | Chromium, Firefox and WebKit each passed booking and cancellation, cross-user conflict, malformed response and login recovery scenarios. |
| Integrated command | `npm.cmd test` passed in Windows PowerShell at `c0fd363` | Jest ran in 5.615 seconds. A module loading warning for jest.config.ts did not prevent the test run. |
| Build and lint | Both production builds passed. Frontend lint passed. Backend lint reported two warnings and zero errors. | Review the existing date pattern in reservation.validation.ts and file path handling in auto-fix.ts. |
| Earlier local Compose baseline | Three healthy containers and 3 of 3 Chromium tests passed in 3.9 seconds | This run preceded the login recovery scenario. The script seeded a temporary database, tested both images and removed the isolated stack. |
| [GitHub Actions run 48950920206](https://github.com/PumpkinKing12138/campushub-backend/actions/runs/48950920206) | Passed at commit `7a6ae64` | Backend lint, type checking, Jest, frontend lint, cross-browser tests and Compose verification. |
| Public service before cutover | Health and resource requests returned 200. A Study Room 302 reservation appeared as CONFIRMED. A duplicate submission showed a conflict. Cancellation restored an empty list. | Render served Lab 11 during this check. The form retained the conflict alert after cancellation. |

The Lab 12 form clears outdated feedback when the user changes the time or cancels an overlapping booking for the same resource. The browser test checks that cancellation removes the alert and preserves the selected start time. Confirm the deployed revision before recording and review the final release commit's workflow separately.
