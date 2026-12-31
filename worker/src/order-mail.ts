/**
 * v1.61.0 — emails to the customer about their own order.
 *
 * The owner: "customer should be able to get notification of their order by
 * email". Sent through Cloudflare Email Sending (the EMAIL binding), from
 * MAIL_FROM. Four moments: placed, paid, shipped (and a corrected tracking
 * number), cancelled.
 *
 * An email never holds up an order. The order moves first, a row is queued,
 * and the every-minute cron sends it. Every function here swallows its own
 * errors. A row is tried for a day, then dropped: news that old is noise.
 *
 * Nothing the customer typed is repeated in an email. The address on an order
 * is not proven to be theirs, and a shop that mails a stranger's words to any
 * address is a spam relay.
 */
import type { Env } from "./index";
import { createPasswordLink, looksLikeEmail, PASSWORD_LINK_DAYS } from "./auth";

export type OrderMailKind = "placed" | "paid" | "shipped" | "tracking" | "cancelled";

interface MailEnv {
  DB: D1Database;
  EMAIL?: { send(m: {
    from: { email: string; name: string }; to: string; subject: string; text: string; html: string;
  }): Promise<unknown> };
  MAIL_FROM?: string;
  WHATSAPP_DIGITS?: string;
}

interface MailRow {
  id: number; kind: OrderMailKind; tries: number; stale: number;
  email: string | null; order_number: string; token: string; status: string; items: string;
  shipping_cents: number; total_cents: number; tracking_no: string | null; tracking_courier: string | null;
  /** v1.65.0 — the account this order made, while it has no password yet. */
  new_account: number | null;
}

/** Most emails one address gets in a day, whoever typed it. */
const PER_ADDRESS = 20;

export const orderMailReady = (env: MailEnv): boolean => Boolean(env.EMAIL && env.MAIL_FROM);

/** Queue one email. A repeat of the same news is ignored. */
export async function queueOrderMail(env: MailEnv, orderId: number, kind: OrderMailKind, ref = ""): Promise<void> {
  if (!orderMailReady(env)) return; // no backlog to flood out on the day it is switched on
  await env.DB.prepare(
    `INSERT OR IGNORE INTO order_emails (order_id, kind, ref)
     SELECT id, ?2, ?3 FROM orders WHERE id = ?1 AND COALESCE(email, '') <> ''`,
  ).bind(orderId, kind, ref).run().catch(() => null); // pre-0020: no email, order still moves
}

const esc = (s: string): string => s.replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const rm = (c: number): string => `RM ${(c / 100).toFixed(2)}`;

interface Shop { url: string; holdHours: number; track: (courier: string | null, no: string | null) => string | null }

/** Behind a #, so the link is never sent to a server or kept in a log. */
const passwordUrl = (shopUrl: string, token: string): string => `${shopUrl}/account#set=${token}`;

