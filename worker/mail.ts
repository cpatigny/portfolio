import { siteConfig } from "../src/config/site";
import { parisTime } from "../src/lib/withdrawal";
export interface RecordRow {
  id: string;
  received: number;
  first_name: string;
  last_name: string;
  contract: string;
  email: string;
  declaration: string;
}
export interface Job extends RecordRow {
  recipient: "customer" | "owner";
  attempts: number;
}
interface Statement {
  bind(...values: (number | string | null)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
export interface MailEnv {
  DB: { prepare(sql: string): Statement };
  RESEND_API_KEY: string;
  ALERT_WEBHOOK?: string;
}
export function message(job: Job) {
  const customer = job.recipient === "customer";
  const text = [
    customer
      ? "Votre déclaration de rétractation a été reçue."
      : "Nouvelle déclaration de rétractation à rapprocher du contrat signé.",
    "Référence : " + job.id,
    "Déclaration envoyée le " + parisTime(job.received),
    "",
    job.declaration,
    "Prénom : " + job.first_name,
    "Nom : " + job.last_name,
    "Contrat : " + job.contract,
    "Adresse de réception : " + job.email,
    "",
    "Cet accusé atteste la réception de la déclaration. Il ne préjuge pas des conditions d’exercice du droit de rétractation.",
    siteConfig.name + " EI",
    siteConfig.email,
  ].join("\n");
  const safe = text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return {
    from: "Clément Patigny EI <retractation@notifications.clementpatigny.com>",
    to: [customer ? job.email : siteConfig.email],
    reply_to: siteConfig.email,
    subject: customer
      ? "Accusé de réception de votre rétractation — Clément Patigny EI"
      : "Nouvelle déclaration de rétractation — " + job.id,
    text,
    html: '<div lang="fr">' + safe.replaceAll("\n", "<br>") + "</div>",
  };
}
const minute = 60000;
const delays = [5, 15, 30, 60];
const retryWindow = 23 * 60 * minute;
export async function deliver(env: MailEnv, id?: string) {
  const now = Date.now();
  const query = env.DB
    .prepare(`SELECT w.*,d.recipient,d.attempts FROM deliveries d JOIN withdrawals w ON w.id=d.withdrawal_id
 WHERE d.state='queued' AND d.due<=? ${id ? "AND w.id=?" : ""} ORDER BY d.due LIMIT 2`);
  const { results } = await query.bind(now, ...(id ? [id] : [])).all<Job>();
  await Promise.all(results.map((job) => send(env, job, now)));
}
async function send(env: MailEnv, job: Job, now: number) {
  // Claim a lease before I/O. A crashed invocation becomes eligible again.
  const key = [job.id, job.recipient];
  const claim = await env.DB.prepare(
    "UPDATE deliveries SET due=?, attempts=attempts+1 WHERE withdrawal_id=? AND recipient=? AND state='queued' AND due<=? AND attempts=?",
  )
    .bind(now + 5 * minute, ...key, now, job.attempts)
    .run();
  if (!claim.meta.changes) return;
  let state = "manual",
    providerId: string | null = null;
  if (now - job.received < retryWindow) {
    state = "queued";
    try {
      const result = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.RESEND_API_KEY,
          "Content-Type": "application/json",
          "Idempotency-Key": "withdrawal/" + job.id + "/" + job.recipient,
        },
        body: JSON.stringify(message(job)),
        signal: AbortSignal.timeout(6000),
      });
      if (result.ok) {
        const data = await result.json();
        if (typeof data?.id === "string" && data.id) {
          providerId = data.id;
          state = "accepted";
        }
      } else if (
        result.status < 500 &&
        ![408, 409, 429].includes(result.status)
      ) {
        state = "manual";
      }
    } catch {
      /* Ambiguous timeout: reuse the provider key in the next attempt. */
    }
  }
  const delay = delays[Math.min(job.attempts, delays.length - 1)];
  await env.DB.prepare(
    "UPDATE deliveries SET state=?,provider_id=?,due=? WHERE withdrawal_id=? AND recipient=? AND attempts=? AND state='queued'",
  )
    .bind(state, providerId, now + delay * minute, ...key, job.attempts + 1)
    .run();
}
export async function alertIfNeeded(env: MailEnv) {
  const now = Date.now();
  const pending = await env.DB.prepare(
    "SELECT 1 FROM deliveries d JOIN withdrawals w ON d.withdrawal_id=w.id WHERE d.state='manual' OR (d.state='queued' AND w.received<=?) LIMIT 1",
  )
    .bind(now - 15 * minute)
    .first();
  if (!pending) return;
  const previous = await env.DB.prepare(
    "SELECT last_sent FROM alert_status WHERE id=1",
  ).first<{ last_sent: number }>();
  if (previous && previous.last_sent > now - 60 * minute) return;
  console.error("Withdrawal delivery requires manual attention");
  if (!env.ALERT_WEBHOOK) return;
  const result = await fetch(env.ALERT_WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: "Portfolio — Vérifier les envois de rétractation dans D1.",
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!result.ok) throw new Error("Alert unavailable");
  await env.DB.prepare("INSERT OR REPLACE INTO alert_status VALUES(1,?)")
    .bind(now)
    .run();
}
