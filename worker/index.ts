import { declaration, endpoint, parseDetails } from "../src/lib/withdrawal";
import { deliver, alertIfNeeded, type MailEnv, type RecordRow } from "./mail";

export interface Env extends MailEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET: string;
  LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> };
}
function reply(status: number, body: object = {}) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    },
  });
}
const maxBytes = 12288;
async function payload(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0,
    text = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    return JSON.parse(text + decoder.decode()) as unknown;
  } catch {
    return null;
  }
}
async function verified(token: string, env: Env, url: URL) {
  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
      }),
      signal: AbortSignal.timeout(6000),
    },
  );
  if (!res.ok) throw new Error("Verification unavailable");
  const proof = await res.json();
  return (
    proof?.success === true &&
    proof.hostname === url.hostname &&
    proof.action === "withdrawal"
  );
}
async function handle(request: Request, env: Env, url: URL) {
  if (
    !env.DB ||
    !env.LIMITER ||
    !env.TURNSTILE_SITE_KEY ||
    !env.TURNSTILE_SECRET ||
    !env.RESEND_API_KEY
  )
    return reply(503);
  if (request.method === "GET")
    return reply(200, { siteKey: env.TURNSTILE_SITE_KEY });
  if (request.method !== "POST") return reply(405);
  if (request.headers.get("Origin") !== url.origin) return reply(403);
  if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json")
    return reply(415);
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (!(await env.LIMITER.limit({ key: ip })).success) return reply(429);
  const body = await payload(request);
  if (
    !body ||
    typeof body !== "object" ||
    !("key" in body) ||
    !("token" in body)
  )
    return reply(400);
  const { key, token } = body;
  const details = parseDetails(body);
  if (
    !details ||
    typeof key !== "string" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      key,
    ) ||
    typeof token !== "string" ||
    !token ||
    token.length > 2048
  )
    return reply(400);
  const submittedAt = Date.now();
  if (!(await verified(token, env, url))) return reply(403);
  const { firstName, lastName, contract, email } = details;
  const id = "RET-" + crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO withdrawals(id,request_key,received,first_name,last_name,contract,email,declaration) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(request_key) DO NOTHING",
  )
    .bind(
      id,
      key,
      submittedAt,
      firstName,
      lastName,
      contract,
      email,
      declaration,
    )
    .run();
  const row = await env.DB.prepare(
    "SELECT * FROM withdrawals WHERE request_key=?",
  )
    .bind(key)
    .first<RecordRow>();
  if (!row) throw new Error("Receipt unavailable");
  if (
    row.first_name !== firstName ||
    row.last_name !== lastName ||
    row.contract !== contract ||
    row.email !== email
  )
    return reply(409);
  let accepted = false;
  try {
    await deliver(env, row.id);
    const delivery = await env.DB.prepare(
      "SELECT state FROM deliveries WHERE withdrawal_id=? AND recipient='customer'",
    )
      .bind(row.id)
      .first<{ state: string }>();
    accepted = delivery?.state === "accepted";
  } catch {
    console.error("Withdrawal recorded; check delivery queue");
  }
  return reply(200, { id: row.id, received: row.received, accepted });
}
export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    if (url.pathname !== endpoint) return env.ASSETS.fetch(request);
    try {
      return await handle(request, env, url);
    } catch {
      console.error("Withdrawal submission unavailable");
      return reply(503);
    }
  },
  async scheduled(_event: unknown, env: Env) {
    try {
      await deliver(env);
    } finally {
      await alertIfNeeded(env);
    }
  },
};
