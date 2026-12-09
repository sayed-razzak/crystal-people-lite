import type { DemoEmployeeCode } from "./demo-roster";
import type { Scores } from "./domain";

type ReviewNotes = {
  quality: [string, string, string];
  actions: [string, string, string, string];
};

const notes: Record<DemoEmployeeCode, ReviewNotes> = {
  "CP-001": {
    quality: [
      "The dispatch plan covered the scheduled loads, with one late dock change entered after release.",
      "Vehicle, dock and pickup changes were reconciled before releasing the dispatch plan.",
      "The dispatch log made the full sequence of gate changes easy to trace and caught two conflicting slots before release.",
    ],
    actions: ["Record the dock owner alongside each change.", "Share the open exceptions in the outgoing shift briefing.", "Add the reason when moving a priority load.", "Walk a new colleague through the dispatch release checklist."],
  },
  "CP-002": {
    quality: [
      "The main stock counts reconciled, but two pallet variances needed a second check.",
      "Cycle counts and variance notes were complete before the warehouse handover.",
      "The stock reconciliation caught a duplicate pallet movement and made the correction traceable to the source scan.",
    ],
    actions: ["Complete the variance note before closing the count.", "Flag discrepancies in the handover log with a named owner.", "Compare physical counts with the last scanner event before clearing an exception.", "Coach a new team member through one full reconciliation."],
  },
  "CP-003": {
    quality: [
      "The vehicle availability sheet was usable, though one readiness note needed clarification before allocation.",
      "Reefer readiness and service due dates were checked before the weekly fleet allocation.",
      "The fleet availability sheet anticipated downtime and gave dispatch verified backup options before the busy window.",
    ],
    actions: ["Add the pre-trip refrigeration check time to the readiness sheet.", "Record the vehicle owner when an allocation changes.", "Group recurring defects to discuss with maintenance.", "Review the standby vehicle plan with dispatch before the next peak day."],
  },
  "CP-004": {
    quality: [
      "Shipment tracking was maintained, but one delay ticket was closed without recording the callback.",
      "Shipment exceptions were logged with updated ETAs and clear escalation owners.",
      "The control tower log brought temperature alerts, revised ETAs and escalation decisions together for every priority shipment.",
    ],
    actions: ["Record the callback time before closing a ticket.", "Label temperature alerts with the person accepting the escalation.", "Add a short decision note beside each delayed shipment.", "Summarise the most frequent exceptions in the weekly control tower review."],
  },
  "CP-005": {
    quality: [
      "Most traffic slots matched the delivery plan. A revised collection still needed manual confirmation.",
      "Traffic allocations balanced the confirmed pickup windows and vehicle availability.",
      "The traffic plan resolved competing pickup slots early and gave drivers a clear alternate route for each affected load.",
    ],
    actions: ["Confirm changed time slots in writing before dispatch.", "Keep the driver contact and booking reference together.", "Document the reason for each route diversion.", "Review recurring loading delays with the transport team."],
  },
  "CP-006": {
    quality: [
      "Receiving and staging records met the daily requirement, with a few location labels corrected after the shift.",
      "Inbound checks and pallet locations were recorded before stock was moved to storage.",
      "Receiving checks caught a location mismatch and the staging record kept the affected pallets traceable through dispatch.",
    ],
    actions: ["Recheck location labels before moving pallets.", "Record physical damage in the receiving log with the affected batch.", "Compare the staging list with priority orders before release.", "Use the shift briefing to share how to handle one common labelling exception."],
  },
  "CP-007": {
    quality: [
      "The installation checklist covered the planned tests, though one acceptance reading was missing from the handover pack.",
      "Commissioning records included the temperature trends, test results and outstanding dependencies.",
      "The commissioning pack tied every acceptance criterion to a reading and gave operations a clear route for unresolved items.",
    ],
    actions: ["Capture test readings against the relevant acceptance criterion.", "Mark outstanding work with the owner and target date.", "Check that operations receives the latest as-built drawing.", "Review lessons from the cold-room commissioning with the site team."],
  },
  "CP-008": {
    quality: [
      "Reefer checks were completed, but a repeat alarm needed more detail in the service note.",
      "The service log recorded suction pressure and temperature readings before and after the intervention.",
      "The diagnostic notes traced a recurring refrigeration alarm to its cause and verified stable readings after the repair.",
    ],
    actions: ["Add the alarm sequence to the job sheet.", "Record the follow-up temperature reading after the unit stabilises.", "Flag repeat alarms for the next preventive maintenance round.", "Talk the next shift through the diagnostic checks used this month."],
  },
  "CP-009": {
    quality: [
      "Preventive checks progressed on schedule; one priority repair still needed a clear handover note.",
      "The maintenance plan documented completed checks and linked open jobs to the relevant assets.",
      "The maintenance plan caught recurring wear early and scheduled the repair around cold-room demand.",
    ],
    actions: ["Attach the equipment ID to each outstanding repair.", "Review the high-priority job list with operations before booking downtime.", "Separate recurring failures from one-off callouts in the service log.", "Check spare-part availability before the next planned maintenance window."],
  },
  "CP-010": {
    quality: [
      "The ledger reconciliation was usable, with a few freight entries sent back for supporting documents.",
      "The month-end reconciliation matched freight vouchers to the ledger and listed each open difference.",
      "The reconciliation traced each unusual charge to a supporting record and resolved priority differences before the reporting deadline.",
    ],
    actions: ["Match voucher references before posting adjustments.", "Give each open difference a follow-up owner.", "Record repeated coding errors for the month-end review.", "Share the completed checking sequence with the billing team."],
  },
  "CP-011": {
    quality: [
      "Monthly bills went out, but one storage line was held for an updated rate check.",
      "Invoice lines were checked against dispatch and storage records before billing.",
      "The billing review caught conflicting storage rates early and kept the supporting delivery records easy to retrieve.",
    ],
    actions: ["Confirm the applicable rate before releasing an adjustment.", "Attach the proof-of-delivery reference to the billing record.", "Flag disputed lines clearly on the billing handover sheet.", "Review recurring invoice corrections with Accounts."],
  },
  "CP-012": {
    quality: [
      "The collection tracker covered the main balances. Several promised payment dates needed clearer notes.",
      "The collection tracker reconciled receipts, client commitments and overdue items.",
      "The ageing review separated confirmed receipts from disputed invoices and gave Accounts a clear next action for each priority item.",
    ],
    actions: ["Record who confirmed each payment commitment.", "Separate disputed invoices from ordinary follow-ups.", "Add a next contact date to unresolved items.", "Review repeat disputes with billing before the next statement cycle."],
  },
  "CP-013": {
    quality: [
      "The dispatch screen fix addressed the reported error, though one retry scenario still needed a test.",
      "The workflow change included regression coverage and documented how the shipment status API handles retries.",
      "The release resolved duplicate shipment updates and gave support a tested rollback path with clear logs.",
    ],
    actions: ["Write a failing regression case before fixing each repeat bug.", "Document API retry behaviour alongside the change.", "Confirm the most common dispatch flow with an internal user.", "Review release errors and share any recurring patterns with Support."],
  },
  "CP-014": {
    quality: [
      "Scanner and workstation tickets were handled, with one repeat incident needing a more useful resolution note.",
      "Support tickets recorded the device, symptoms and steps used to restore warehouse access.",
      "The support record linked recurring scanner failures to a pattern and gave the warehouse team a verified workaround.",
    ],
    actions: ["Record the device ID before replacing or resetting hardware.", "Make each resolution note usable by the incoming support shift.", "Separate recurring scanner issues from one-off requests.", "Update the internal troubleshooting guide with a tested fix."],
  },
  "CP-015": {
    quality: [
      "Site documents were filed on time, although one approval trail needed a corrected reference.",
      "The document register linked current approvals and made the filing status easy for site teams to check.",
      "The register surfaced expiring documents early and made every updated approval easy to trace.",
    ],
    actions: ["Use the approval reference when updating each document.", "Record the owner of every open request.", "Check upcoming renewal dates with the site leads.", "Review the filing checklist with the people who use it each week."],
  },
  "CP-016": {
    quality: [
      "The process register covered the planned actions, but one approval sequence needed clarification.",
      "The workflow tracker showed who owned each action and where approvals were held up.",
      "The process review resolved a recurring handover gap and kept each revised step traceable to its approval.",
    ],
    actions: ["Show the current approver beside each pending item.", "Record a target date for actions handed to another team.", "Document one recurring handover delay and its cause.", "Check the revised process with the people who work through it."],
  },
  "CP-017": {
    quality: [
      "The proposal tracker was current, but one enquiry needed a clearer record of the client’s temperature range.",
      "Proposal inputs captured the customer’s required temperature range, expected volume and next contact date.",
      "The proposal tracker gave Sales and Operations a consistent view of customer requirements and kept two concurrent bids on schedule.",
    ],
    actions: ["Capture the customer’s storage temperature requirement in the enquiry note.", "Confirm due dates with the team preparing each quotation.", "Attach the latest operational assumptions to the proposal.", "Share a short checklist for incomplete enquiries before they enter quoting."],
  },
  "CP-018": {
    quality: [
      "Client visits and quotations were recorded; the next step on several leads needed a clearer date.",
      "The sales pipeline showed which quotations were active and when each client expected a response.",
      "The pipeline review matched each active proposal to a verified customer need and kept operations informed about likely volume.",
    ],
    actions: ["Add a dated next step after each meaningful client call.", "Flag capacity assumptions for an operations check.", "Record the client’s decision criteria before sending a revision.", "Review stalled enquiries and agree which ones to follow up first."],
  },
  "CP-019": {
    quality: [
      "Purchase orders were raised on schedule; one supplier quote needed a corrected part specification.",
      "Purchase records linked supplier quotes, approved specifications and expected delivery dates.",
      "The purchase file spotted a specification mismatch early and confirmed substitute stock with the requesting team before ordering.",
    ],
    actions: ["Match the part number to the approved specification before ordering.", "Record the supplier’s firm delivery date against the order.", "Flag any price or lead-time change to the requester.", "Review recurring quote corrections with the approved suppliers."],
  },
  "CP-020": {
    quality: [
      "Supplier follow-ups kept stock orders moving, although one delayed delivery needed a clearer escalation note.",
      "The procurement tracker showed which orders were confirmed and which materials were at risk of arriving late.",
      "The tracker found an early alternative for a critical part and kept the supplier commitment and approval trail together.",
    ],
    actions: ["Record the first escalation date when an order slips.", "Confirm critical stock availability before the maintenance window.", "Share revised supplier dates with the site team.", "Keep alternate supply options current for recurring shortages."],
  },
};

// The same scoring scale drives the wording for both fresh seeds and refreshed stock reviews.
export function demoFeedback(code: DemoEmployeeCode, monthIndex: number, scores: Scores) {
  const { quality, actions } = notes[code];
  const observation = quality[Math.max(0, Math.min(2, scores.output_quality - 3))];
  const step = actions[monthIndex < 2 ? 0 : monthIndex < 4 ? 1 : monthIndex < 6 ? 2 : 3];
  const collaboration = scores.teamwork >= 4
    ? "Handover updates gave colleagues enough detail to pick up open work."
    : "The handover met expectations, with scope for clearer ownership of open items.";
  const attendance = scores.attendance >= 4
    ? "Schedule updates were communicated promptly, which helped the team plan coverage."
    : "Attendance met expectations. Keep flagging any schedule changes early.";
  const context = monthIndex === 2 || monthIndex === 5 ? collaboration
    : monthIndex === 1 || monthIndex === 4 ? attendance : "";
  return [observation, context, step].filter(Boolean).join(" ");
}
