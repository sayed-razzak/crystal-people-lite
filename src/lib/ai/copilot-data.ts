import "server-only";
import { average, percentage } from "@/lib/analytics";
import { dimensions, monthLabel, overall, shiftMonth, type Employee, type ReviewScore } from "@/lib/domain";
import { AppError } from "@/lib/http";
import type { Database } from "@/lib/supabase";
import { reviewScores } from "@/services/workspace";
import { periodMonths, type CopilotGroup, type CopilotMetric, type CopilotPeriod, type CopilotQuery } from "./copilot-query";
import type { CopilotFocus } from "./schemas";

const MAX_RANKED_ROWS = 20;
const DEFAULT_DISPLAY_ROWS = 12;

export function metricLabel(metric: CopilotMetric) {
  return dimensions.find(({ key }) => key === metric)?.label ?? "Overall";
}

export function reviewMonthLabel(month: string) {
  return `${monthLabel(month)} ${month.slice(0, 4)}`;
}

function periodLabel({ from, through }: CopilotPeriod) {
  return from === through ? reviewMonthLabel(from) : `${reviewMonthLabel(from)} to ${reviewMonthLabel(through)}`;
}

function inPeriod(review: ReviewScore, { from, through }: CopilotPeriod) {
  return review.review_month >= from && review.review_month <= through;
}

export async function readCopilotScores(db: Database, query: CopilotQuery) {
  const employeeIds = query.employees.map(({ id }) => id);
  if (employeeIds.length > 150) throw new AppError(422, "REVIEW_SCOPE_TOO_LARGE", "Choose a department, job title or fewer employees.");
  const [first, second] = [...query.periods].sort((a, b) => a.from.localeCompare(b.from));
  const windows = second && second.from <= shiftMonth(first.through, 1)
    ? [{ from: first.from, through: first.through > second.through ? first.through : second.through }]
    : query.periods;
  const results = await Promise.all(windows.map(({ from, through }) => reviewScores(db, from, through, employeeIds)));
  return [...new Map(results.flat().filter((record) => employeeIds.includes(record.employee_id) &&
    query.periods.some((period) => inPeriod(record, period))).map((record) => [record.id, record])).values()];
}

function score(review: ReviewScore, metric: CopilotMetric) {
  return metric === "overall" ? overall(review) : review[metric];
}

function mean(reviews: ReviewScore[], metric: CopilotMetric) {
  return average(reviews.map((review) => score(review, metric)));
}

function change(reviews: ReviewScore[], metric: CopilotMetric, periods: CopilotPeriod[]) {
  if (periods.length === 2) {
    const [first, last] = periods;
    const from = mean(reviews.filter((review) => inPeriod(review, first)), metric);
    const through = mean(reviews.filter((review) => inPeriod(review, last)), metric);
    return from === null || through === null ? null : { first: periodLabel(first), last: periodLabel(last), value: +(through - from).toFixed(10) };
  }
  const months = [...new Set(reviews.map((review) => review.review_month))].sort();
  if (months.length < 2) return null;
  const first = mean(reviews.filter((review) => review.review_month === months[0]), metric)!;
  const last = mean(reviews.filter((review) => review.review_month === months.at(-1)), metric)!;
  return { first: reviewMonthLabel(months[0]), last: reviewMonthLabel(months.at(-1)!), value: +(last - first).toFixed(10) };
}

function scoreText(value: number) {
  return `${value.toFixed(2)}/5`;
}

function scoresText(metrics: CopilotMetric[], value: (metric: CopilotMetric) => number) {
  return metrics.map((metric) => `${metricLabel(metric)} ${scoreText(value(metric))}`).join(", ");
}

function matches(conditions: CopilotQuery["conditions"], value: (condition: CopilotQuery["conditions"][number]) => number | null) {
  return conditions.every((condition) => {
    const score = value(condition);
    if (score === null) return false;
    const actual = +score.toFixed(10);
    switch (condition.op) {
      case "eq": return actual === condition.value;
      case "gt": return actual > condition.value;
      case "gte": return actual >= condition.value;
      case "lt": return actual < condition.value;
      case "lte": return actual <= condition.value;
    }
  });
}

