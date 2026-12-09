# Crystal People (Lite)

## Submission note

Crystal People helps a manager answer two monthly questions: who still needs a review, and what feedback will help each person next month? It brings review entry, employee history and reporting together for a fictional cold-chain logistics team of 20.

The manager selects an employee and month, scores output quality, attendance and teamwork from 1 to 5, and writes the feedback the employee will see. The form shows the previous month’s ratings and calculates the current overall score. Employees sign in to see their own reviews and timeline. A read-only sample gives evaluators access without an account. [Hosted demo](https://crystal-people-lite-indol.vercel.app/login) · [Read-only workspace](https://crystal-people-lite-indol.vercel.app/sample/dashboard)

The Feedback Coach proposes wording for the manager to review. The Consistency Auditor can flag a low attendance score paired with a comment about attending every shift and show the original evidence. Employees can request development suggestions from their recent ratings. Managers can ask Copilot about review progress, compare recorded scores and follow up about a department or employee in the same conversation. Copilot links to source records and labels its proposed actions. Saved reviews always reflect a human submission.

Supabase Auth establishes identity. PostgreSQL policies restrict employee reads and manager writes to the appropriate records. A unique employee–month constraint prevents duplicates, and a database trigger records edits. Reporting staff can download a CSV or refresh three reporting tables in a dedicated fictional workbook. Repeated exports update the same cells, which keeps a monthly reconciliation from double-counting employees.

The demo has shared fictional accounts and a small AI budget. Historical reports use the current roster. For an organization rollout, I would prioritize individual identity, historical team assignments, independent assessment of AI feedback and accessibility sessions with managers and employees.

## Three-minute walkthrough

| Time | Action | What to look for |
| --- | --- | --- |
| 0:00–0:25 | Choose **Explore as Manager** to open Rajesh Malhotra’s overview. Choose the seeded review month. | Completed plus pending equals the active roster. Note the completed count. |
| 0:25–1:05 | Open **Pending reviews** on the overview and find **CP-001** (Aarav Sharma). Choose **Start review**. Enter quality 4, attendance 1 and teamwork 4 with “Arrived on time for every scheduled shift. Shared the dispatch exceptions with the next shift.” Try **Check consistency** if AI is available. | Inspect any quoted evidence. The form still accepts manager feedback when the AI quota is used. |
| 1:05–1:35 | For a pending review, change attendance to 5 after checking the fictional evidence. Add “Next month, record the dock owner beside each late change.” Submit, then open the saved review from the confirmation. | Return to the overview to see the completion count increase by one. If Aarav already has a recorded review in the shared demo, open it and skip submission. |
| 1:35–2:00 | Sign out using the account menu, then **Explore as Employee**. Open Aarav’s timeline. | Read the saved month, ratings and manager feedback. If AI quota permits, generate insights. |
| 2:00–2:35 | Return as manager. In **Analytics & Reports**, select the same month and download the CSV. In a designated demo sheet, choose **Sync to Google Sheets**. | Compare the exported record count and the Monthly Reviews, Department Summary and Review Progress tabs. Opening the private sheet requires Google sharing access. |
| 2:35–3:00 | In **AI Copilot**, select the same month and ask “What’s this month’s review completion rate?” Follow up with “Who is still pending?” if quota allows. | Compare the answer and source link with Analytics and the pending roster. When the shared AI limit is reached, use Analytics directly. |

The names in this walkthrough apply to the personalised release. The in-app **Quick start** opens from Team Overview. Use an isolated configured workspace to rehearse a new submission and spreadsheet export.
