import { siteConfig } from "../src/config/site";
import { parisTime, receiptNotice } from "../src/lib/withdrawal";
import type { Job } from "./mail";

const origin = "https://clementpatigny.com";
const serif = "Georgia, 'Times New Roman', serif";
const linkStyle = "color:inherit;text-decoration:underline";
function escape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function message(job: Job) {
  const customer = job.recipient === "customer";
  const title = customer
    ? "Déclaration de rétractation reçue."
    : "Nouvelle demande de rétractation";
  const intro = customer
    ? `Bonjour ${job.first_name}, voici la copie de votre déclaration. Conservez cet e-mail comme justificatif de votre démarche.`
    : "À traiter dans D1. Utilisez la référence ci-dessous pour retrouver la déclaration et la rapprocher du contrat signé.";
  const fields = [
    ["Référence", job.id],
    ["Déclaration envoyée le", parisTime(job.received)],
    ...(customer
      ? [
          ["Prénom et nom", job.first_name + " " + job.last_name],
          ["Devis ou contrat", job.contract],
          ["Adresse de réception", job.email],
        ]
      : []),
  ];
  const action = customer
    ? "Pour toute question, vous pouvez répondre à cet e-mail."
    : "Ouvrir la console D1";
  const dashboard = "https://dash.cloudflare.com/?to=/:account/workers/d1";
  const company = siteConfig.name + " EI";
  const links = [
    ["clementpatigny.com", origin],
    ["Mentions légales", origin + siteConfig.legal],
    ["Confidentialité", origin + siteConfig.privacy],
  ];
  const text = [
    title,
    intro,
    fields.map(([label, value]) => label + " : " + value).join("\n"),
    ...(customer
      ? [job.declaration, receiptNotice, action]
      : [action + " : " + dashboard]),
    company + " · " + siteConfig.email,
    links.map(([label, url]) => label + " : " + url).join("\n"),
  ].join("\n\n");

  // Fixed styles for mail clients that strip the head. All user data is text only.
  const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><title>${title}</title>
<style>
@media (prefers-color-scheme:dark){.paper{background:#29191d!important;color:#f8f0e2!important}.sheet{background:#391720!important;color:#f8f0e2!important}}
@media (max-width:480px){.pad{padding:22px!important}.brand{font-size:21px!important}h1{font-size:30px!important}}
</style></head>
<body class="paper" style="margin:0;background:#eee3d2;color:#521d2e">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 8px">
<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" class="sheet" style="max-width:600px;table-layout:fixed;text-align:left;background:#f8f0e2;color:#521d2e;font:16px/1.5 Arial,sans-serif">
<tr><td class="pad brand" style="padding:24px 36px;background:#521d2e;color:#f8f0e2;font:26px ${serif}">
<img src="${origin}/monogramme.png" width="58" height="33" alt="" style="vertical-align:middle;border:0">&nbsp; ${siteConfig.name}</td></tr>
<tr><td class="pad" style="padding:32px 36px;overflow-wrap:anywhere;word-break:break-word">
<h1 style="font:normal 38px/1.08 ${serif};margin:0 0 18px">${title}</h1>
<p style="margin:0 0 24px">${escape(intro)}</p>
${fields.map(([label, value]) => `<p style="border-top:1px solid #cbb6ac;margin:0;padding:10px 0"><strong style="font-size:13px">${label}</strong><br>${escape(value)}</p>`).join("")}
${
  customer
    ? `<blockquote style="margin:18px 0;padding:0 0 0 16px;border-left:3px solid #b98965;font:italic 21px/1.35 ${serif}">${escape(job.declaration)}</blockquote>
<p style="font-size:14px">${receiptNotice}</p><p style="margin-bottom:0">${action}</p>`
    : `<p style="margin:22px 0 0"><a href="${dashboard}" style="display:inline-block;background:#521d2e;color:#fff4e0;padding:12px 18px;border:1px solid #b98965;border-radius:4px;text-decoration:none">${action}</a></p>`
}
</td></tr>
<tr><td class="pad" style="border-top:1px solid #cbb6ac;padding:20px 36px;font-size:14px;line-height:1.9;overflow-wrap:anywhere">
<strong>${company}</strong><br><a style="${linkStyle}" href="mailto:${siteConfig.email}">${siteConfig.email}</a><br>
${links.map(([label, url]) => `<a style="${linkStyle}" href="${url}">${label}</a>`).join(" · ")}
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
  return {
    from: "Clément Patigny EI <retractation@notifications.clementpatigny.com>",
    to: [customer ? job.email : siteConfig.email],
    reply_to: siteConfig.email,
    subject: customer
      ? "Accusé de réception de votre rétractation — Clément Patigny EI"
      : "Nouvelle déclaration de rétractation — " + job.id,
    text,
    html,
  };
}
