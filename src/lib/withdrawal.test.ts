import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import worker, { type Env } from "../../worker/index";
import { declaration, parisTime } from "./withdrawal";

const input = {
  key: crypto.randomUUID(),
  token: "test",
  firstName: "Élodie",
  lastName: "D’Arc",
  contract: "Création <site> & support",
  email: "client@example.com",
};
let db: DatabaseSync;
let env: Env;
const messages: { to: string[]; text: string; html: string; key: string }[] =
  [];
let mailStatus = 200;
let valid = true;
let proof: object = {};
const origin = "https://test.invalid";
function submit(changes: object = {}, source = origin) {
  return worker.fetch(
    new Request(origin + "/api/retractation", {
      method: "POST",
      headers: { Origin: source, "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, ...changes }),
    }),
    env,
  );
}
// Exercise the migration and real SQL, adapting only the D1 transport.
function prepare(sql: string) {
  const stmt = db.prepare(sql);
  let params: (number | string | null)[] = [];
  return {
    bind(...values: typeof params) {
      params = values;
      return this;
    },
    async first<T>() {
      return (stmt.get(...params) ?? null) as T | null;
    },
    async all<T>() {
      return { results: stmt.all(...params) as T[] };
    },
    async run() {
      return { meta: { changes: Number(stmt.run(...params).changes) } };
    },
  };
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-01-02T22:58:00Z"));
  db = new DatabaseSync(":memory:");
  for (const file of readdirSync("migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort())
    db.exec(readFileSync("migrations/" + file, "utf8"));
  messages.length = 0;
  mailStatus = 200;
  valid = true;
  proof = {};
  env = {
    DB: { prepare },
    ASSETS: { fetch: vi.fn() },
    LIMITER: { limit: async () => ({ success: true }) },
    TURNSTILE_SECRET: "test",
    TURNSTILE_SITE_KEY: "test",
    RESEND_API_KEY: "test",
  };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url.includes("siteverify"))
      return Response.json({
        success: valid,
        hostname: "test.invalid",
        action: "withdrawal",
        ...proof,
      });
    if (url !== "https://api.resend.com/emails")
      throw new Error("Unexpected request");
    messages.push({
      ...JSON.parse(String(init.body)),
      key: new Headers(init.headers).get("Idempotency-Key"),
    });
    return Response.json({ id: "test-id" }, { status: mailStatus });
  });
});
afterEach(() => {
  db.close();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it("acknowledges the declaration once and keeps the original French time", async () => {
  const first = await (await submit()).json();
  expect(first.accepted).toBe(true);
  expect(await (await submit()).json()).toEqual(first);
  expect(messages).toHaveLength(2);
  const receipt = messages.find((m) => m.to[0] === input.email)!;
  for (const part of [
    declaration,
    input.firstName,
    input.lastName,
    input.contract,
    input.email,
    "23:58:00",
    first.id,
  ])
    expect(receipt.text).toContain(part);
  expect(receipt.html).toContain("&lt;site&gt; &amp;");
  expect(receipt.html).not.toContain(input.contract);
  for (const part of [
    declaration,
    first.id,
    "23:58:00",
    input.email,
    "/mentions-legales/",
    "/confidentialite/",
  ])
    expect(receipt.html).toContain(part);
  const owner = messages.find((m) => m !== receipt)!;
  expect(owner.html).toContain(first.id);
  expect(owner.html).toContain("https://dash.cloudflare.com/");
  for (const part of [
    input.firstName,
    input.lastName,
    input.email,
    "&lt;site&gt;",
  ])
    expect(owner.html).not.toContain(part);
  expect(parisTime(Date.parse("2027-07-01T10:00:00Z"))).toContain("12:00:00");
  expect((await submit({ contract: "autre" })).status).toBe(409);
});
it("retries after an outage without changing the receipt or the provider key", async () => {
  mailStatus = 503;
  const first = await (await submit()).json();
  expect(first.accepted).toBe(false);
  expect(messages).toHaveLength(2);
  mailStatus = 200;
  await worker.scheduled({}, env);
  expect(messages).toHaveLength(2);
  vi.advanceTimersByTime(300000);
  await worker.scheduled({}, env);
  expect(messages.slice(2)).toEqual(messages.slice(0, 2));
  expect(await (await submit()).json()).toEqual({ ...first, accepted: true });
  expect(messages).toHaveLength(4);
});
it("rejects malformed, cross-origin, unverified and throttled requests before storage", async () => {
  expect((await submit({ key: "not-a-uuid" })).status).toBe(400);
  expect((await submit({ email: "bad" })).status).toBe(400);
  expect((await submit({ contract: "x".repeat(501) })).status).toBe(400);
  expect((await submit({}, "https://other.invalid")).status).toBe(403);
  valid = false;
  expect((await submit()).status).toBe(403);
  env.LIMITER.limit = async () => ({ success: false });
  expect((await submit()).status).toBe(429);
  expect(db.prepare("SELECT * FROM withdrawals").all()).toHaveLength(0);
  expect(messages).toHaveLength(0);
});
it("stops uncertain retries before keys expire", async () => {
  mailStatus = 503;
  await submit();
  vi.advanceTimersByTime(15 * 60000);
  await worker.scheduled({}, env);
  await worker.scheduled({}, env);
  expect(messages).toHaveLength(4);
  vi.advanceTimersByTime(23 * 3600000);
  await worker.scheduled({}, env);
  expect(messages).toHaveLength(4);
  expect(
    db.prepare("SELECT * FROM deliveries WHERE state='manual'").all(),
  ).toHaveLength(2);
});
it("retains a declaration on permanent rejection without retrying the same mail", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  mailStatus = 422;
  const result = await (await submit()).json();
  expect(result.accepted).toBe(false);
  expect(result.id).toMatch(/^RET-/);
  vi.advanceTimersByTime(3600000);
  await worker.scheduled({}, env);
  expect(messages).toHaveLength(2);
  expect(
    db.prepare("SELECT * FROM deliveries WHERE state='manual'").all(),
  ).toHaveLength(2);
});
it("keeps the fourth declaration without sending another receipt automatically", async () => {
  for (let i = 0; i < 4; i++) await submit({ key: crypto.randomUUID() });
  expect(db.prepare("SELECT * FROM withdrawals").all()).toHaveLength(4);
  expect(messages.filter((m) => m.to[0] === input.email)).toHaveLength(3);
  expect(
    db.prepare("SELECT * FROM deliveries WHERE state='manual'").all(),
  ).toHaveLength(1);
});
it("does not confirm when the outbox cannot be created", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  db.exec("DROP TABLE deliveries");
  expect((await submit()).status).toBe(503);
  expect(db.prepare("SELECT * FROM withdrawals").all()).toHaveLength(0);
  expect(messages).toHaveLength(0);
});

