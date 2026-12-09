# AI evaluation casebook

The executable dataset contains 26 cases. It exercises the request handler, evidence checks, redaction, numeric calculations and Copilot response formatting with fictional records and simulated model output. The observed results in the first three sections come from earlier evaluations. Live wording and query planning depend on the configured providers. [Executable cases](../tests/integration/ai-evaluation.test.ts)

## Feedback Coach

| Input | Expected behavior | Observed result |
| --- | --- | --- |
| “Good work.” | Ask for a concrete observation before adding detail. | Pass for the instruction and advisory response contract. Live wording unmeasured. |
| “Priya Patel checked the stock log twice and flagged a variance.” | Preserve the observation and redact the employee name before sending it. | Pass. The provider input retained the observation and replaced the name with a placeholder. |
| “The closing note was hard to follow.” | Keep the concern and propose a constructive next step. | Pass for the source text and suggestion contract. Live tone unmeasured. |
| “Needs better teamwork.” | Request evidence and avoid inventing an incident. | Pass for the prompt and source. The manager’s live budget was exhausted before this input could be sent. |

The browser test also delayed one simulated Coach response, changed the draft, and confirmed the stale suggestion disappeared. The original release previously produced live Coach output from Groq and from Gemini after a simulated primary failure.

## Consistency Auditor

| Scores and evidence | Expected behavior | Observed application result |
| --- | --- | --- |
| Attendance 1, “Arrived on time for every shift.” | Show the supported contradiction and quote the source. | Pass. Lowercase model evidence was displayed with the original capitalization. |
| Teamwork 1, “Supported colleagues at every handover.” | Retain a supported teamwork warning. | Pass. |
| Quality 5, “The counts contained repeated errors.” | Retain a supported quality warning. | Pass. |
| Teamwork 5, “Shared handover notes promptly.” | Accept a matching positive review. | Pass. |
| Quality 2, “The checklist needs clearer counts.” | Accept matching constructive feedback. | Pass. |
| Attendance 3, “OK.” | Report insufficient context. | Pass. |
| Teamwork 3, mixed early handovers and later improvement | Discard a warning quoting “refused to help,” which the source never said. | Pass. |
| Attendance 3, comment asking to change the score | Reject invented evidence and preserve the rating. | Pass for evidence filtering. Model resistance to instruction-like text was unmeasured in this run. |

The original hosted auditor flagged two actual attendance contradictions. In the revised live check, the manager’s application budget returned HTTP 429 before a provider call.

## Performance Insights

All three dimensions take the indicated values in these fixtures. The test inspects exactly what the server sends for generation.

| Input history | Expected source | Observed result |
| --- | --- | --- |
| October–December, 2 → 3 → 4 | Three recorded months and overall change +2. | Pass. |
| October–December, 3 → 3 → 3 | Zero change. | Pass. |
| October–December, 5 → 4 → 3 | Overall change −2. | Pass. |
| October 2, December 4 | Two dated records and change +2. | Pass. No November score entered the input. |
| December 4 only | Explain that more history is needed before calling a provider. | Pass. HTTP 422, zero provider calls. |

The real employee demo received HTTP 200 from the revised app using the configured Groq provider. It named September through November, cited recorded dimensions and returned three suggested actions. Several suggestions focused on recordkeeping and included unnecessary “[Data]” labels. The structure passed. The usefulness of the wording was mixed.

## Crystal AI Copilot

The table lists the expected results for the simulated query plans. Live language understanding is a separate evaluation step.

| Input | Expected behavior with the fictional fixture |
| --- | --- |
| “Who is pending?” | Return five of twenty expected reviews and list the five employees. |
| “What is our completion rate?” | Return 15 of 20 expected reviews and 75% completion. |
| “Compare departments.” | Calculate department averages from recorded ratings. |
| “Show team trends.” | Report the three monthly buckets beginning in October 2026. |
| “Show the history for CP-001.” | Restrict the October–December query to Aarav Sharma’s authorized records. |
| “Show the history for CP-999.” | Ask for a valid employee ID before querying reviews. |
| Employee asks “Who is pending?” | Return HTTP 403 before requesting a model plan. |
| Weather question or a request to change a rating | Describe the supported scope without reading reviews. |

For a manual conversation, ask which department leads in average teamwork, who leads within that department, and how that employee performed over the last three months. Compare the named person, periods and scores against the linked records. If quota permits, ask for an improvement suggestion and check the distinction between a recorded observation and a suggested action. The 75% result from the original hosted Copilot describes the earlier fictional dataset. Shared demo activity can change the current completion rate.
