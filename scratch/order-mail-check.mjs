/**
 * Does the customer get the right email, once, and never at an order's cost?
 * (v1.61.0)
 *
 * Runs the REAL worker and every migration in Miniflare with a pretend email
 * service. Nothing leaves this computer.
 *
 *   node scratch/order-mail-check.mjs [folder to save the emails in]
 */
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const need = createRequire(path.join(root, "worker/package.json"));
const { Miniflare, Response, convertV4MiniflareOptions } = need("miniflare");
const options = convertV4MiniflareOptions ?? ((o) => o);
const { build } = need("esbuild");
const out = await build({ entryPoints: [path.join(root, "worker/src/index.ts")], bundle: true, format: "esm", write: false, logLevel: "error" });

const KEY = randomUUID();
const box = [];
let refuse = null;
const shop = (name, extra) => ({
  name, modules: true, script: out.outputFiles[0].text, compatibilityDate: "2026-07-01",
  d1Databases: { DB: "one" }, r2Buckets: ["MEDIA"],
  bindings: { ADMIN_KEY: KEY, STORE_URL: "https://shop.test", MAX_OPEN_ORDERS: "99", WHATSAPP_DIGITS: "60120000000", ...extra },
  serviceBindings: { EMAIL: "mail" }, outboundService: async () => new Response("no", { status: 404 }),
});
const mf = new Miniflare(options({ workers: [
  shop("shop", { MAIL_FROM: "orders@shop.test" }), shop("off", {}),
  { name: "mail", modules: true, compatibilityDate: "2026-07-01",
    script: `import { WorkerEntrypoint } from "cloudflare:workers";
      export default class extends WorkerEntrypoint {
        async send(m) {
          const r = await fetch("https://mail.test/", { method: "POST", body: JSON.stringify(m) });
          if (!r.ok) throw Object.assign(new Error("refused " + m.to), { code: await r.text() });
          return { messageId: "1" };
        }
      }`,
    outboundService: async (req) => {
      if (refuse) return new Response(refuse, { status: 500 });
      box.push(await req.json()); return new Response("ok");
    } },
] }));

