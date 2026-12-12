# CampusHub · five-minute recording guide

Record one continuous take. The directions in italics are actions, not narration. Rehearse with a timer and use your own words. Keep the browser address bar visible and the microphone on. Do not show a token, a signing command, an environment file or the Atlas connection string.

## Prepare off camera

- Confirm that the public app and resource list load. Sign in privately with a fresh one-hour student token and keep the session open. Do not reload the page.
- Pick an available future hour in Study Room 302. Identify a second slot in case the first is already occupied. Remove rehearsal bookings.
- Open the Lab 12 branch in your editor. Pin CLAUDE.md, AGENTS.md, docs/lab4-steering-log.md, the reservation service and the simultaneous request test.
- Open the latest successful GitHub Actions run for the exact revision you will demonstrate. Run npm test once to warm caches. Resolve any failed browser or CI job before describing the suite as passing.
- Use a clean terminal at the repository root. Increase the font size. Hide notifications and unrelated tabs.

## 0:00–2:00 · Public reservation workflow

*Show the Render URL and the signed-in app. Select ROOM.*

CampusHub helps students reserve shared campus resources. I am signed in as a test student on the public site. The room filter narrows the resource list so I can find a study space without scrolling past lab equipment.

*Choose Book Study Room 302. Enter a future start time and an end time one hour later.*

The form uses my local time. The client converts these values into timestamps before sending the request. The server checks the resource and its existing reservations. The student identity must match the signed token.

*Click Create Reservation. Point to the success message, then My Bookings.*

Here is the booking I just made. I can check the reservation identifier, its status and the start and end times. The list refreshed without requiring me to reload the application.

*Submit the identical room and interval again. Show the conflict message.*

Now I am asking for the same room during a period that is already occupied. The API returns HTTP 409. The form tells me that the resource is already reserved. My original booking is still here. There is only one entry for that interval.

*Show the active entry again. If time permits, cancel this test booking and show the updated list.*

A cancellation releases the time for someone else. The application keeps the record while filtering cancelled reservations out of this active list.

## 2:00–4:00 · Agent steering and verification

*Show CLAUDE.md, follow its reference to AGENTS.md and highlight the dependency direction.*

These are the instructions I use to give the coding agent project context. The rules identify where HTTP handling, business logic and database access belong. They also tell the agent which files contain the shared types and the API contract.

*Open the Lab 4 steering log.*

One early problem was a missing state transition. The agent implemented cancellation but left no way to confirm a pending reservation. I described the behavior I wanted for three situations. A pending booking should become confirmed. Repeating confirmation should succeed. A cancelled booking should stay cancelled. That gave me concrete checks for the correction.

*Show the concurrent request test and the resource queue in the Lab 12 branch.*

During the final audit I asked a different question. What if two students submit overlapping requests before either request finishes? The original sequential check passed, but the concurrent test produced two successful responses. Both callers could check availability before either one wrote a record.

The new test expects one success, one conflict and one stored reservation. The adjacent interval case expects two successes. The queue serializes creation for the same resource inside one running API process. Other resources can proceed independently. If the service expands to multiple replicas, that coordination has to move into shared infrastructure.

*Return to the verification rules.*

I use these tests to distinguish a working implementation from a plausible explanation. They also tell the next developer exactly where the guarantee ends.

## 4:00–5:00 · CI and local execution

*Start npm test immediately. While it runs, show the matching GitHub Actions revision and both jobs.*

The workflow checks backend lint, TypeScript and Jest. A separate job builds the client and runs the browser scenarios. I check the commit identifier before using a green run as evidence.

*Return to the terminal. Show the actual coverage table and browser summary.*

The local command runs service and route tests, then exercises the built interface with an isolated database. The coverage table measures controllers and services. The browser tests check booking, conflict handling and the message displayed for an invalid resource response.

*Read the actual results on screen. End on the README.*

The README links the live application, API health check, audit and setup instructions. Those give the next developer a way to reproduce these checks.

## After recording

Cancel any remaining demo booking. Share the unedited recording with public viewing enabled. Test the link while signed out, then replace the pending line in the root README with the public link.
