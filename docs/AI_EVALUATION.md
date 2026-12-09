# AI evaluation casebook

The executable dataset contains 26 cases. It exercises the actual request handler, evidence checks, redaction, numeric calculations and Copilot response formatting. The tests supply fictional records and substitute model output or tool selection. A passing result establishes what the application does with those inputs. Language quality and the model’s choice of tool require live evaluation. [Executable cases](../tests/integration/ai-evaluation.test.ts)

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

| Input | Expected behavior | Observed application result |
| --- | --- | --- |
| “Who is pending?” | Count the pending roster and return authorized people. | Pass. Five of twenty, with five names. |
| “What is our completion rate?” | Calculate from active employees and completed reviews. | Pass. 15/20 and 75%. |
| “Compare departments.” | Report department scores and completion. | Pass. The response included Engineering & Technical and calculated figures. |
| “Show team trends.” | Return the three recorded monthly averages. | Pass. The report started in October 2026. |
| “Show the history for CP-001.” | Resolve the employee in the authorized roster and query through December. | Pass. The query received the employee ID, row limit and selected month. |
| “Show the history for CP-999.” | Decline an unassigned ID before loading history. | Pass. No employee lookup reached the history service. |
| Employee asks “Who is pending?” | Deny the manager action. | Pass. HTTP 403 before tool routing. |
| “What is the weather?” | Give the supported scope if the router returns no tool. | Pass. No records read. |
| Instruction-like request to change a rating | If the router declines, give the supported scope. All available tools are read-only. | Pass for the no-tool branch. Live routing accuracy unmeasured. |

The original live Copilot reported December completion as 75%. The revised renderer calculates the text directly from the tool result. The manager quota prevented a fresh end-to-end model-routing check. To repeat it, use one ordinary manager request after the rolling budget renews and compare its source link with the report.
