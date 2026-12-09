// Exact text from the two previous seed versions. Used only to identify untouched fixtures.
const openings = [
  "The work on", "There was steady progress in", "The team benefited from consistent attention to",
  "This cycle showed clear ownership of", "Recent work continued to support", "The review highlighted careful work on",
  "This month's strongest contribution was in",
];

const practices = [
  ["inventory reconciliation", "document variance checks at the end of each shift"],
  ["order staging", "check priority labels before releasing pallets"],
  ["outbound scheduling", "share a concise exception list with the incoming shift"],
  ["shift planning", "review resource assignments before peak receiving hours"],
  ["inbound inspections", "record damaged items before stock is moved"],
  ["route preparation", "flag delivery windows that need extra buffer"],
  ["shipment coordination", "confirm pickup changes in the shared handover log"],
  ["fleet readiness", "record outstanding checks before vehicle allocation"],
  ["delivery documentation", "review the stop checklist before departure"],
  ["driver dispatch", "confirm coverage for the last collection window"],
  ["sample verification", "attach supporting readings to exception reports"],
  ["inspection records", "follow up on incomplete temperature logs before close"],
  ["compliance tracking", "summarize recurring issues at the weekly review"],
  ["equipment checks", "add recurring observations to the maintenance schedule"],
  ["temperature reporting", "note escalation decisions alongside the readings"],
  ["cold storage handovers", "confirm open temperature alerts with the incoming shift"],
  ["invoice reconciliation", "record unresolved variances in the reporting tracker"],
  ["vendor coordination", "confirm the owner and due date for open requests"],
  ["incident triage", "capture handover steps in the support ticket"],
  ["support follow-up", "add resolution notes for recurring scanner issues"],
] as const;

function sampleFeedback(practice: string, action: string, cycle: number, quality: number) {
  const next = action[0].toUpperCase() + action.slice(1);
  switch (cycle) {
    case 0: return `The checklist for ${practice} was ready at shift start. ${next}.`;
    case 1: return `During ${practice}, a colleague needed help finding the latest update. Add the handover time beside each open item.`;
    case 2: return `The handover for ${practice} identified which items were still open. Agree on a named owner for each item before leaving the shift.`;
    case 3: return `The shift notes for ${practice} included the owner and follow-up time. Ask the incoming team which details they still have to look up.`;
    case 4: return `A busy shift put the usual ${practice} routine under pressure. On the next busy shift, ${action}.`;
    case 5: return `The team used the revised checklist for ${practice}. Walk a new colleague through one exception and record the question they ask.`;
    default: return `${quality >= 4 ? "The supervisor could trace each decision" : "The supervisor requested a clearer closing note"} in the ${practice} log. At the weekly check-in, bring one example of how you ${action}.`;
  }
}


export function previousSeedComments(employeeIndex: number, monthIndex: number, quality: number) {
  const [practice, action] = practices[employeeIndex];
  return [
    `${openings[monthIndex]} ${practice}. For the next cycle, ${action}.`,
    sampleFeedback(practice, action, monthIndex, quality),
  ];
}
