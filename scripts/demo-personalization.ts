import { demoRoster, demoManager } from "../src/lib/demo-roster";
import { shiftMonth } from "../src/lib/domain";
import { makeSampleData } from "../src/lib/sample";
import { previousSeedComments } from "./legacy-demo-feedback";

export function personalizationInput(month: string) {
  const fixture = makeSampleData(month);
  const employeeCodes = new Map(fixture.employees.map(({ id, employee_code }, index) => [id, { employee_code, index }]));
  const cycles = new Map(Array.from({ length: 7 }, (_, index) => [shiftMonth(month, index - 6), index]));
  return {
    manager_profile: demoManager,
    roster: demoRoster.map(([employee_code, full_name, department, designation, avatar_key]) =>
      ({ employee_code, full_name, department, designation, avatar_key })),
    feedback: fixture.reviews.map(({ employee_id, review_month, created_at, output_quality, attendance, teamwork, comment }) => {
      const { employee_code, index } = employeeCodes.get(employee_id)!;
      return {
        employee_code, review_month, seeded_at: created_at, output_quality, attendance, teamwork, comment,
        old_comments: previousSeedComments(index, cycles.get(review_month)!, output_quality),
      };
    }),
  };
}
