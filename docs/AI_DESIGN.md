# AI design

| Capability | Input | Output and oversight |
| --- | --- | --- |
| Feedback Coach | Three manager ratings and a redacted draft | A structured revision and writing suggestions. The manager can edit, apply or dismiss it. |
| Consistency Auditor | Three ratings and a redacted draft | Advisory issues. The app displays an issue only when its evidence matches the original feedback and its score matches the chosen rating. |
| Performance Insights | Scores and verified changes for the three most recent reviews | Summary, strengths, improvement areas and development actions. At least two recorded reviews are required. |
| Crystal AI Copilot | A manager question, selected report month and up to three recent turns | A validated query plan drives read-only performance reports. The server computes figures, and an optional model pass interprets feedback or suggests development actions. |

## Model and data boundaries

The gateway uses the Vercel AI SDK with the Groq and Google provider adapters. Groq uses `qwen/qwen3.8-27b`. The Gemini fallback accepts `gemini-3.5-flash-lite` or `gemini-3.1-flash-lite`. The app requires a model in the code allowlist, a key for that provider, an explicit free-plan setting and the fictional-data setting. Keep provider billing disabled because the API key by itself does not establish the account’s billing status. [Groq free limits](https://console.groq.com/docs/rate-limits) · [Groq tool compatibility](https://console.groq.com/docs/tool-use) · [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing)

A database transaction reserves one request against an eight-per-user and thirty-per-application limit over 24 hours. Provider attempts have bounded time and tokens. Failures or invalid structured output can trigger the next configured free provider. If both attempts fail, CSV, reporting and review entry remain available.

The draft pipeline redacts known names, emails, employee codes, UUIDs and phone-like patterns. Copilot maps known employees to temporary references for the planning call. It sends the question, report month, department and job title labels, and a bounded summary of the current conversation. Redaction is best effort, so use fictional content only. Conversation context lives in the current panel and clears when the user signs out or starts over.

The server validates the plan and resolves employee references against the manager’s visible roster. Each read uses the signed-in Supabase session and filters by the resolved employees and review months. Reports cover up to two periods of 36 months each. The server calculates averages, rankings, changes and completion from recorded scores and returns source links selected by the application. Large queries must narrow their scope before a complete calculation can be returned.

Score and status questions use one model pass under normal conditions. When the manager asks for interpretation, the second pass can use up to eight matching review records with redacted feedback. The server checks displayed excerpts against those records and labels interpretations and recommendations for manager review. The server holds database credentials and executes the defined read queries. The browser renders plain text. Manager feedback and conversation text are untrusted inputs.

## Evaluation

The [evaluation casebook](AI_EVALUATION.md) identifies the inputs, expected behavior, observed results and boundaries of the local evaluation.

The automated checks confirmed schema rejection, evidence filtering for contradictory and unsupported flags, fallback order, handling of insufficient fields, quota enforcement in PostgreSQL, and role restrictions. The browser flow exercises an unavailable-AI response while a manager submits a review.

The December 8, 2026 hosted evaluation covered the previous Copilot release with Groq Qwen 3.8 27B. It returned the recorded 75% completion rate and a report link, and an employee received an authorization error for the manager action. The same evaluation covered Coach suggestions, Auditor evidence and personal Performance Insights. The updated Copilot casebook includes both simulated query plans and suggested checks for a manager to run when provider quota is available.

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
