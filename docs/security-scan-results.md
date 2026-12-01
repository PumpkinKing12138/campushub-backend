# Security scan results

Branch: `lab10-security`

## Dependency audit

Observed npm output before remediation:

```text
28 vulnerabilities (26 moderate, 2 high)
```

The two high-severity package entries were `body-parser` (reported range 2.0.0 through 2.3.0) and `mongoose` (9.0.0 through 9.11.3). After `npm audit fix` and the JWT dependency installations, npm reported:

```text
added 2 packages, and audited 559 packages in 2s
18 moderate severity vulnerabilities
```

The observed result is 0 high and 0 critical. Moderate findings remain, including a `minimatch` advisory in the tooling dependency tree. npm proposed a forced Jest version change. That change was deferred for separate compatibility testing.

## Static analysis

Command: `npm run lint` with the recommended `eslint-plugin-security` rules enabled.

```text
src/middleware/reservation.validation.ts  5:5    security/detect-unsafe-regex
src/scripts/auto-fix.ts                  46:32  security/detect-non-literal-fs-filename
2 problems (0 errors, 2 warnings)
```

Both findings were reviewed in `docs/security-audit.md`. ESLint warning levels and npm advisory severities are separate measures.

## Reproduce

From the repository root, run `npm audit --audit-level=high`, `npm run lint`, `npm run typecheck`, and `npm test`. The audit exit threshold allows a successful exit with moderate advisories. The reported counts above reflect the observed scan and may change with the advisory database.

## Final test result

Final Jest run: 3 of 3 suites passed, 24 of 24 tests passed.
