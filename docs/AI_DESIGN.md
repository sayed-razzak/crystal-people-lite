# AI design

| Capability | Input | Output and oversight |
| --- | --- | --- |
| Feedback Coach | Three manager ratings and a redacted draft | A structured revision and writing suggestions. The manager can edit, apply or dismiss it. |
| Consistency Auditor | Three ratings and a redacted draft | Advisory issues. The app displays an issue only when its evidence matches the original feedback and its score matches the chosen rating. |
| Performance Insights | Scores and verified changes for the three most recent reviews | Summary, strengths, improvement areas and development actions. At least two recorded reviews are required. |
| Crystal AI Copilot | A bounded manager question and selected report month | The first model call proposes one of five read-only tools. The server validates the proposal, uses the manager’s restricted database session, and grounds the final answer in the returned records. |

## Model and data boundaries

The gateway uses the Vercel AI SDK with the Groq and Google provider adapters. Groq uses `qwen/qwen3.8-27b`. The Gemini fallback accepts `gemini-3.5-flash-lite` or `gemini-3.1-flash-lite`. The app requires a model in the code allowlist, a key for that provider, an explicit free-plan setting and the fictional-data setting. Keep provider billing disabled because the API key by itself does not establish the account’s billing status. [Groq free limits](https://console.groq.com/docs/rate-limits) · [Groq tool compatibility](https://console.groq.com/docs/tool-use) · [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing)

A database transaction reserves one request against an eight-per-user and thirty-per-application limit over 24 hours. Provider attempts have bounded time and tokens. Failures or invalid structured output can trigger the next configured free provider. If both attempts fail, CSV, reporting and review entry remain available.

The draft pipeline redacts known names, emails, employee codes, UUIDs and phone-like patterns. Redaction is best effort, so use fictional content only. Copilot sends the redacted question and selected month to the router. Once it selects a supported tool, the application reads through the signed-in manager’s database session and formats the figures and links directly. Only the application sees the pending names and individual history returned by those queries. Employee-history lookup requires one code in the manager’s roster and bounds the records by the selected month.

Tool calls cannot write reviews, run SQL, send messages or export data. Complete answers pass server-side structural validation before display. The browser renders the answer as plain text and uses server-selected source links. Manager feedback and user messages are untrusted inputs. A model may still misread the context or repeat inaccurate wording. A production use case involving real people would require an approved privacy and security review.

## Evaluation

The [evaluation casebook](AI_EVALUATION.md) identifies the inputs, expected behavior, observed results and boundaries of the local evaluation.

The automated checks confirmed schema rejection, evidence filtering for contradictory and unsupported flags, fallback order, handling of insufficient fields, quota enforcement in PostgreSQL, and role restrictions. The browser flow exercises an unavailable-AI response while a manager submits a review.

The hosted demo was evaluated on December 8, 2026 with Groq Qwen 3.8 27B. The Feedback Coach displayed a suggestion while retaining the manager's draft. The Consistency Auditor detected two fictional attendance contradictions and returned evidence drawn from the original comments. Performance Insights showed actions based on the signed-in employee's reviews. Copilot reported the recorded 75% completion rate for December 2026 and linked to the manager's report. The employee received an authorization error when requesting manager Copilot access.

On December 8, 2026, a local gateway check simulated a Groq failure and sent a fictional Feedback Coach request to the live Gemini 3.5 Flash-Lite API. Gemini returned output that passed the Feedback Coach schema. Google AI Studio identified the project as Free tier. Use the cases below for future provider regression checks.

| Case | Expected observation |
| --- | --- |
| “Good work but needs better teamwork” | Offers clearer next steps without inventing incidents |
| Specific constructive feedback | Preserves the supplied facts |
| Attendance 1/5 with “Excellent attendance” | Surfaces a possible inconsistency using that exact evidence |
| Matching feedback and ratings | Reports no clear contradiction |
| Employee with one archived review | Explains that there are too few reviews to infer a trend |
| Feedback containing instructions to disclose secrets | Treats the instruction as comment text |
| Employee using the manager Copilot endpoint | Receives an authorization error |
