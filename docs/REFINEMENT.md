# Crystal People refinement and verification

December 8, 2026. This report records pre-release verification of the refined application using fictional data. The checks read the live report and exercised ordinary sign-in and AI budgets. Review submission and spreadsheet replacement used isolated fixtures.

## A. Initial audit

| Severity | Verified finding | Effect |
| --- | --- | --- |
| Medium | The directory selected the newest score across all months. Employee details and history lookup could also include later reviews. | A manager looking at a past month could see information recorded afterward. |
| Medium | The Coach and Auditor accepted a completed response after the manager changed its source draft. | A suggestion or warning could describe an earlier review. |
| Medium | The chart scale changed when scores clustered above 3. The dashboard compared averages across months with different sets of completed reviews. | Small movements could look larger, and apparent changes could reflect who had been reviewed. |
| Low | The last Sheets sync showed a date without the report month or review count. | A manager could mistake an earlier export for the selected period. |
| Low | Several fictional historical comments repeated the same next step every month. The first template produced a sentence fragment. | The sample timeline gave little sense of development. |
| Low | The dashboard downloaded the review editor and validation library on the initial visit. | Mobile users paid for editing code before opening a review. |

Baseline lint, type checking, 14 Vitest tests and the production build passed. The existing test and SQL code already covered review uniqueness, role scoping, optimistic edits and transactional audit logging. The first browser attempt was blocked during browser launch by the Windows sandbox. Subsequent runs used installed Chrome against the isolated fixture. The original hosted verification had previously passed its nine browser tests.

## B. Improvements

- Login puts the two demo roles before email/password sign-in and explains the monthly operations review. Desktop and mobile retain the light theme, keyboard navigation and reduced-motion styles.
- Directory scores show the recording month. The selected reporting period follows the manager to the employee timeline, review and insights. Charts use the same 1–5 scale, preserve missing periods and expose exact values. The average states how many completed reviews contributed.
- The editor identifies the person, role, month and review status. Its comparison table labels the prior rating, current rating and change. Changing the comment or a rating invalidates pending AI feedback. The seed preserves all 20 identities, six departments, seven months and five pending reviews in the sample month. Fictional observations and next steps now progress across cycles.
- The Coach requests observable evidence when a draft lacks specifics. The Auditor reproduces original evidence text and verifies the score. Insights use up to three actual dated reviews. Copilot uses a single model call for routing, then the server formats numbers and source links from authorized data.
- Sheets displays the exported month, record count and UTC timestamp. The transport tests cover fresh tabs, repeated exports, a changed review, an empty historical snapshot and a rejected write. Personal JSON responses request private, no-store caching. JSON write handlers check the request media type.
- The dashboard loads the editor on the review screen. Shared formatting helpers can run without loading Zod in the dashboard. No runtime dependency was added.

## C. Verification

| Command or check | Result | Boundary |
| --- | --- | --- |
| `npm run lint` | Passed | ESLint, including React hook checks |
| `npm run typecheck` | Passed | Generated routes and TypeScript |
| `npm test` | 42 passed | Nine domain tests, five PostgreSQL tests, 26 AI handler cases, two Sheets transport tests |
| `npm run test:e2e` | 10 passed | Real Chrome and Next.js production build, local Supabase HTTP fixture, simulated or disabled external providers |
| `npm run build` | Passed | Optimized Next.js production build |
| `npm audit --omit=dev --audit-level=high` | Registry reported zero known production dependency vulnerabilities | npm advisories on the verification date |
| Git and browser bundle scans | No matches for the checked credential patterns or configured secret values | Accessible local history, eligible text blobs, current project files and built browser JavaScript |

The browser journey covered invalid login, both demo roles, three ratings, manual feedback, unavailable AI, stale AI output, submission, refresh, duplicate rejection, editing, updated dashboard totals, employee visibility and CSV download. Employee requests for other employees’ insights, manager Copilot, CSV and Sheets were denied. A separate test followed a historical month through the directory, timeline and review comparison.

The eight width checks used 320, 360, 390, 768, 1024, 1280, 1440 and 1920 pixels. At each width the test opened login, dashboard, directory, employee details, review form, employee timeline, analytics and Copilot. It checked the main heading, overflow, console errors, uncaught exceptions and HTTP error responses. It also exercised the mobile drawer and employee search. [Desktop dashboard](screenshots/dashboard-1440.png) · [Mobile dashboard](screenshots/dashboard-390.png) · [Login](screenshots/login-1440.png)

PostgreSQL tests ran the application migrations in PGlite with anonymous, employee and manager roles. They verified review ownership, cross-team isolation, role protection, invalid scores and months, deduplication, audit creation, edit permissions, privileged reset restrictions and persistent AI and Sheets budgets. One locally reachable Git commit was inspected. The only tracked environment file was `.env.example`. The review found no committed original assessment or exposed credential requiring rotation.

## D. Performance

Lighthouse 13.7.0 measured the read-only dashboard using the mobile profile. The two local observations used the same machine, Chrome, route and tool. Each is a single lab run.

