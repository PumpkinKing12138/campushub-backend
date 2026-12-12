# CampusHub Project Instructions

@AGENTS.md

For source audits, start with `src/` for the backend, `client/src/` for React,
and `shared/` for API types. Use `docs/openapi.yaml` to verify the API contract.

## Verification

- Check overlapping and adjacent intervals with simultaneous requests against isolated MongoDB. Record both response codes and the final record count.
- Run `npm test` without external URL overrides. Report each browser separately and distinguish launch failures from failed assertions.
- Report Jest coverage for services and controllers only. Check successful API payloads against shared types and exercise a malformed response.
- Use temporary test credentials. Never put production tokens in documentation, recordings or test reports.