function selectRows<T>(items: T[], query: CopilotQuery, getValue: (item: T) => number | null) {
  const limit = query.limit ?? DEFAULT_DISPLAY_ROWS;
  if (!query.order) return items.slice(0, limit);
  const values = items.flatMap((item) => {
    const value = getValue(item);
    return value === null ? [] : [{ item, value: +value.toFixed(10) }];
  });
  values.sort((a, b) => query.order === "lowest" || query.order === "declining" ? a.value - b.value : b.value - a.value);
  if (query.order === "extremes") {
    const low = values.at(-1)?.value;
    const high = values[0]?.value;
    if (low === high) return values.slice(0, MAX_RANKED_ROWS).map(({ item }) => item);
    const top = values.filter(({ value }) => value === high).slice(0, MAX_RANKED_ROWS / 2);
    const bottom = values.filter(({ value }) => value === low).slice(0, MAX_RANKED_ROWS - top.length);
    return [...top, ...bottom].map(({ item }) => item);
  }
  const cutoff = values[limit - 1]?.value;
  return values.filter(({ value }, index) => index < limit || value === cutoff).slice(0, MAX_RANKED_ROWS).map(({ item }) => item);
}

type Evidence = { lines: string[]; groups: CopilotGroup[]; rows: ReviewScore[]; people: Employee[]; list?: Employee[] };

function completion(query: CopilotQuery, reviews: ReviewScore[]): Evidence {
  const lastPeriod = query.periods.at(-1)!;
  const summaries = query.groups.map((group) => {
    const ids = new Set(group.employees.map(({ id }) => id));
    const rows = reviews.filter((review) => ids.has(review.employee_id));
    function totals(period: CopilotPeriod) {
      const total = group.employees.length * periodMonths(period).length;
      const completed = rows.filter((review) => inPeriod(review, period)).length;
      return { total, completed, pending: total - completed };
    }
    const last = totals(lastPeriod);
    const value = last.total ? query.status === "pending" ? last.pending : last.completed / last.total : null;
    return { group, rows, totals, value };
  });
  const chosen = selectRows(summaries, query, (summary) => summary.value);
  const lines = chosen.flatMap(({ group, totals }) => query.periods.map((period) => {
    const { total, completed, pending } = totals(period);
    const label = `${group.label}, ${periodLabel(period)}`;
    if (!total) return `${label}: no employees match this scope.`;
    if (query.status === "pending") return `${label}: ${pending} of ${total} expected reviews are pending.`;
    return `${label}: ${completed} of ${total} expected reviews are complete (${percentage(completed, total)}%). ${pending} pending.`;
  }));
  if (chosen.length < summaries.length) lines.push(`Showing ${chosen.length} of ${summaries.length} groups.`);
  if (query.periods.some(({ from, through }) => from !== through)) {
    lines.push("Completion uses one expected review per employee per month, based on the current roster.");
  }
  const groups = chosen.map(({ group }) => group);
  const rows = [...new Set(chosen.flatMap((entry) => entry.rows))];
  if (!query.includePeople && (query.status !== "pending" || !query.analysis.length)) return { lines, groups, rows, people: [] };
  const months = [...new Set(query.periods.flatMap(periodMonths))].sort();
  const reviewed = new Set(rows.map((row) => `${row.employee_id}:${row.review_month}`));
  const statusByEmployee = [...new Set(groups.flatMap((group) => group.employees))].flatMap((person) => {
    const completed = months.filter((month) => reviewed.has(`${person.id}:${month}`));
    const pending = months.filter((month) => !reviewed.has(`${person.id}:${month}`));
    const details = [query.status !== "pending" && completed.length ? `complete in ${completed.map(reviewMonthLabel).join(", ")}` : "",
      query.status !== "completed" && pending.length ? `pending in ${pending.map(reviewMonthLabel).join(", ")}` : ""].filter(Boolean);
    return details.length ? [{ person, detail: details.join(" · ") }] : [];
  });
  const limit = query.limit ?? MAX_RANKED_ROWS;
  const shown = statusByEmployee.slice(0, limit);
  const people = shown.map(({ person }) => person);
  const pendingIds = new Set(people.map(({ id }) => id));
  const feedbackRows = query.status === "pending" ? rows.filter((row) => pendingIds.has(row.employee_id)) : rows;
  if (!query.includePeople) return { lines, groups, rows: feedbackRows, people: [] };
  const list = months.length === 1 && query.status !== "all" ? people : undefined;
  if (!list) lines.push(...shown.map(({ person, detail }) => `${person.full_name} (${person.employee_code}): ${detail}.`));
  if (shown.length < statusByEmployee.length) lines.push(`Showing ${shown.length} of ${statusByEmployee.length} matching employees.`);
  return { lines, groups, rows: feedbackRows, people, list };
}