/** The words, or null when the order has moved on and the news is no longer true. */
function compose(env: MailEnv, o: MailRow, shop: Shop, setPassword: string | null = null): { subject: string; text: string; html: string } | null {
  const page = `${shop.url}/order?t=${o.token}`;
  const link = shop.track(o.tracking_courier, o.tracking_no);
  const n = o.order_number;
  let subject: string, title: string, lines: string[], button = "See your order", href = page;
  if (o.kind === "placed") {
    if (o.status !== "pending_payment") return null;
    subject = `Order ${n} received. Please pay to confirm it`;
    title = "We have your order";
    lines = [`Pay within ${shop.holdHours} hours of ordering to keep your pieces. After that, the order is cancelled and they go back on sale.`];
    button = `Pay ${rm(o.total_cents)}`;
  } else if (o.kind === "paid") {
    if (o.status === "cancelled") return null;
    subject = `Payment received for order ${n}`;
    title = "Thank you, your payment is in";
    lines = ["We pack your order in 1–2 working days. We will email you again when it is with the courier."];
  } else if (o.kind === "shipped" || o.kind === "tracking") {
    if (o.status !== "shipped" && o.status !== "completed") return null;
    subject = o.kind === "shipped" ? `Order ${n} is on its way` : `New tracking number for order ${n}`;
    title = o.kind === "shipped" ? "Your order is on its way" : "Your tracking number has changed";
    lines = [o.tracking_no ? `Tracking number: ${o.tracking_no}` : "Your parcel is with the courier.",
      ...(o.kind === "shipped" ? ["The courier usually takes 2–5 working days."] : ["Please use this number instead of the earlier one."])];
    if (link) { button = "Track parcel"; href = link; }
  } else {
    if (o.status !== "cancelled") return null;
    subject = `Order ${n} was cancelled`;
    title = "Your order was cancelled";
    lines = ["You do not need to pay for it. If you have already paid, WhatsApp us and we will sort it out."];
  }

  let items: { name: string; qty: number; price_cents: number }[] = [];
  try { items = JSON.parse(o.items) as typeof items; } catch { /* the email still goes, without its list */ }
  const rows: [string, string][] = [
    ...items.map((it): [string, string] => [`${it.name} × ${it.qty}`, rm(it.price_cents * it.qty)]),
    ["Delivery", o.shipping_cents ? rm(o.shipping_cents) : "Free"],
    ["Total", rm(o.total_cents)],
  ];
  const help = /^\d{8,15}$/.test(env.WHATSAPP_DIGITS ?? "") ? `https://wa.me/${env.WHATSAPP_DIGITS}` : null;
  const why = `You get this because this email address was given for an ELFIA order. ${setPassword ? "The links here open your order and your account" : "Your order link shows your delivery details"}, so please do not forward it.`;

  const account = `We made you an ELFIA account with this email address, and this order is in it. Choose a password to open it. The link works for ${PASSWORD_LINK_DAYS} days.`;

  const text = [title, "", ...lines, "", `${button}: ${href}`, ...(href === page ? [] : [`See your order: ${page}`]), "",
    ...(setPassword ? [account, `Set your password: ${setPassword}`, ""] : []),
    `Order ${n}`, ...rows.map(([a, b]) => `${a}: ${b}`), "",
    ...(help ? [`Need help? WhatsApp us: ${help}`] : []), why].join("\n");
  const html = letter(subject, `<h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:24px;font-weight:normal">${esc(title)}</h1>
${lines.map((l) => p(esc(l))).join("\n")}
${cta(href, button)}
${href === page ? "" : p(`<a href="${esc(page)}" style="color:#33090f">See your order</a>`)}
${setPassword ? `<div style="margin:24px 0;padding:16px 16px 4px;background:#f7eee9">${p(esc(account), "font-size:14px")}
${p(`<a href="${esc(setPassword)}" style="color:#33090f;font-weight:bold">Set your password</a>`, "font-size:14px")}</div>` : ""}
<p style="margin:24px 0 8px;font-size:13px;color:#7a5a5e">Order ${esc(n)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-top:1px solid #ead9d2">
${rows.map(([a, b], i) => `<tr${i === rows.length - 1 ? ' style="font-weight:bold"' : ""}><td style="padding:8px 0">${esc(a)}</td><td align="right" style="padding:8px 0 8px 12px;white-space:nowrap">${esc(b)}</td></tr>`).join("\n")}
</table>
${help ? p(`Need help? <a href="${help}" style="color:#33090f">WhatsApp us</a>`, "margin-top:20px") : ""}
${p(why, "margin-bottom:0;font-size:12px;color:#7a5a5e")}`);
  return { subject, text, html };
}

const p = (s: string, style = ""): string => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;${style}">${s}</p>`;
const cta = (href: string, label: string): string =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;padding:14px 24px;background:#33090f;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none">${esc(label)}</a></p>`;

/** The ELFIA letter every email is written on. */
const letter = (subject: string, inside: string): string => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:24px 12px;background:#f7eee9;font-family:Arial,sans-serif;color:#33090f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #ead9d2"><tr><td style="padding:28px 24px">
<p style="margin:0 0 20px;font-family:Georgia,serif;font-size:24px;letter-spacing:6px">ELFIA</p>
${inside}
</td></tr></table></td></tr></table></body></html>`;

/** v1.65.0 — the link someone asked for on the sign-in page. One try: they are
    waiting for it, and can ask again. */
export async function sendPasswordMail(env: MailEnv, shopUrl: string, to: string, token: string): Promise<void> {
  if (!orderMailReady(env)) return;
  const subject = "Set your ELFIA password";
  const href = passwordUrl(shopUrl, token);
  const line = `Choose a new password for the ELFIA account under this email address. The link works once, for ${PASSWORD_LINK_DAYS} days.`;
  const why = "If you did not ask for this, ignore it and nothing changes. Please do not forward this email: the link opens the account.";
  await env.EMAIL!.send({
    from: { email: env.MAIL_FROM!, name: "ELFIA" }, to, subject,
    text: [subject, "", line, "", `Set your password: ${href}`, "", why].join("\n"),
    html: letter(subject, `<h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:24px;font-weight:normal">${subject}</h1>
