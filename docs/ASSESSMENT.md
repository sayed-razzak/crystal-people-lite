# Crystal People (Lite)

## Submission note

Crystal People helps a manager answer two monthly questions: who still needs a review, and what feedback will help each person next month? It brings review entry, employee history and reporting together for a fictional cold-chain logistics team of 20.

The manager selects an employee and month, scores output quality, attendance and teamwork from 1 to 5, and writes the feedback the employee will see. The form shows the previous month’s ratings and calculates the current overall score. Employees sign in to see their own reviews and timeline. A read-only sample gives evaluators access without an account. [Original hosted demo](https://crystal-people-lite-indol.vercel.app/login) · [Read-only workspace](https://crystal-people-lite-indol.vercel.app/sample/dashboard)

The Feedback Coach proposes wording for the manager to review. The Consistency Auditor can flag a low attendance score paired with a comment about attending every shift and show the original evidence. Employees can request development suggestions from their recent ratings. Managers can ask Copilot about completion, departments or recorded scores and open the source records. Saved reviews always reflect a human submission.

Supabase Auth establishes identity. PostgreSQL policies restrict employee reads and manager writes to the appropriate records. A unique employee–month constraint prevents duplicates, and a database trigger records edits. Reporting staff can download a CSV or refresh three tabs in a private Google Sheet. Repeated exports replace the managed snapshot, which keeps a monthly reconciliation from double-counting employees.

The demo has shared fictional accounts and a small AI budget. Historical reports use the current roster. For an organization rollout, I would prioritize individual identity, historical team assignments, independent assessment of AI feedback and accessibility sessions with managers and employees.

## Three-minute walkthrough

| Time | Action | What to look for |
| --- | --- | --- |
| 0:00–0:25 | From Login, choose **Explore as Manager**. Choose the seeded review month on the dashboard. | Completed plus pending equals the active roster. Note the completed count. |
| 0:25–1:05 | Open **Employees**, search **CP-001** (Maya Patel), and choose **Start review**. Try quality 4, attendance 1 and teamwork 4 with “Arrived on time for every scheduled shift. Shared the inventory handover with the next shift.” Choose **Check consistency**. | Inspect any quoted evidence. The AI can be unavailable when its daily quota is used. The form remains usable. |
| 1:05–1:35 | For a **pending** review, change attendance to 5 after checking the fictional evidence, add “Next month, document open variances before handover,” then submit. Return to the dashboard and refresh. | Completed increases by one. If Maya already has a recorded review, open it and skip the submission step. A shared account may already have completed this demonstration. |
| 1:35–2:00 | Sign out using the account menu, then **Explore as Employee**. Open Maya’s timeline. | Read the saved month, ratings and manager feedback. If AI quota permits, generate insights. |
| 2:00–2:35 | Return as manager. In **Analytics & Reports**, select the same month and download the CSV. In a designated demo sheet, choose **Sync to Google Sheets**. | Compare the exported record count and the Monthly Reviews, Department Summary and Review Progress tabs. Opening the private sheet requires Google sharing access. |
| 2:35–3:00 | In **AI Copilot**, select the same month and ask “What’s this month’s review completion rate?” Open its source link. | Compare the answer to the completion figure in Analytics. When the shared AI limit is reached, use Analytics directly. |

The screenshots and QA report document the refined application. Use an isolated configured workspace to rehearse both a new submission and a spreadsheet write without changing shared demo data.
