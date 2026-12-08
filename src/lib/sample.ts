import { currentMonth, shiftMonth, type Employee, type Profile, type Review } from "./domain";

export const demoManagerEmail = "manager@crystalpeople.example";
export const demoEmployeeEmail = "cp-001@crystalpeople.example";
export const sampleManager: Profile = {
  id: "10000000-0000-4000-8000-000000000001", full_name: "Alex Morgan", role: "manager",
};
const roster = [
  ["Maya Patel", "Warehouse Operations", "Inventory Coordinator"],
  ["Noah Reed", "Warehouse Operations", "Warehouse Associate"],
  ["Elena Torres", "Warehouse Operations", "Dispatch Coordinator"],
  ["Owen Brooks", "Warehouse Operations", "Shift Supervisor"],
  ["Aisha Khan", "Warehouse Operations", "Receiving Associate"],
  ["Liam Chen", "Transportation & Logistics", "Route Planner"],
  ["Priya Sharma", "Transportation & Logistics", "Logistics Coordinator"],
  ["Ethan Miller", "Transportation & Logistics", "Fleet Coordinator"],
  ["Sofia Nguyen", "Transportation & Logistics", "Transport Associate"],
  ["Oliver Grant", "Transportation & Logistics", "Dispatch Lead"],
  ["Anika Rao", "Quality Control", "Quality Analyst"],
  ["Lucas Bennett", "Quality Control", "Quality Inspector"],
  ["Zoe Martin", "Quality Control", "Compliance Assistant"],
  ["Rohan Desai", "Cold Chain Operations", "Refrigeration Technician"],
  ["Amelia Scott", "Cold Chain Operations", "Temperature Monitoring Lead"],
  ["Jordan Lee", "Cold Chain Operations", "Cold Storage Coordinator"],
  ["Isabel Flores", "Finance & Administration", "Accounts Associate"],
  ["Samira Ali", "Finance & Administration", "Administration Coordinator"],
  ["Daniel Kim", "IT & Support", "Systems Support Specialist"],
  ["Chloe Wright", "IT & Support", "Help Desk Associate"],
] as const;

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

export function makeSampleData(month = currentMonth()) {
  const employees: Employee[] = roster.map(([full_name, department, designation], index) => {
    const serial = String(index + 1).padStart(3, "0");
    return {
      id: `20000000-0000-4000-8000-000000000${serial}`,
      profile_id: `30000000-0000-4000-8000-000000000${serial}`,
      employee_code: `CP-${serial}`, full_name, department, designation, is_active: true,
    };
  });
  const pending = new Set([0, 6, 10, 15, 18]);
  const reviews: Review[] = Array.from({ length: 7 }, (_, index) => index - 6).flatMap((offset) =>
    employees.flatMap((employee, index) => {
      if (offset === 0 && pending.has(index)) return [];
      const review_month = shiftMonth(month, offset);
      const seasonal = [0, 1, 0, 1, 1, 1, 2][offset + 6];
      const output_quality = Math.min(5, 3 + Math.floor(((index * 7 + offset + 12) % 8 + seasonal) / 4));
      const attendance = 3 + ((index * 3 + offset + 12) % 10 >= (offset === -4 ? 8 : 4) ? 1 : 0) + (index % 4 === 0 ? 1 : 0);
      const teamwork = Math.min(5, 3 + Math.floor(((index * 4 + offset * 3 + 30) % 9 + (offset >= -2 ? 2 : 0)) / 4));
      const [practice, action] = practices[index];
      const stamp = `${review_month.slice(0, 7)}-${String(1 + Math.floor(index / 4)).padStart(2, "0")}T${String(8 + index % 8).padStart(2, "0")}:00:00Z`;
      return [{
        id: `40000000-0000-4000-8000-${review_month.replaceAll("-", "").slice(0, 6)}000${String(index + 1).padStart(3, "0")}`,
        employee_id: employee.id, review_month, output_quality, attendance, teamwork,
        comment: sampleFeedback(practice, action, offset + 6, output_quality),
        created_at: stamp, updated_at: stamp,
      }];
    }),
  );
  return { employees, reviews };
}
