# Portfolio guidance

This is the public source of Clément Patigny's static Astro portfolio. Use `PRODUCT.md` for audience and editorial decisions and `DESIGN.md` for visual direction. Consult the relevant official Astro documentation before changing framework behavior or integrations.

## Public repository and releases

- Confirm the remote is `cpatigny/portfolio` before publishing. Work on a topic branch and open a pull request against `main`. Keep the branch up to date and wait for the required `checks` job. Never bypass branch protection.
- GitHub Actions validates the build and runs a Wrangler dry run. Cloudflare Workers Builds deploys from `main` independently of the post-merge CI run. Do not run a manual production deploy to test a change.
- When verifying a release, match the production deployment to the merged commit, then run `npm run test:production`. A successful preview or a healthy site can still leave the previous version live. Report any unverified deployment separately.
- Keep assistant skills, their hooks and local settings out of Git. Do not install or update skills without explicit consent. Verify the official source and installation command first.
- Only publish assets cleared for redistribution. Check screenshots and fixtures for private data, use fictional examples, and keep applicable font and icon notices in `public/licenses/` in sync with the shipped assets.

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
- Reserve long-lived immutable caching for fingerprinted assets under `/_astro/`. Keep HTML revalidatable and stable filenames outside that directory.
- When changing `public/_headers`, verify the actual headers on a Workers preview, including an HTML page and a hashed asset. Check scripts and animations before tightening CSP. Investigate blocked resources before relaxing protections.

## Dependencies and tooling

- Check native APIs and installed packages before adding a dependency. Remove unused imports, styles and packages when retiring a feature, after checking other consumers.
- Scope npm overrides to the affected dependency chain. Document the reason, removal condition and verification steps in the README. Check the resolved versions with `npm ls` before removing an override.
- For dependency upgrades affecting the build or Worker, verify the lockfile, audit result, production build and `npm run deploy:check`.
- Exclude generated tool output from Git, linting and formatting without excluding source files.

## Code and content design

- Keep functions and modules focused. Prefer clear guard clauses and small helpers over deep nesting or mixed validation, persistence, and presentation.
- Reuse existing abstractions before adding new ones. Extract shared logic, types, and UI only when there are real repeated consumers.
- Use `src/config/projects.ts` for the project catalogue, routes and study order, and `src/config/site.ts` for shared site details. Keep individual demo behavior in its project modules.
- Centralize shared constants and name non-obvious thresholds. Keep source data and calculations separate from display formatting and DOM updates.
- Keep pure logic separate from Astro or service wiring. Avoid unsafe type assertions and `eslint-disable` as shortcuts.
- Review changed code for unnecessary complexity, duplication, stale comments, and avoidable performance costs.
- Keep text files in UTF-8 and preserve readable accents. Keep visitor-facing copy in French. Describe verified product behavior and distinguish portfolio simulations from the external demos.

## UI, accessibility, and performance

- Build toward WCAG 2.2 AA: semantic HTML, keyboard access, visible focus, accessible names, sufficient contrast, and associated labels, help text, and errors. Do not rely on color or hover alone.
- Prefer Astro components and static HTML for static content. Add client-side React hydration only where interaction requires it. Reuse existing components such as `LinkIcon` for action arrows to avoid platform-specific emoji rendering.
- Use shared theme tokens for recurring colors and surfaces. Check responsive layouts and supported themes. Prefer content-driven sizing and font-relative units over fixed heights for controls and text.
- Check dense layouts at 320 CSS pixels and with text enlarged to 200%. Check for clipped amounts, overlapping rows and document overflow, including overflow caused by visually hidden alternatives.
- For interactive charts, provide equivalent data without hover. Keep the visible reading and accessible values synchronized after filtering, dismissal and reset.
- Map pointer input to the plotted area. Check both endpoints. When an interactive preview is also a link, preserve Enter and first-tap navigation.

- Use Astro image tooling where it improves image delivery. Supply useful alt text or mark decorative images appropriately. Avoid unnecessary client JavaScript and third-party scripts.
- For route or sharing changes, check the canonical URL, indexability, sitemap and unique Open Graph and X previews in the initial HTML. Keep the 404 page out of the index. Check that key artwork survives square and portrait crops when changing share images.

## Motion and progressive enhancement

- Use named targets for cross-component animation and register scenes with the existing motion modules. Avoid relying on sibling order or presentation classes shared by unrelated elements.
- Keep content usable before initialization. Never rewind visible artwork when a delayed module arrives. Test delayed and failed imports when changing motion startup.
- Let focus and pointer input interrupt decorative motion without consuming the interaction. Release listeners, temporary styles and animation handles on completion or interruption.
- Inspect the start, handoff and resting state in a browser. Check visible SVG endpoints and ancestor clipping after cleanup, even when the path geometry is correct.
- For entrance changes, test direct access, internal navigation and reduced motion. For the home introduction, include a fresh tab, a repeat visit and mobile viewport initialization.

## Interactive demos

- Expose demo controls only when they work. Keep a readable example when scripts are unavailable. For touch interactions, test consecutive actions in a touch-enabled browser.
- Derive figures, dates, chart labels, and explanatory copy from the same named demo data. When several views present the same figures, test the relationships that must hold, such as a portfolio total equaling the sum of its accounts.

## Tests and verification

- Add or update meaningful tests at the lowest useful level. Use unit tests for isolated logic, component tests where rendering behavior matters, and Playwright for critical visitor journeys. Avoid duplicating implementation details in tests.
- For a bug or vulnerability fix, add a focused regression test when feasible. Check that it fails before the fix and passes afterward when practical; explain when a useful test is not possible.
- Keep tests deterministic and avoid metered third-party services. Do not leave skipped or stale tests in the suite. In Playwright, wait for observable page state or assertions rather than `networkidle`.
- Share critical journey assertions across the supported Playwright projects. Adapt input helpers to each device. Include recovery paths when changing stateful controls.
- Run interactive tests against local builds or isolated previews. Reserve `npm run test:production` for read-only availability checks. Keep external demos independent of merge checks.
- Run the relevant test slice and static checks before finishing. Use `npm run typecheck` for Astro or TypeScript changes, `npm run lint` for application code, formatting checks for edited files, and browser tests for affected visitor flows.
