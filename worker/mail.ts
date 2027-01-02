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
  uncertain: 0 | 1;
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
    ...(customer
      ? [
          job.declaration,
          "Prénom : " + job.first_name,
          "Nom : " + job.last_name,
          "Contrat : " + job.contract,
          "Adresse de réception : " + job.email,
          "",
          "Cet accusé atteste la réception de la déclaration. Il ne préjuge pas des conditions d’exercice du droit de rétractation.",
        ]
      : ["Consultez la déclaration dans la base privée D1."]),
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
const hour = 60 * minute;
const day = 24 * hour;
const retryWindow = 23 * hour;
const lastAttempt = 2 * day;
type Outcome = "manual" | "uncertain" | "refused" | { id: string };

// Keep the full declaration in D1, but do not relay unsolicited links.
function needsReview(job: Job) {
  const link = /https?:|www\.|[\p{L}\d-]+\.[\p{L}]{2,}\b/iu;
  return [job.first_name, job.last_name, job.contract].some((value) =>
    link.test(value.normalize("NFKC").replace(/\p{Cf}/gu, "")),
  );
}

async function sendMail(env: MailEnv, job: Job): Promise<Outcome> {
  if (job.recipient === "customer" && needsReview(job)) return "manual";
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

    if (result.status === 429) return "refused";
    if (result.ok) {
      const data = await result.json();
      if (typeof data?.id === "string" && data.id.trim())
        return { id: data.id };
    } else if (result.status < 500 && ![408, 409].includes(result.status)) {
      return "manual";
    }
  } catch {
    // The provider may already have accepted the email.
  }
  return "uncertain";
}

function nextAttempt(job: Job, now: number, uncertain: boolean) {
  const age = now - job.received;
  const delay = delays[Math.min(job.attempts, delays.length - 1)];
  if (age + delay * minute < retryWindow) return now + delay * minute;
  if (uncertain || age >= lastAttempt) return null;
  return job.received + (age < day ? day : lastAttempt);
}

export async function deliver(env: MailEnv, id?: string) {
  const now = Date.now();
  const query = env.DB
    .prepare(`SELECT w.*,d.recipient,d.attempts,d.uncertain FROM deliveries d JOIN withdrawals w ON w.id=d.withdrawal_id
 WHERE d.state='queued' AND d.due<=? ${id ? "AND w.id=?" : ""} ORDER BY d.due LIMIT 2`);
  const { results } = await query.bind(now, ...(id ? [id] : [])).all<Job>();
  await Promise.all(results.map((job) => send(env, job, now)));
}
async function send(env: MailEnv, job: Job, now: number) {
  // Claim a lease before I/O. A crashed invocation becomes eligible again.
  const key = [job.id, job.recipient];
  const claim = await env.DB.prepare(
    "UPDATE deliveries SET uncertain=1, due=?, attempts=attempts+1 WHERE withdrawal_id=? AND recipient=? AND state='queued' AND due<=? AND attempts=?",
  )
    .bind(now + 5 * minute, ...key, now, job.attempts)
    .run();
  if (!claim.meta.changes) return;
  // Mark the lease uncertain before I/O so a crash cannot enable late retries.
  const age = now - job.received;
  const expired = age >= retryWindow && job.uncertain === 1;
  const outcome = expired ? "manual" : await sendMail(env, job);
  const uncertain = job.uncertain === 1 || outcome === "uncertain";
  const providerId = typeof outcome === "object" ? outcome.id : null;
  const due =
    providerId || outcome === "manual"
      ? null
      : nextAttempt(job, now, uncertain);
  const state = providerId ? "accepted" : due === null ? "manual" : "queued";
  await env.DB.prepare(
    "UPDATE deliveries SET state=?,provider_id=?,due=?,uncertain=? WHERE withdrawal_id=? AND recipient=? AND attempts=? AND state='queued'",
  )
    .bind(
      state,
      providerId,
      due ?? now,
      Number(uncertain),
      ...key,
      job.attempts + 1,
    )
    .run();
}
