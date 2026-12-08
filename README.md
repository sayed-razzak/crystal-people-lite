# Crystal People (Lite)

**Better feedback. Smarter reviews. Stronger teams.**

Crystal People is a hiring assessment prototype for Crystal Group. It gives a small cold-chain logistics team a single place to run monthly performance reviews, read feedback, and report on completion. All included people and records are fictional.

## Explore the workspace

Open the [live assessment demo](https://crystal-people-lite-indol.vercel.app/login) to sign in as a manager or employee. The separate [read-only sample](https://crystal-people-lite-indol.vercel.app/sample/dashboard) shows 20 fictional employees and 135 fictional reviews without signing in. A local run opens the read-only sample when Supabase credentials are absent.

![Crystal People dashboard at 1440 pixels](docs/screenshots/dashboard-1440.png)

[Mobile dashboard at 390 pixels](docs/screenshots/dashboard-390.png)

With Supabase configured, the home page opens sign-in. **Explore as Manager** signs in as Alex Morgan. **Explore as Employee** signs in as Maya Patel, employee CP-001. Maya begins with six historical reviews and is pending in the seeded current month, which makes her account suitable for demonstrating the complete review flow.

**Shared demo accounts can modify the live demonstration records.** Use the separate sample to browse without writing data. The database limits shared demo sign-in attempts, and an administrator can manually restore the fictional review dataset.

## Features

- Manager dashboard, employee directory, monthly review creation and explicit editing with audit history.
- Employee dashboard with recorded scores, monthly comparisons and a private feedback timeline.
- Feedback Coach, Consistency Auditor, Performance Insights and a read-only manager Copilot. AI runs on demand and managers retain control of official scores and text.
- Review completion, rating distribution, department comparisons, CSV download and a one-click Google Sheets snapshot.
- Responsive light theme with keyboard navigation, chart data tables and reduced-motion support.

## Local setup

Requires Node.js 24 LTS and npm.

```sh
npm ci
npm run dev
```

For live sign-in and persistence, copy `.env.example` to `.env.local`, apply both SQL migrations, and run `npm run seed`. See the [setup and deployment guide](docs/SETUP_AND_DEPLOYMENT.md) for account settings, credentials, AI, the reporting spreadsheet and the Vercel deployment procedure.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Vitest runs business logic tests and executes the Supabase SQL migrations against PostgreSQL in PGlite. Playwright builds with an isolated local Supabase HTTP fixture to exercise authentication, reviews, and responsive layouts. The deployment guide covers live integration checks.

Vitest passed 14 tests. Playwright passed 9 tests, including the manager-to-employee workflow and layout checks at 320, 360, 390, 768, 1024, 1280, 1440 and 1920 pixels.

Lighthouse 13.7.0 scored the hosted read-only dashboard 96 for performance, 100 for accessibility and 100 for best practices in its mobile lab run.

The Vercel release uses the free Supabase project in Mumbai. On December 8, 2026, live checks verified both demo logins, review submission and audit logging, duplicate rejection, employee data isolation, and manager CSV export. Public signups are disabled. All four AI features were tested with the configured Groq model on fictional data. The gateway also returned valid Feedback Coach output from the free Gemini 3.5 Flash-Lite model after a simulated Groq failure. The live manager synced the December 2026 report twice. The private spreadsheet retained 15 unique review rows across both runs and updated the department summary and review progress. The local Git repository includes the CI workflow and is ready to push when a GitHub remote is available.

## Engineering notes

- Stack includes Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui patterns, Lucide, Recharts, React Hook Form, Zod, Supabase Auth and PostgreSQL.
- [Technical architecture and database security](docs/TECHNICAL.md)
- [AI design and evaluation](docs/AI_DESIGN.md)
- [Setup and deployment](docs/SETUP_AND_DEPLOYMENT.md)

## Assessment submission

The Feedback Coach helps managers turn vague comments into practical next steps. The Consistency Auditor surfaces conflicting language and scores before employees read the review. Managers enter all official ratings themselves and choose whether to use suggested text. Google Sheets gives reporting teams a repeatable monthly snapshot while Supabase stores the official reviews.

With more time, add organization-managed sign-in and individual account onboarding, stronger report destination administration, a verified AI evaluation suite, and longitudinal organization membership. The shared demo is designed for fictional data and the Copilot handles each question independently, so include the relevant subject in follow-ups.
