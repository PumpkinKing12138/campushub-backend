# CampusHub prompt trajectory report

## How the context changed

The first commit, `431d1d7`, contains `AGENTS.md`. There is no Lab 1 `.cursorrules` or `CLAUDE.md` in that snapshot. The comparison below follows the instructions actually preserved in Git. The current `CLAUDE.md` imports `AGENTS.md` and adds a map for reviewing source and API contracts.

| Revision | Guidance | How it changes review |
| --- | --- | --- |
| Lab 1 · `431d1d7` | Strict TypeScript, named interfaces, explicit error handling, environment secrets and routes → controllers → services → models | Check imports and responsibility boundaries before accepting an endpoint. Ask before adding dependencies. |
| Lab 5 · `91fabf1` | React components, hooks, a central Fetch client, validation, conflict messages and refreshed bookings | A successful POST alone no longer establishes a complete feature. Inspect the visible list and error states. |
| Lab 6 · `15adf9d` through Lab 11 · `58d12b6` | `CLAUDE.md` references the common instructions and names the backend, client, shared types and OpenAPI locations | Trace a change through all four locations. The health route and bearer requirements missing from the specification illustrate why this matters. |
| Lab 12 | The new verification section records concurrent interval checks, isolated testing and the scope of coverage. | Require observable results and report a browser launch failure separately from a failed application assertion. |

## Two steering decisions

The Lab 4 correction is recorded in the [steering log](lab4-steering-log.md). The Lab 9 analysis reconstructs intent from the test history. Descriptions of prompts below are summaries unless explicitly identified as proposed wording. No reliable prompt count or elapsed time is available.

### Reservation lifecycle and conflicts

The initial request produced the listed endpoints, including cancellation. It missed a requirement from a different section of the assignment. A pending reservation had no path to confirmation. Repeating the endpoint checklist would have reproduced the omission.

The correction specified a transition table in prose. Pending becomes confirmed, repeating confirmation succeeds, and a cancelled record stays cancelled. The request also covered missing and invalid IDs, preservation of the layers, contract updates and verification. The recorded manual checks returned 200, 200, 409, 400 and 404 respectively. See `4c404fa`. One correction addressed the missing behavior across the service, route, controller and documentation.

Lab 12 applied the same method to time intervals. Two simultaneous overlapping requests initially returned 201 twice. The regression test now requires one 201, one 409 and one stored record. Adjacent intervals must both succeed. The queue protects a single API process. A multi-instance deployment needs shared coordination.

### Browser automation across authentication changes

Lab 9 commit `55e73df` exercised a real booking and a competing booking, checked the visible result and cancelled fixtures. This was useful because the assertions crossed the UI and API boundary. Its assumptions about the session became obsolete when reservation access required authentication in `3b96dd5`. A setup request without a valid identity cannot establish an occupied slot. Retrying a selector would not repair that precondition.

The subsequent change in `49755cd` signed short-lived student tokens, supplied the correct identity for setup and cleanup, and allowed a Compose target. The deployment log records two Chromium scenarios passing locally and publicly. There is no evidence of a fabricated API or a specific number of failed agent iterations.

**Proposed steering instruction for future changes**

> Use two distinct students. Prove that the first student owns the booking before checking the second student's conflict. Assert the response and visible behavior, cancel only fixtures created by the test, and explain any failure before changing a timeout.

The Lab 12 suite builds the client, seeds an isolated database and also checks malformed resource data. This makes the default run independent of personal credentials and existing bookings.

## Reflection

Early in CampusHub, I could read an Express route and decide whether the syntax looked plausible. That was a poor way to judge whether a student could finish a reservation. The missing confirmation endpoint exposed the difference. I had a cancellation path and a list of implemented routes, yet I could create a pending record with no supported way to confirm it.

I learned to describe the states a student should be able to reach. For confirmation, I needed to explain what happens on the first request, what happens on a repeat request, and what must remain impossible after cancellation. These examples gave me outcomes to inspect. They also let me ask for a correction without prescribing the database query.

The browser tests changed how I thought about evidence. A booking could appear successful in an HTTP client while the student still saw an outdated list. I wanted to see the same reservation identifier in the response and on the screen. Once authentication was introduced, I also had to think about which student created the competing booking and who had permission to remove it.

The final audit made me question a result I had trusted. A sequential conflict test passed, but two simultaneous requests both received successful responses. I could reproduce the problem with an isolated database and describe the expected outcome before reviewing the fix. I also had to acknowledge that a queue inside one process cannot coordinate several replicas.

My handoff now starts with what another developer can verify. I identify the exact test command, the files included in coverage, the services required for each workflow, and the limits of each result. I would carry that practice into another project because it gives the next engineer a reliable starting point when a small change alters behavior across layers.
