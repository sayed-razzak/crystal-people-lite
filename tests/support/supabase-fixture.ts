import { createHmac, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { currentMonth, type Profile, type Review } from "../../src/lib/domain";
import { demoEmployeeEmail, demoManagerEmail, makeSampleData, sampleManager } from "../../src/lib/sample";

// Local GoTrue and PostgREST contracts for browser tests. PostgreSQL policies
// and constraints are tested separately against the actual migration.
const { employees, reviews } = makeSampleData(currentMonth());
const demoEmployee = employees[0];
const profiles: Profile[] = [
  sampleManager,
  ...employees.map((employee): Profile => ({ id: employee.profile_id, full_name: employee.full_name, role: "employee" })),
];
const accounts = [
  { profile: sampleManager, email: demoManagerEmail, password: "test-manager-password" },
  { profile: profiles[1], email: demoEmployeeEmail, password: "test-employee-password" },
];
const audit = reviews.map((review) => ({ review_id: review.id, action: "created", created_at: review.updated_at, source: "workspace" }));
const sessions = new Map<string, ReturnType<typeof accountUser>>();

function accountUser(account: (typeof accounts)[number]) {
  return {
    id: account.profile.id, email: account.email, aud: "authenticated", role: "authenticated", created_at: new Date().toISOString(),
    app_metadata: { provider: "email" }, user_metadata: {},
  };
}

function token(sub: string) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const content = encode({ alg: "HS256", typ: "JWT" }) + "." + encode({ sub, role: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 });
  return content + "." + createHmac("sha256", "browser-test-key").update(content).digest("base64url");
}

function send(res: ServerResponse, status: number, payload?: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(payload === undefined ? "" : JSON.stringify(payload));
}

async function read(req: IncomingMessage) {
  const pieces = [];
  for await (const piece of req) pieces.push(piece);
  return JSON.parse(Buffer.concat(pieces).toString() || "{}");
}

function filter<T extends object>(rows: T[], url: URL): T[] {
  let result = [...rows];
  for (const [field, clause] of url.searchParams) {
    if (!["select", "order", "limit"].includes(field)) {
      const separator = clause.indexOf(".");
      const operator = clause.slice(0, separator);
      const operand = clause.slice(separator + 1);
      result = result.filter((row) => {
        const value = String((row as Record<string, unknown>)[field]);
        if (operator === "eq") return value === operand;
        if (operator === "gte") return value >= operand;
        if (operator === "lte") return value <= operand;
        if (operator === "in") return operand.slice(1, -1).split(",").includes(value);
        return true;
      });
    }
  }
  const order = url.searchParams.get("order")?.split(",") ?? [];
  result.sort((a, b) => {
    for (const key of order) {
      const [field, direction] = key.split(".");
      const compare = String((a as Record<string, unknown>)[field]).localeCompare(String((b as Record<string, unknown>)[field]));
      if (compare) return direction === "desc" ? -compare : compare;
    }
    return 0;
  });
  return result.slice(0, Number(url.searchParams.get("limit") ?? result.length));
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? "/", "http://localhost");
  const path = url.pathname;
  const bearer = req.headers.authorization?.replace(/^Bearer /, "") ?? "";
  const user = sessions.get(bearer);
  const method = req.method;
  if (path === "/health") return send(res, 200, { ok: true });
  if (path === "/auth/v1/token" && method === "POST") {
    const input = await read(req);
    const account = accounts.find(({ email, password }) => email === input.email && password === input.password);
    if (!account) return send(res, 400, { code: "invalid_credentials", message: "Invalid login credentials" });
    const user = accountUser(account);
    const access_token = token(user.id);
    sessions.set(access_token, user);
    return send(res, 200, { access_token, refresh_token: randomUUID(), expires_in: 3600, token_type: "bearer", user });
  }
  if (path === "/auth/v1/user") return user ? send(res, 200, user) : send(res, 401, { code: "bad_jwt", message: "Session unavailable" });
  if (path === "/auth/v1/logout") { sessions.delete(bearer); return send(res, 204); }
  if (path === "/rest/v1/rpc/claim_demo_login") return send(res, 200, true);
  if (!user) return send(res, 401, { code: "42501", message: "Unauthorized" });
  const profile = profiles.find(({ id }) => id === user.id)!;
  const manager = profile.role === "manager";
  const allow = (review: Review) => manager || review.employee_id === demoEmployee.id;
  let rows: object[] = [];
  if (path === "/rest/v1/profiles") rows = filter([profile], url);
  if (path === "/rest/v1/employees") rows = filter((manager ? employees : [demoEmployee]).map((employee) => ({
    ...employee, profiles: { full_name: employee.full_name }, departments: { name: employee.department },
  })), url);
  if (path === "/rest/v1/review_audit_logs" && manager) {
    rows = filter(audit.flatMap((event) => {
      const review = reviews.find(({ id }) => id === event.review_id);
      return review && allow(review) ? [{ ...event, review }] : [];
    }), url);
  }
  if (path === "/rest/v1/monthly_reviews") {
    if (method === "POST") {
      if (!manager) return send(res, 403, { code: "42501" });
      const draft = await read(req) as Review;
      if (reviews.some((review) => review.employee_id === draft.employee_id && review.review_month === draft.review_month)) {
        return send(res, 409, { code: "23505", message: "Duplicate" });
      }
      const date = new Date().toISOString();
      const row = { ...draft, id: randomUUID(), created_at: date, updated_at: date };
      reviews.push(row);
      audit.push({ review_id: row.id, action: "created", created_at: date, source: "workspace" });
      rows = [row];
    } else if (method === "PATCH") {
      if (!manager) return send(res, 403, { code: "42501" });
      rows = filter(reviews, url);
      const updates = await read(req);
      for (const row of rows as Review[]) {
        Object.assign(row, updates, { updated_at: new Date().toISOString() });
        audit.push({ review_id: row.id, action: "updated", created_at: row.updated_at, source: "workspace" });
      }
    } else rows = filter(reviews.filter(allow), url);
  }
  if (req.headers.accept?.includes("application/vnd.pgrst.object+json")) {
    if (!rows.length) return send(res, 406, { code: "PGRST116", details: "The result contains 0 rows", message: "Expected one row" });
    return send(res, method === "POST" ? 201 : 200, rows[0]);
  }
  return send(res, 200, rows);
}

createServer((req, res) => void handle(req, res).catch((error: unknown) => {
  console.error(error);
  send(res, 500, { message: "Fixture request failed" });
})).listen(3124, "localhost");
