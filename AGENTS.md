# Astro starter guidance

This repository is a static-first starter for client brochure sites. Keep the baseline reusable and let each client project choose its content, visual identity, domain, hosting, and optional services. Consult the relevant official Astro documentation before changing framework behavior or integrations.

## Delivery and documentation

- When a change affects dependencies, scripts, setup, architecture, routes, deployment, or included features, update the single root `README.md` in the same change. Describe implemented behavior accurately and keep future work separate.
- Before finishing a code or documentation change, review these instructions and relevant skills. Verify affected requirements with checks proportionate to the change. In the final response, state what was verified, what was not, and any known limitation.
- Use concise, descriptive commit subjects and a short body for nontrivial changes.

## Environment and secrets

- Never open, print, search, diff, or copy the contents of `.env` or `.env.*` files. Reading `.env.example` is allowed. Commands may load environment files internally without exposing values.
- Never request, print, log, or commit real credentials, tokens, passwords, or other secret values. Use test-only values in CI.
- When adding an application environment variable, define and validate it using Astro's environment schema when appropriate. Update the README and CI values in the same change. Do not add an environment variable merely to avoid a hardcoded value that is truly static.

## Security and data boundaries

- Validate untrusted form inputs, URL parameters, JSON, browser storage, and third-party responses before use. Client validation may improve feedback but does not replace validation at the server or service boundary.
- Keep static pages free of unnecessary server runtime. If adding an Astro action, API route, or on-demand endpoint, review authentication, authorization, ownership, CSRF, rate limiting, secret handling, error disclosure, and cross-user access as applicable. Do not use GET for state-changing operations. Use a focused Codex Security diff scan for sensitive changes when available; otherwise report a manual review.
- Handle expected failures with safe, useful responses. Keep secrets and personal data out of logs. Avoid exposing internal details to visitors.
- Deliberately choose the caching behavior of any future personalized data. Ensure public static output cannot include private or client-specific secrets.

## Code and content design

- Keep functions and modules focused. Prefer clear guard clauses and small helpers over deep nesting or mixed validation, persistence, and presentation.
- Reuse existing abstractions before adding new ones. Extract shared logic, types, and UI only when there are real repeated consumers.
- Name non-obvious constants and centralize values reused across modules, such as routes, statuses, limits, and provider URLs. Avoid scattering hardcoded paths and domains.
- Keep pure logic separate from Astro or service wiring. Avoid unsafe type assertions and `eslint-disable` as shortcuts.
- Review changed code for unnecessary complexity, duplication, stale comments, and avoidable performance costs.
- Keep text files in UTF-8 and preserve readable accents. Replace placeholder copy, language, domain, and metadata for each client; never publish starter content as a finished client site.

## UI, accessibility, and performance

- Build toward WCAG 2.2 AA: semantic HTML, keyboard access, visible focus, accessible names, sufficient contrast, and associated labels, help text, and errors. Do not rely on color or hover alone.
- Prefer Astro components and static HTML for static content. Add client-side React hydration only where interaction requires it. Reuse existing UI primitives before adding another system; when shadcn/ui is configured, use its CLI to add missing primitives before customizing them.
- Use shared theme tokens for recurring colors and surfaces. Check responsive layouts and supported themes. Prefer content-driven sizing and font-relative units over fixed heights for controls and text.
- If a page uses a skeleton for meaningful asynchronous loading, update it when the page structure changes. Announce loading accessibly and respect reduced-motion preferences. Show pending feedback only for actions that actually wait for a result.
- Use Astro image tooling where it improves image delivery. Supply useful alt text or mark decorative images appropriately. Avoid unnecessary client JavaScript and third-party scripts.
- Make page titles, descriptions, language, canonical URLs, social metadata, robots directives, and sitemap accurate for each client. Do not invent a production domain or index unfinished client content.

## Portfolio-specific guidance

- Bind cross-component animations to explicit, named targets. If a target is missing or playback is interrupted, leave the final content visible and usable.
- Verify motion changes in a browser at the start, during the handoff, and at rest. For project entrances, check both direct access and navigation from the landing page.
- Expose demo controls only when they work. Keep a readable example when scripts are unavailable. For touch interactions, test consecutive actions in a touch-enabled browser.
- Derive figures, dates, chart labels, and explanatory copy from the same named demo data. When several views present the same figures, test the relationships that must hold, such as a portfolio total equaling the sum of its accounts.

## Tests and verification

- Add or update meaningful tests at the lowest useful level. Use unit tests for isolated logic, component tests where rendering behavior matters, and Playwright for critical visitor journeys. Avoid duplicating implementation details in tests.
- For a bug or vulnerability fix, add a focused regression test when feasible. Check that it fails before the fix and passes afterward when practical; explain when a useful test is not possible.
- Keep tests deterministic and avoid metered third-party services. Do not leave skipped or stale tests in the suite. In Playwright, wait for observable page state or assertions rather than `networkidle`.
- Run the relevant test slice and static checks before finishing. Use `npm run typecheck` for Astro or TypeScript changes, `npm run lint` for application code, formatting checks for edited files, and browser tests for affected visitor flows.