function performance(query: CopilotQuery, reviews: ReviewScore[]): Evidence {
  const primary = query.metrics[0];
  const lastPeriod = query.periods.at(-1)!;
  const orderByChange = query.order === "improving" || query.order === "declining";
  const wantsChange = orderByChange || query.showChange || query.conditions.some(({ on }) => on === "change");
  const recordConditions = query.conditions.filter(({ on }) => on === "record");
  const summaryConditions = query.conditions.filter(({ on }) => on !== "record");
  const filtered = reviews.filter((review) => matches(recordConditions, ({ metric }) => score(review, metric)));
  const groups = query.view === "records" && summaryConditions.length
    ? query.employees.map((person) => ({ label: person.full_name, employees: [person] })) : query.groups;
  const summaries = groups.flatMap((group) => {
    const ids = new Set(group.employees.map(({ id }) => id));
    const rows = filtered.filter((record) => ids.has(record.employee_id));
    const last = rows.filter((row) => inPeriod(row, lastPeriod));
    const movement = wantsChange ? change(rows, primary, query.periods) : null;
    if (query.order === "improving" && (movement?.value ?? 0) <= 0) return [];
    if (query.order === "declining" && (movement?.value ?? 0) >= 0) return [];
    if (!matches(summaryConditions, ({ on, metric }) => on === "change" ? change(rows, metric, query.periods)?.value ?? null : mean(last, metric))) return [];
    return [{ group, rows, movement, rank: orderByChange ? movement?.value ?? null : mean(last, primary) }];
  });
  if (query.view === "records") {
    const ordered = [...new Set(summaries.flatMap(({ rows }) => rows))].sort((a, b) => b.review_month.localeCompare(a.review_month));
    const rows = selectRows(ordered, query, (record) => score(record, primary));
    const roster = new Map(query.employees.map((person) => [person.id, person]));
    const people = [...new Set(rows.map((row) => roster.get(row.employee_id)!))];
    const lines = rows.map((row) => {
      const person = roster.get(row.employee_id)!;
      return `${person.full_name} (${person.employee_code}), ${reviewMonthLabel(row.review_month)}: ${scoresText(query.metrics, (metric) => score(row, metric))}.`;
    });
    if (lines.length) lines.unshift(`Recorded reviews for ${query.periods.map(periodLabel).join(" and ")}`);
    if (query.showChange) {
      for (const { group, movement } of summaries) {
        if (movement) lines.push(`${group.label}: ${metricLabel(primary).toLowerCase()} changed ${movement.value.toFixed(2)} points from ${movement.first} to ${movement.last}.`);
      }
      if (!summaries.some(({ movement }) => movement)) lines.push("There are too few recorded months or periods to calculate a change.");
    }
    if (query.employees.length === 1 && !query.conditions.length && ordered.length) {
      const recorded = new Set(ordered.map(({ review_month }) => review_month));
      const missing = [...new Set(query.periods.flatMap(periodMonths))].filter((month) => !recorded.has(month));
      if (missing.length) lines.push(`No recorded review in ${missing.map(reviewMonthLabel).join(", ")}.`);
    }
    if (rows.length < ordered.length) lines.push(`Showing ${rows.length} of ${ordered.length} matching reviews.`);
    return { lines, groups: summaries.map(({ group }) => group), rows, people };
  }
  const chosen = selectRows(summaries, query, ({ rank }) => rank);
  const lines: string[] = [];
  const displayed: typeof chosen = [];
  for (const entry of chosen) {
    const { group, rows, movement } = entry;
    displayed.push(entry);
    if (query.view === "trend") {
      const months = [...new Set(query.periods.flatMap(periodMonths))].sort();
      lines.push(group.label);
      for (const month of months) {
        const records = rows.filter((row) => row.review_month === month);
        lines.push(`${reviewMonthLabel(month)}: ${records.length ? scoresText(query.metrics, (metric) => mean(records, metric)!) : "no matching reviews"}.`);
        if (lines.length >= 38) break;
      }
    } else {
      for (const period of query.periods) {
        const records = rows.filter((row) => inPeriod(row, period));
        const facts = records.length ? `${scoresText(query.metrics, (metric) => mean(records, metric)!)} (${records.length} recorded ${records.length === 1 ? "review" : "reviews"})` : "no matching reviews";
        lines.push(`${group.label}, ${periodLabel(period)}: ${facts}.`);
      }
    }
    if (movement) {
      const delta = `${movement.value > 0 ? "+" : ""}${movement.value.toFixed(2)}`;
      lines.push(`${metricLabel(primary)} changed ${delta} points from ${movement.first} to ${movement.last}.`);
    }
    if (lines.length >= 38) {
      lines.push("Additional details are available in the source records.");
      break;
    }
  }
  if (query.periods.length > 1 && query.order && !orderByChange) lines.push(`Ordered by ${metricLabel(primary).toLowerCase()} in ${periodLabel(lastPeriod)}.`);
  if (displayed.length && displayed.length < summaries.length) lines.push(`Showing ${displayed.length} of ${summaries.length} groups.`);
  if (wantsChange && !displayed.some(({ movement }) => movement)) {
    lines.push(query.periods.length === 2 ? "No matching change was found. Both periods need recorded scores."
      : "No matching change was found. A change requires scores in at least two distinct months.");
  }
  return { lines, groups: displayed.map(({ group }) => group), rows: [...new Set(displayed.flatMap(({ rows }) => rows))], people: [] };
}