${p(line)}
${cta(href, "Set your password")}
${p(why, "margin-bottom:0;font-size:12px;color:#7a5a5e")}`),
  });
}

/** Failures that will be the same next time. Anything else is tried again. */
const FINAL = new Set(["E_VALIDATION_ERROR", "E_FIELD_MISSING", "E_RECIPIENT_NOT_ALLOWED", "E_RECIPIENT_SUPPRESSED", "E_CONTENT_TOO_LARGE"]);

/** Send what is due. Called by the every-minute cron. */
export async function sendOrderMail(env: Env, shop: Shop): Promise<void> {
  if (!orderMailReady(env)) return;
  const { results } = await env.DB.prepare(
    `SELECT m.id, m.kind, m.tries, m.created_at <= datetime('now', '-1 day') AS stale,
            o.email, o.order_number, o.token, o.status, o.items, o.shipping_cents, o.total_cents,
            o.tracking_no, o.tracking_courier,
            (SELECT c.id FROM customers c WHERE c.id = o.customer_id AND c.pw_hash = '' AND c.email = lower(trim(o.email))) AS new_account
     FROM order_emails m JOIN orders o ON o.id = m.order_id
     WHERE m.done_at IS NULL AND m.next_at <= datetime('now') ORDER BY m.id LIMIT 20`,
  ).all<MailRow>().catch(() => ({ results: [] as MailRow[] }));

  for (const o of results) {
    try {
      /* Claim first: two crons that overlap must not both send it. */
      const claim = await env.DB.prepare(
        `UPDATE order_emails SET tries = tries + 1, next_at = datetime('now', ?1)
         WHERE id = ?2 AND done_at IS NULL AND tries = ?3`,
      ).bind(`+${Math.min(60, 2 ** (o.tries + 1))} minutes`, o.id, o.tries).run();
      if (claim.meta.changes === 0) continue;
      const finish = (result: string) => env.DB.prepare(
        `UPDATE order_emails SET done_at = datetime('now'), result = ?1 WHERE id = ?2`).bind(result, o.id).run();

      const to = (o.email ?? "").trim();
      let mail = compose(env, o, shop);
      if (o.stale) { await finish("dropped: a day old"); continue; }
      if (!mail) { await finish("skipped: the order moved on"); continue; }
      if (!looksLikeEmail(to)) { await finish("skipped: not an email address"); continue; }
      const sent = await env.DB.prepare(
        `SELECT COUNT(*) AS n FROM order_emails m JOIN orders o ON o.id = m.order_id
         WHERE m.result = 'sent' AND m.done_at > datetime('now', '-1 day') AND lower(trim(o.email)) = lower(?1)`,
      ).bind(to).first<{ n: number }>();
      if ((sent?.n ?? 0) >= PER_ADDRESS) { await finish("skipped: too many to one address"); continue; }
      /* The first two emails carry the way in. Whichever arrives, the link is
         new, and only its hash is kept. */
      if (o.new_account && (o.kind === "placed" || o.kind === "paid")) {
        mail = compose(env, o, shop, passwordUrl(shop.url, await createPasswordLink(env, o.new_account))) ?? mail;
      }

      try {
        await env.EMAIL!.send({ from: { email: env.MAIL_FROM!, name: "ELFIA" }, to, ...mail });
        await finish("sent");
      } catch (e) {
        /* The code only: a message can carry the customer's address. */
        const code = String((e as { code?: unknown })?.code ?? "unknown error").slice(0, 60);
        if (FINAL.has(code)) await finish(`failed: ${code}`);
        else await env.DB.prepare(`UPDATE order_emails SET result = ?1 WHERE id = ?2`).bind(`retrying: ${code}`, o.id).run();
      }
    } catch { /* the next run tries again */ }
  }
}