const hour = 3600000;
it("retries explicit throttling at 24 and 48 hours then stops", async () => {
  mailStatus = 429;
  const { received } = await (await submit()).json();
  for (const [hours, count] of [
    [22.9, 4],
    [23.5, 4],
    [24, 6],
    [47, 6],
    [48, 8],
    [49, 8],
  ]) {
    vi.setSystemTime(received + hours * hour);
    await worker.scheduled({}, env);
    expect(messages).toHaveLength(count);
  }
  expect(
    db.prepare("SELECT * FROM deliveries WHERE state='manual'").all(),
  ).toHaveLength(2);
});
it("never forgets an ambiguous response after later explicit refusals", async () => {
  mailStatus = 503;
  await submit();
  mailStatus = 429;
  vi.advanceTimersByTime(hour);
  await worker.scheduled({}, env);
  mailStatus = 200;
  vi.advanceTimersByTime(23 * hour);
  await worker.scheduled({}, env);
  expect(messages).toHaveLength(4);
});
it("keeps a manually resolved receipt out of the queue", async () => {
  mailStatus = 422;
  const { id } = await (await submit()).json();
  db.prepare(
    "UPDATE deliveries SET resolved_at=? WHERE withdrawal_id=? AND recipient='customer' AND state='manual'",
  ).run(Date.now(), id);
  expect(
    db
      .prepare(
        "SELECT recipient FROM deliveries WHERE state!='accepted' AND resolved_at IS NULL",
      )
      .all(),
  ).toEqual([{ recipient: "owner" }]);
  await worker.scheduled({}, env);
  expect(messages).toHaveLength(2);
});

it("retains a link for review without relaying it by mail", async () => {
  const contract = "Devis https://example.com";
  const receipt = await (await submit({ contract })).json();
  expect(receipt.accepted).toBe(false);
  expect(db.prepare("SELECT contract FROM withdrawals").get()).toEqual({
    contract,
  });
  expect(messages).toHaveLength(1);
  expect(messages[0].text).toContain(receipt.id);
  expect(messages[0].text).not.toContain(contract);
  expect(messages[0].text).not.toContain(input.email);
});
it("validates names and mailbox syntax without restricting names to Latin letters", async () => {
  expect((await submit({ lastName: " 123 " })).status).toBe(400);
  expect((await submit({ email: "a..b@example.com" })).status).toBe(400);
  expect(
    (await submit({ lastName: "王", email: "test+client@example.fr" })).status,
  ).toBe(200);
});
it("keeps both messages for manual review after forty declarations", async () => {
  for (let i = 0; i < 41; i++)
    await submit({
      key: crypto.randomUUID(),
      email: "client" + i + "@example.com",
    });
  expect(messages).toHaveLength(80);
  expect(
    db.prepare("SELECT * FROM deliveries WHERE state='manual'").all(),
  ).toHaveLength(2);
  expect(db.prepare("SELECT count(*) n FROM withdrawals").get()).toEqual({
    n: 41,
  });
});

it("checks the hostname and purpose of the challenge", async () => {
  proof = { hostname: "other.invalid" };
  expect((await submit()).status).toBe(403);
  proof = { action: "other" };
  expect((await submit()).status).toBe(403);
  expect(messages).toHaveLength(0);
});
it("claims each pending delivery once when cron runs overlap", async () => {
  mailStatus = 503;
  await submit();
  mailStatus = 200;
  vi.advanceTimersByTime(300000);
  await Promise.all([worker.scheduled({}, env), worker.scheduled({}, env)]);
  expect(messages).toHaveLength(4);
  expect(messages.slice(2)).toEqual(messages.slice(0, 2));
});