export function describeCopilotEvidence(query: CopilotQuery, reviews: ReviewScore[]) {
  const evidence = query.view === "completion" ? completion(query, reviews) : performance(query, reviews);
  const { groups, list, rows } = evidence;
  const direct = groups.filter((group) => group.explicitPeople || !group.department && !group.designation && group.employees.length === 1)
    .flatMap((group) => group.employees);
  const people = [...new Set(evidence.people.length || list ? evidence.people : direct)];
  const labels = (values: (string | undefined)[]) => [...new Set(values.flatMap((value) => value && value.length <= 80 ? [value] : []))].slice(0, 6);
  const focus: CopilotFocus = {
    employeeCodes: people.slice(0, MAX_RANKED_ROWS).map((person) => person.employee_code),
    departments: labels(groups.map(({ department }) => department)), designations: labels(groups.map(({ designation }) => designation)),
    periods: query.periods.map(({ from, through }) => ({ from: from.slice(0, 7), through: through.slice(0, 7) })), metric: query.metrics[0],
  };
  const through = query.periods.at(-1)!.through.slice(0, 7);
  const single = query.employees.length === 1 ? query.employees[0] : undefined;
  const department = groups.length === 1 && groups[0].department ? `&department=${encodeURIComponent(groups[0].department)}` : "";
  const source = list ? `/manager/employees?status=${query.status}&month=${through}`
    : single ? `/manager/employees/${single.employee_code}?month=${through}` : `/manager/analytics?month=${through}${department}`;
  const lines = evidence.lines.length ? evidence.lines : [`No matching records for ${query.periods.map(periodLabel).join(" and ")}.`];
  if (query.shortened) lines.push("The period ends at the current review month because later months are in the future.");
  return { answer: lines.join("\n"), focus, rows, source,
    employees: list?.map(({ full_name, employee_code }) => ({ name: full_name, code: employee_code })) };
}
