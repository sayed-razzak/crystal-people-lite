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
| `profiles` | Maps an Auth user to an application role and display name |
| `departments` | Defines the department names |
| `employees` | Maps each profile to a department, employee code, designation and manager |
| `monthly_reviews` | Stores one review per assigned employee and review month |
| `review_audit_logs` | Records the actor, action and changed field names transactionally |
| `report_sync_logs` | Stores each manager’s Sheets synchronization status and row count |
| `private.request_budgets` | Stores persistent demo, AI and sync request budgets |

Next.js derives identity from Supabase Auth and reads the role from the matching profile. Protected pages redirect users to their own workspace. Server routes check the role before operating. Application requests use the signed-in user's Supabase session, so PostgreSQL applies Row Level Security even to direct data API requests. Employees can read their own employee record and reviews. Managers can read assigned records and edit their assigned employees’ existing reviews. Only active employees can receive new reviews. Role changes and audit writes require trusted database access.

PostgreSQL validates explicit integer ratings from 1 to 5, nonblank feedback, valid review months, and the unique employee–month pair. A trigger updates the version timestamp and writes the audit record in the same transaction. The edit route uses the version from the displayed review to detect concurrent edits. Audit history stores changed field names without retaining old feedback.

The demo reset RPC is available to the service role and checks all 20 seeded employee accounts and the demo manager before atomically restoring their reviews. Normal seeding skips review records that already exist. It leaves existing manager edits in place.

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
