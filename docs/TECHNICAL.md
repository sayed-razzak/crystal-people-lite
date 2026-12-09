# Technical architecture

```mermaid
flowchart LR
  Browser["Manager or employee browser"] --> Next["Next.js pages and API routes"]
  Next --> Auth["Supabase Auth"]
  Next --> Database["Supabase PostgreSQL with RLS"]
  Next --> AI["AI gateway"]
  AI --> Groq["Groq"]
  AI --> Gemini["Gemini fallback"]
  Next --> Sheets["Google Sheets API"]
```

## Database and access

| Table | Responsibility |
| --- | --- |
| `profiles` | Maps an Auth user to an application role and display name, with optional designation, department and portrait key |
| `departments` | Defines the department names |
| `employees` | Maps each profile to a department, employee code, designation and manager |
| `monthly_reviews` | Stores one review per assigned employee and review month |
| `review_audit_logs` | Records the actor, action and changed field names transactionally |
| `report_sync_logs` | Stores each manager’s Sheets synchronization status and row count |
| `private.request_budgets` | Stores persistent demo, AI and sync request budgets |

Next.js derives identity from Supabase Auth and reads the role from the matching profile. Protected pages redirect users to their own workspace. Server routes check the role before operating. Application requests use the signed-in user's Supabase session, so PostgreSQL applies Row Level Security even to direct data API requests. Employees can read their own employee record and reviews. Managers can read assigned records and edit their assigned employees’ existing reviews. Only active employees can receive new reviews. Role changes and audit writes require trusted database access.

PostgreSQL validates explicit integer ratings from 1 to 5, nonblank feedback, valid review months, and the unique employee–month pair. A trigger updates the version timestamp and writes the audit record in the same transaction. The edit route uses the version from the displayed review to detect concurrent edits. Audit history stores changed field names without retaining old feedback.

The service-role-only `personalize_demo_workspace` function confirms the original Auth emails and ownership of all 20 demo employees. It updates profiles, department assignments and only demonstrably untouched seed comments in one transaction. Maintenance edits receive a distinct audit source and stay out of the manager’s recent-activity list. Normal seeding skips review records that already exist. The separate administrator reset command replaces the seeded review dataset and requires its own explicit confirmation. [Safe update procedure](SETUP_AND_DEPLOYMENT.md#update-an-existing-demo-workspace)

## Presentation and performance

The public sample and seeder share the fictional roster. Employee portraits map to stable staff codes, and the manager portrait uses a stored key. The app serves local circular SVGs with reserved dimensions and a generic illustrated fallback. Loading keeps navigation visible on manager routes while contextual skeletons fill in the requested layout. The login entrance and initial dashboard motion use small CSS transitions and respect the system’s reduced-motion setting.

Date labels and greetings use `en-IN` and Asia/Kolkata. The selected month remains a date-only value, and database timestamps remain UTC instants. Server components keep private credentials and report generation outside the browser. Independent roster, score and activity queries run together, and the review editor and detailed charts load on demand.

### 9 December 2026 measurements

The same local production-mode dashboard route was measured with Lighthouse 13.7.0 on one machine. Each score is a single lab observation.

| Measurement | Baseline | Personalised build |
| --- | ---: | ---: |
| Mobile performance | 93 | 92 |
| Desktop performance | 100 | 100 |
| Mobile largest contentful paint | 2.8 s | 3.1 s |
| Desktop largest contentful paint | 0.3 s | 0.3 s |
| Dashboard accessibility, both profiles | 100 | 100 |

The final desktop sign-in accessibility score was 100. Layout shift stayed below 0.001 on both dashboard profiles. Mobile LCP is above the 2.5-second target in this lab run.

## Reports

Capabilities are bound to the authenticated manager’s roster. Completion uses active employees and counts missing reviews as pending. Averages use recorded scores only. The overall employee score is the arithmetic mean of the three ratings and is calculated at read time. The review-month calendar follows Asia/Kolkata.

CSV respects department and month filters, escapes special characters, and neutralizes formula prefixes. The Sheets action exports the selected month across the manager’s team. The service account has the spreadsheet scope and access to one manager-bound destination. A single batch updates the three fixed tabs, replaces old cell values and preserves cells outside the managed columns. Strings use the Sheets API’s typed string representation. Google accepts the batch as one operation. The app records sync status separately, so a reporting failure cannot remove reviews.

Sync logs are operational records. The authenticated manager role can append a status record for its own account through the Data API, so treat a log entry as status information and verify the sheet directly for an external audit. The spreadsheet destination itself is set by the deployment configuration.

## HTTP routes

| Endpoint | Access | Operation |
| --- | --- | --- |
| `POST /api/auth` | Public | Email/password, limited demo sign-in, or sign-out |
| `POST /api/reviews` | Manager | Create a review |
| `PATCH /api/reviews/:id` | Manager | Update a review with its current version |
| `POST /api/ai` | Feature-specific | Request structured AI assistance |
| `GET /api/reports/csv` | Manager | Export filtered review records |
| `POST /api/reports/sheets` | Configured manager | Refresh the monthly reporting snapshot |

Mutations use bounded JSON bodies with origin checks. Error responses carry a stable code and a user-facing message. The sample has its own generated data path, exposes no authenticated records and never writes to Supabase.