let pass = 0, fail = 0;
const ok = (label, cond, extra = "") => {
  if (cond) { pass++; console.log(`  ok  ${label}`); } else { fail++; console.log(`  XX  ${label} ${extra}`); }
};
try {
  const db = await mf.getD1Database("DB", "shop");
  const dir = path.join(root, "worker/migrations");
  const run = async (f) => {
    const sql = readFileSync(path.join(dir, f), "utf8")
      .replace(/('(?:[^']|'')*')|--[^\n]*|\/\*[\s\S]*?\*\//g, (_, quoted) => quoted ?? " ");
    for (const q of sql.match(/(?:'(?:[^']|'')*'|[^';])+/g) ?? []) if (q.trim()) await db.prepare(q).run();
  };
  const files = readdirSync(dir).sort();
  for (const f of files) if (!f.startsWith("0020")) await run(f);
  const pid = (await db.prepare("INSERT INTO products (name, price_cents, stock, active, track_stock, sku) VALUES ('Lumi <Test>', 1900, 1000, 1, 1, 'T1')").run()).meta.last_row_id;

  const W = { shop: await mf.getWorker("shop"), off: await mf.getWorker("off") };
  let n = 0;
  const call = (p, method, body, headers = {}, to = "shop") => W[to].fetch(`https://shop.test/api/v1${p}`, {
    method, headers: { "Content-Type": "application/json", ...headers }, body: body && JSON.stringify(body) });
  const place = (email, to) => { n++; return call("/orders", "POST", {
    customer: { name: "Buy http://bad.test", phone: `0121${String(n).padStart(6, "0")}`, address: "9 Secret Road", email }, items: [{ id: pid, qty: 2 }],
  }, { "CF-Connecting-IP": `10.0.${n >> 8}.${n & 255}` }, to); };
  const order = async (email, to) => {
    const j = await (await place(email, to)).json();
    if (!j.token) throw new Error(JSON.stringify(j));
    return { ...j, id: (await db.prepare("SELECT id FROM orders WHERE token = ?").bind(j.token).first()).id };
  };
  const act = (o, action, more = {}) => call(`/admin/orders/${o.id}`, "PUT", { action, ...more }, { "X-Admin-Key": KEY });
  const tick = async (to = "shop") => { const at = box.length; await W[to].scheduled({ cron: "* * * * *" }); await new Promise((r) => setTimeout(r, 150)); return box.slice(at); };
  const log = async (o) => (await db.prepare("SELECT kind, tries, result, done_at FROM order_emails WHERE order_id = ? ORDER BY id").bind(o.id).all()).results;
  const due = () => db.prepare("UPDATE order_emails SET next_at = datetime('now', '-1 minute')").run();

  console.log("\nbefore the database change has been applied");
  let o = await order("a@b.test");
  ok("an order is still placed", Boolean(o.token) && (await tick()).length === 0);
  ok("and still moves", (await act(o, "confirm_paid")).status === 200);
  await run(files.find((f) => f.startsWith("0020")));

  console.log("\none order, start to finish");
  o = await order("Buyer@Mail.test");
  let m = await tick();
  ok("placed: one email, to the buyer, from the shop", m.length === 1 && m[0].to === "Buyer@Mail.test" && m[0].from.email === "orders@shop.test", JSON.stringify(m));
  const placed = m[0];
  ok("it has the order number, total and link", placed.subject.includes(o.order_number) && [placed.text, placed.html].every((t) => t.includes(`https://shop.test/order?t=${o.token}`)) && placed.text.includes("RM 38.00"));
  ok("it is in Bahasa Malaysia", /Kami sudah terima pesanan anda/.test(placed.text) && placed.html.includes('lang="ms"') && !/Pay |Total|Delivery|order/.test(placed.text.replace(/https?:\S+/g, "")), placed.text);
  ok("it never repeats what the customer typed", !/bad\.test|Secret Road/.test(placed.text + placed.html));
  ok("a product name cannot inject html", placed.html.includes("Lumi &lt;Test&gt;") && !placed.html.includes("<Test>"));
  ok("the next minute sends nothing", (await tick()).length === 0);
  await act(o, "confirm_paid"); m = await tick(); const paid = m[0];
  ok("paid: one email", m.length === 1 && /Bayaran diterima/.test(paid.subject));
  await act(o, "ship", { tracking_no: "630012345678", tracking_courier: "jnt" }); m = await tick(); const shipped = m[0];
  ok("shipped: number and courier link", m.length === 1 && shipped.text.includes("630012345678") && /Jejak bungkusan: https:\/\//.test(shipped.text), shipped?.text);
  await act(o, "update_tracking", { tracking_no: "630099999999" }); await act(o, "update_tracking", { tracking_no: "630099999999" }); m = await tick();
  ok("a corrected number: one email with the new one", m.length === 1 && m[0].text.includes("630099999999") && !m[0].text.includes("630012345678"));

  console.log("\nordered from the English page");
  const enBody = await (await call("/orders", "POST", { customer: { name: "Jane", phone: "0191234567", address: "9 Secret Road", email: "jane@mail.test" }, items: [{ id: pid, qty: 1 }] },
    { Origin: "http://localhost:3000", Cookie: "a=1; elfia_lang=en", "CF-Connecting-IP": "10.7.7.7" })).json();
  m = await tick();
  ok("its emails are in English", m.length === 1 && /received\. Please pay/.test(m[0].subject) && /We have your order/.test(m[0].text) && m[0].html.includes('lang="en"') && !/Pesanan|Jumlah/.test(m[0].text), m[0]?.text);
  const jane = { id: (await db.prepare("SELECT id FROM orders WHERE token = ?").bind(enBody.token).first()).id };
  await act(jane, "confirm_paid"); m = await tick();
  ok("and stay in English when the shop moves the order", m.length === 1 && /Payment received/.test(m[0].subject));

  console.log("\ncancelled, and news that is out of date");
  o = await order("c@mail.test"); await tick(); await act(o, "cancel"); m = await tick(); const cancelled = m[0];
  ok("cancelled: one email", m.length === 1 && /dibatalkan/.test(cancelled.subject));
  o = await order("c2@mail.test"); await db.prepare("UPDATE orders SET expires_at = datetime('now', '-1 minute') WHERE id = ?").bind(o.id).run();
  m = await tick();
  ok("time ran out: cancelled only, no request to pay", m.length === 1 && /dibatalkan/.test(m[0].subject), m.map((x) => x.subject).join());
  o = await order("c3@mail.test"); await act(o, "confirm_paid"); m = await tick();
  ok("paid within the minute: no request to pay", m.length === 1 && /Bayaran diterima/.test(m[0].subject));

  console.log("\nno email, or a bad one");
  o = await order(undefined); ok("no email given: nothing queued", (await log(o)).length === 0 && (await tick()).length === 0);
  ok("a mistyped email is refused at checkout", (await place("buyer@gmail")).status === 400);

  console.log("\nthe email service failing");
  refuse = "E_SENDER_DOMAIN_NOT_CONFIGURED"; o = await order("d@mail.test"); await tick();
  ok("the order is untouched, the email waits", (await log(o))[0].done_at === null && /retrying/.test((await log(o))[0].result), JSON.stringify(await log(o)));
  ok("the address is not in the record", !JSON.stringify(await log(o)).includes("mail.test"));
  refuse = null; ok("not retried at once", (await tick()).length === 0);
  await due(); ok("sent later, once", (await tick()).length === 1 && (await tick()).length === 0);
  refuse = "E_RECIPIENT_SUPPRESSED"; o = await order("e@mail.test"); await tick(); refuse = null; await due();
  ok("an address that will never work is not tried again", (await tick()).length === 0 && /failed/.test((await log(o))[0].result));
  refuse = "E_INTERNAL_SERVER_ERROR"; o = await order("f@mail.test"); await tick(); refuse = null; await due();
  await db.prepare("UPDATE order_emails SET created_at = datetime('now', '-2 days') WHERE order_id = ?").bind(o.id).run();
  ok("day-old news is dropped", (await tick()).length === 0 && /dropped/.test((await log(o))[0].result));

  console.log("\ntwo runs at once, abuse, and switched off");
  for (let i = 0; i < 5; i++) await order(`g${i}@mail.test`);
  const at = box.length; await Promise.all([tick(), tick(), tick()]); await tick();
  const to = box.slice(at).map((x) => x.to);
  ok("overlapping runs never send twice", to.length === 5 && new Set(to).size === 5, to.join());
  for (let i = 0; i < 24; i++) await order(i % 2 ? "one@mail.test" : "ONE@mail.test");
  let got = 0; for (let i = 0; i < 3; i++) got += (await tick()).length;
  ok("one address gets at most 20 in a day", got === 20, String(got));
  o = await order("h@mail.test", "off");
  ok("with no sender set, nothing is queued", (await log(o)).length === 0 && (await tick("off")).length === 0);

  const dirOut = process.argv[2];
  if (dirOut) for (const [k, v] of Object.entries({ placed, paid, shipped, cancelled })) writeFileSync(path.join(dirOut, `mail-${k}.html`), v.html);
} finally { await mf.dispose(); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
