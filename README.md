# Crystal People (Lite)

**Better feedback. Stronger teams.**

Crystal People gives a cold-chain operations manager one place to record monthly reviews, see who still needs feedback, and prepare a report. Employees can see their own ratings and written feedback over time. This hiring assessment prototype uses 20 fictional Indian employees across seven departments.

## Try the demo

Choose **Explore as Manager** to see team review progress, or **Explore as Employee** to see a personal performance timeline. Both cards sign in through Supabase using server-side demo credentials. **Preview read-only workspace** opens a fictional sample when sign-in is unavailable. The hosted demo follows the latest Vercel deployment. [Hosted sign-in](https://crystal-people-lite-indol.vercel.app/login) · [Read-only sample](https://crystal-people-lite-indol.vercel.app/sample/dashboard) · [Three-minute walkthrough](docs/ASSESSMENT.md)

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
| AI assistance | Feedback Coach proposes clearer wording. Consistency Auditor flags possible contradictions. Performance Insights summarises personal ratings. Copilot answers follow-up questions about team performance and links to source records. All AI suggestions require human judgement. |
| Reporting | Export a filtered CSV or refresh the selected month’s report tables in Google Sheets. **Open Spreadsheet** goes to Monthly Reviews. Sheets shows employee designations, department averages, review statuses and timestamps in IST. |
| Interface | Local SVG portraits, India-time greetings, native keyboard-accessible rating controls, responsive layouts and motion that follows system preferences. |

## Try a Copilot conversation

Choose **AI Copilot** or **Ask Copilot** in the manager workspace. Choose a report month with recorded reviews and try these questions in the same conversation.

1. Which department had the highest average teamwork score this month?
2. Who had the highest teamwork score in that department?
3. Show their recorded scores over the last three months.
4. What should they work on next?

The server calculates scores, trends and review counts from the manager’s authorized records. Copilot labels feedback interpretation and proposed actions separately. Context uses up to three recent turns in the current session. Review periods are monthly, and qualitative analysis uses up to eight matching reviews. [AI design](docs/AI_DESIGN.md) · [Evaluation examples](docs/AI_EVALUATION.md#crystal-ai-copilot)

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

Google Sheets refreshes only the recognised report tables. A database cooldown limits overlapping syncs, and repeat exports update the same cells. Select a past month to export its history from Supabase. For hiring evaluators, use link-only **Viewer** access on the dedicated fictional workbook. [Spreadsheet setup and sharing](docs/SETUP_AND_DEPLOYMENT.md#3-google-sheets)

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

## Performance and caching

The avatars, company and loading logo, favicon, and login illustration use URLs versioned from the artwork's contents. The current version is cached for one year with `immutable`. Unversioned URLs and older version values are cached for seven days. A change to the artwork generates a new URL at build time. Next.js retains its built-in caching for hashed CSS, JavaScript, and fonts. Vercel serves the public assets through its CDN. [Next.js cache headers](https://nextjs.org/docs/app/api-reference/config/next-config-js/headers#cache-control) · [Vercel cache headers](https://vercel.com/docs/caching/cache-control-headers)

Authenticated pages, sign-in and sign-out responses, AI, CSV, and Sheets responses use `private, no-store`. Supabase reads are scoped to the current request and user, and Sheets sync reads fresh authorized review records. Saving a review refreshes the workspace's router cache. Sign-out returns to the login page with a full navigation.

Local Chrome production builds with fictional data, using the median of three repeat visits to the employee directory per viewport:

| Viewport | Artwork requests | Artwork transferred | Background route requests | DOMContentLoaded |
| --- | ---: | ---: | ---: | ---: |
| Desktop (1440 px) | 23 → 0 | 6,900 → 0 bytes | 28 → 4 | 74 → 48 ms |
| Mobile (390 px) | 13 → 0 | 3,900 → 0 bytes | 7 → 0 | 64 → 32 ms |

Normal refresh reused cached artwork in the same test. Hard refresh fetched artwork again. These timings describe local builds.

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

Browser checks cover eight viewport widths from 320 to 1920 pixels, both demo roles, role switching, review persistence and reporting access. The Sheets integration tests check repeated exports, range boundaries and formatting. The setup guide describes checks using a configured workbook and a signed-out browser.

The prototype has shared fictional accounts and a small AI request budget. Historical reports use the current roster. Production use would warrant individual sign-in, historical assignments, a configurable review cycle and broader accessibility testing.

Author **Sayed Abdul Rajjak**. [GitHub profile](https://github.com/sayed-razzak)
