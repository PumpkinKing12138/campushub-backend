# CampusHub reservation security audit

## Scope and trust boundary

The audit follows the four reservation endpoints from Express through the controller to Mongoose. Student identities and reservation records are the protected assets. A client controls request bodies and path parameters. A trusted token issuer supplies the identity used for access decisions.

## Findings and remediation

| Priority | Finding | Remediation and expected behavior |
| --- | --- | --- |
| High | The reservation router had no authentication middleware. Creation accepted the owner's ID from the body, and listing selected a user from the URL. | All four routes run `requireAuth`. It verifies an HS256 signature using `JWT_SECRET` and requires a nonempty subject and an expiration. Missing or invalid credentials return 401. Creation and listing compare the requested user with the verified subject and return 403 on a mismatch. |
| High | Cancellation selected a record by ID alone. Confirmation also read a record by ID alone when no pending record matched. This exposed other students' reservations to unauthorized changes or disclosure (OWASP API1, Broken Object Level Authorization). | Each status update matches both the reservation ID and the authenticated owner in the database. The confirmation fallback uses the same owner filter. Missing and non-owned records receive the same 404 response. The pending-state condition is preserved. |
| High | The initial dependency scan flagged `body-parser` and `mongoose`. | Applied compatible dependency updates with `npm audit fix`. The follow-up audit reported zero high or critical findings and 18 moderate findings. See the scan record for the remaining risk. |

## Query construction and input validation

The creation route runs the allowlist validator in `src/middleware/sanitize.ts` after authentication. It accepts only the four booking fields, all as strings. Additional keys, arrays and nested objects are rejected with 400 before the controller runs. Date strings also pass calendar and format checks. The service explicitly constructs the document and sets its status. Clients cannot supply a MongoDB filter or update document through this path.

Listing reads a string path parameter, and updates validate the reservation ID before querying. These reservation handlers do not consume query-string parameters, so repeated query keys do not influence ownership or database filters. The service supplies its own comparison operators. No direct NoSQL operator injection was identified in the reviewed calls.

## Error handling and scan triage

The app registers the error handler after its routers. Express 5 forwards rejected async handlers to it. The handler maps malformed JSON to 400, handles reservation business errors, and returns a generic 500 for unexpected failures.

- `security/detect-unsafe-regex` flagged the date-time validator. Only fractional seconds have an unbounded run of digits. The time-zone suffix starts with a non-digit. Review found no ambiguous repeated group causing catastrophic backtracking.
- `security/detect-non-literal-fs-filename` flagged a development script. The filename passed to the flagged read comes from an array of three fixed repository paths. HTTP requests and the model response cannot select those paths.

## Verification and operational assumptions

Supertest covers owner success, missing authentication, disallowed listing, and owner-scoped cancellation and confirmation. The cross-owner update cases also check that the stored status stays pending. Additional tests exercise creation with an extra field or a mismatched user ID.

Deployment must provide a strong, independently generated `JWT_SECRET` to the API and its trusted issuer. Tokens need a string `sub` and a finite expiration. Tests generate an ephemeral signing key. Token issuance and client sign-in are outside this backend audit.