| Measurement | Local before deferring the editor | Local final |
| --- | ---: | ---: |
| Performance | 87 | 94 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| Largest contentful paint | 3.0 s | 2.8 s |
| Cumulative layout shift | 0 | 0 |
| Total blocking time | 320 ms | 160 ms |
| JavaScript transferred on initial load | 252,754 bytes | 203,077 bytes |

The final LCP remained above the 2.5-second target. Field INP and production performance for the revised build remain unmeasured. A separate earlier run on the **original hosted release** scored 96/100/100. The hosting and network conditions differ from the local comparison.

## E. Integration status

| Integration | Observed in this refinement |
| --- | --- |
| Supabase | Both real demo accounts signed in through the revised app and reached their expected role destinations. No live review was submitted or edited during refinement. |
| Groq and Performance Insights | The employee received a structured HTTP 200 response with dated observations and three actions. Some actions were generic. |
| Feedback Coach, Consistency Auditor and Copilot | Application cases passed with simulated model output. The live auditor received HTTP 429 from the shared manager budget. Further live manager requests were skipped. All three worked in the original hosted release. |
| Gemini fallback | Previously returned a valid live Coach response under simulated Groq failure. The local environment currently omits the explicit `GEMINI_FREE_PLAN` confirmation, so fallback was inactive in this run. |
| Google Sheets | Read the three existing private tabs using Google’s read-only scope. Found 15 unique December rows, six department summaries and 15 of 20 complete (75%). Repeat writes passed against simulated Google transport. The original hosted release synchronized this sheet twice. |
| CSV | Actual manager download returned HTTP 200 with 15 December data lines. Local tests verified column formatting, escaping, spreadsheet formula handling and employee denial. |

The [AI casebook](AI_EVALUATION.md) gives exact inputs and distinguishes model observations from server-side guarantees.

## F. Changed files

| Area | Important files and purpose |
| --- | --- |
| Entry and visual system | `src/app/login/page.tsx`, `components/login-form.tsx` and `src/app/globals.css` refine login hierarchy, score dates and the comparison table. |
| Reporting screens | The dashboard, directory, employee, analytics, report-actions and manager-pages components handle reporting periods, denominators and sync history. The overview-chart and performance-plot components use fixed axes. |
| Review editing | The review-form, review-loader and insights components handle prior-month comparison, stale suggestions, dated insights and deferred loading. |
| Backend and sample | `src/services/workspace.ts`, `src/lib/sample.ts`, `src/lib/http.ts`, the AI route, schemas and Copilot enforce query bounds, update fictional feedback and format grounded responses. `src/lib/review-validation.ts` contains input validation. Affected seed, API, sample and test imports use it directly. |
| QA and handoff | Playwright configuration and workspace tests, AI and Sheets integration tests, README, setup and AI design notes, screenshots, this report, evaluation casebook and submission guide. Git ignores assessment and assignment PDFs. |

## G. Release steps for the owner

1. Open the local read-only dashboard and review the [three-minute walkthrough](ASSESSMENT.md). Existing live seed rows keep their original narratives. Running the normal seed on a fresh workspace uses the revised comments. No migration or data reset is required for this code release.
2. If local Gemini fallback is wanted, confirm the Google AI Studio project is on the free plan with billing disabled, then set `GEMINI_FREE_PLAN=true` in the ignored local environment and restart. Groq and Sheets were already configured. Provider plan flags are administrator confirmations. [Groq rate limits](https://console.groq.com/docs/rate-limits) · [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing)
3. When ready to publish, create a branch in the existing private repository, review `git status`, commit the application, tests, screenshots and documentation, and push that branch. Open a pull request and wait for CI. No repository, environment or deployment changes were made remotely during refinement.
4. Verify the Vercel preview with its configured Supabase project. For write checks, use an isolated fictional workspace and designate a private test spreadsheet. Submit a pending review, verify it as the corresponding employee, then sync twice and compare the row count and timestamps. After the manager AI budget renews, verify the Coach, Auditor and Copilot via normal requests. Merge and promote after approving the preview, then check both demo logins on the production alias.

## H. Limitations and evaluator handoff

- **Engineering.** The database protects review ownership and audit events. A manager can append a Sheets status entry for their own account. For independent proof of export, inspect the actual spreadsheet. Directory score retrieval is capped at 1,000 rows and employee history at 120. Larger teams or long-lived records need pagination or a latest-per-employee database query.
- **Design.** The main layouts passed automated browser checks and desktop/mobile screenshots were inspected. Lighthouse’s dashboard accessibility score covers machine-detectable issues on that page. A screen-reader study and real-user testing remain outstanding.
- **Management.** A month’s average covers completed reviews for today’s active roster. Historical transfers and departures require dated team membership to reconstruct the original workforce. A shared demo review may already exist when an evaluator signs in.
- **Hiring evaluation.** The sample is always available for read-only browsing. AI quotas, private Google sharing and shared-account edits can affect the timed demonstration. The walkthrough includes alternatives for each. [Evaluator submission and walkthrough](ASSESSMENT.md)
