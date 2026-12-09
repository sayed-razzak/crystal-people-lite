# Crystal People (Lite)

**Better feedback. Stronger teams.**

Crystal People gives a cold-chain operations manager one place to record monthly reviews, see who still needs feedback, and prepare a report. Employees can see their own ratings and written feedback over time. This hiring assessment prototype uses 20 fictional Indian employees across seven departments.

## Try the demo

Choose **Explore as Manager** to see the team’s review progress, or **Explore as Employee** to see a personal performance timeline. Registration is unnecessary when demo sign-in is configured. The read-only sample opens directly. The hosted site reflects the latest deployed revision. [Hosted sign-in](https://crystal-people-lite-indol.vercel.app/login) · [Read-only sample](https://crystal-people-lite-indol.vercel.app/sample/dashboard) · [Three-minute walkthrough](docs/ASSESSMENT.md)

The personalised workspace uses **Rajesh Malhotra**, Operations Manager, and **Aarav Sharma**, Operations Executive (CP-001), for the two demo roles. Review examples cover dispatch, inventory, refrigeration maintenance, billing and other work relevant to the assessment. The roster and reporting structure are fictional. [Crystal Group’s public service overview](https://www.crystalgroup.in/)

## Application screenshots

![Team overview with monthly progress, rating trends and pending reviews](docs/screenshots/manager-dashboard.webp)

[Sign in](docs/screenshots/login.webp) · [Employee directory](docs/screenshots/employees.webp) · [Monthly review](docs/screenshots/review-workspace.webp) · [Employee dashboard](docs/screenshots/employee-dashboard.webp) · [Analytics and reporting](docs/screenshots/analytics.webp) · [Copilot](docs/screenshots/ai-copilot.webp) · [Mobile overview](docs/screenshots/mobile.webp)

The screenshots come from the revised app running against a local fictional-data fixture.

## What each role can do

| Area | Workflow |
| --- | --- |
| Manager | Open filtered lists from the overview, search by employee or department, rate output quality, attendance and teamwork, and submit or edit written feedback. |
| Employee | Read personal reviews, compare rating trends and revisit recorded manager feedback. |
| AI assistance | Feedback Coach proposes clearer wording. Consistency Auditor flags possible contradictions. Performance Insights summarises recorded scores, and Copilot answers scoped questions about reviewed records. All AI suggestions require human judgement. |
| Reporting | Export a filtered CSV or replace the selected month’s snapshot in three Google Sheets tabs. Supabase stores the official records, and repeated syncs replace values instead of appending duplicates. |
| Interface | Local SVG portraits, India-time greetings, native keyboard-accessible rating controls, responsive layouts and motion that follows system preferences. |

## Architecture and data

```mermaid
flowchart LR
    Browser["Manager or employee"] --> Next["Next.js pages and server routes"]
    Next --> Auth["Supabase Auth"]
    Next --> DB["Supabase PostgreSQL and RLS"]
    Next --> AI["Groq / optional Gemini fallback"]
    Next --> Sheets["Google Sheets API"]
    Next --> CSV["CSV download"]
```

Next.js and TypeScript power the routes and server rendering. React, Tailwind CSS, Radix UI and Lucide provide the interface. React Hook Form and Zod validate review inputs. Recharts and SVG render trends. The AI SDK calls configured providers from the server.

`profiles` links Supabase Auth identities to roles and display details. `employees` links staff codes, `departments` and managers. `monthly_reviews` enforces one review per employee and month. PostgreSQL Row Level Security limits records to each user’s scope, and `review_audit_logs` and `report_sync_logs` distinguish review edits from export activity. [Technical details](docs/TECHNICAL.md) · [AI design and evaluation](docs/AI_DESIGN.md)

## Set up locally

Use Node.js 24 or 26 and npm.

```sh
git clone https://github.com/sayed-razzak/crystal-people-lite.git
cd crystal-people-lite
npm ci
npm run dev
```

With default settings, visit the read-only sample at `http://localhost:3000/sample/dashboard`. For authenticated workflows, copy `.env.example` to `.env.local`, apply the SQL migrations in order, configure distinct demo passwords and run `npm run seed`. To update an existing fictional workspace, use `npm run seed -- --personalize` for a preview and add `--apply` after checking it. The update keeps account relationships and any manager-created or edited reviews. [Setup and release guide](docs/SETUP_AND_DEPLOYMENT.md)

| Configuration | Starter variables |
| --- | --- |
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| App and demo | `NEXT_PUBLIC_APP_URL`, `DEMO_MANAGER_PASSWORD`, `DEMO_EMPLOYEE_PASSWORD`, optional `DEMO_REVIEW_MONTH` |
| Administrator setup | `SUPABASE_SECRET_KEY` in the local administrator environment |
| Free AI | `AI_ENABLED`, `AI_FICTIONAL_DATA_ONLY`, `GROQ_API_KEY`, `GROQ_FREE_PLAN`, optional `GOOGLE_GENERATIVE_AI_API_KEY` and `GEMINI_FREE_PLAN` |
| Google Sheets | `GOOGLE_SHEETS_MANAGER_ID`, `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SHEETS_CLIENT_EMAIL`, `GOOGLE_SHEETS_PRIVATE_KEY` |

Keep private credentials in ignored local files or Vercel environment variables. The Supabase publishable key is intended for the data API and relies on RLS. The administrator key is used only for maintenance.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Tests run the SQL migrations in local PostgreSQL via PGlite and browser flows against an isolated Supabase HTTP fixture. Provider and spreadsheet response handling have integration tests with simulated services. Live AI and Sheets require configured accounts and free-tier capacity. [AI evaluation cases](docs/AI_EVALUATION.md)

The 9 December 2026 build passed lint, type checking, 46 unit and integration cases, 14 Chrome cases and the production build. Browser checks covered eight viewport widths from 320 to 1920 pixels. The revised local app also verified both Supabase demo logins, a manager CSV download and one live Groq employee insight. A read-only Google Sheets check confirmed the three export tabs. Sheets writes used a simulated transport during this verification, and Gemini fallback was inactive in the local configuration.

The prototype has shared fictional accounts and a small AI request budget. Historical reports use the current roster. Production use would warrant individual sign-in, historical assignments, a configurable review cycle and broader accessibility testing.

Author **Sayed Abdul Rajjak**. [GitHub profile](https://github.com/sayed-razzak)
