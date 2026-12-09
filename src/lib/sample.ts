import { currentMonth, shiftMonth, type Employee, type Profile, type Review } from "./domain";
import { demoManager, demoRoster } from "./demo-roster";
import { demoFeedback } from "./demo-feedback";

export { demoEmployeeEmail, demoManagerEmail } from "./demo-roster";

export const sampleManager: Profile = {
  id: "10000000-0000-4000-8000-000000000001", role: "manager", ...demoManager,
};

export function makeSampleData(month = currentMonth()) {
  const employees: Employee[] = demoRoster.map(([employee_code, full_name, department, designation]) => {
    const serial = employee_code.slice(3);
    return {
      id: `20000000-0000-4000-8000-000000000${serial}`,
      profile_id: `30000000-0000-4000-8000-000000000${serial}`,
      employee_code, full_name, department, designation, is_active: true,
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
      const scores = { output_quality, attendance, teamwork };
      const stamp = `${review_month.slice(0, 7)}-${String(1 + Math.floor(index / 4)).padStart(2, "0")}T${String(8 + index % 8).padStart(2, "0")}:00:00Z`;
      return [{
        id: `40000000-0000-4000-8000-${review_month.replaceAll("-", "").slice(0, 6)}000${String(index + 1).padStart(3, "0")}`,
        employee_id: employee.id, review_month, output_quality, attendance, teamwork,
        comment: demoFeedback(demoRoster[index][0], offset + 6, scores),
        created_at: stamp, updated_at: stamp,
      }];
    }),
  );
  return { employees, reviews };
}
