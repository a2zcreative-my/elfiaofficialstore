/**
 * Is any online payment lost or overwritten? (v1.49.0)
 *
 * Runs the REAL worker and every migration in Miniflare, with a pretend
 * Bayarcash answering its outbound calls. Nothing leaves this computer.
 *
 *   cd worker && npm install && cd ..
 *   node scratch/payment-settlement-check.mjs
 *
 * Pass another entry file to test that version of the worker instead.
 */
import { createHmac, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const need = createRequire(path.join(root, "worker/package.json"));
const { Miniflare, Response, convertV4MiniflareOptions } = need("miniflare");
/* Newer Miniflare takes a different options shape and ships a converter. */
const options = convertV4MiniflareOptions ?? ((o) => o);
const { build } = need("esbuild");

const entry = path.resolve(process.argv[2] ?? path.join(root, "worker/src/index.ts"));
const out = await build({ entryPoints: [entry], bundle: true, format: "esm", write: false, logLevel: "error" });

/* Made up fresh each run, so nothing here even looks like a credential. */
const SECRET = randomUUID(), KEY = randomUUID();
const intents = new Map(), sent = [];
let qrOn = true;
const mf = new Miniflare(options({
  workers: [{ name: "shop", modules: true, script: out.outputFiles[0].text, compatibilityDate: "2026-07-01",
  d1Databases: ["DB"], r2Buckets: ["MEDIA"],
  bindings: {
    ADMIN_KEY: KEY, BAYARCASH_PAT: "x", BAYARCASH_PORTAL: "x", BAYARCASH_SECRET: SECRET,
    BAYARCASH_SANDBOX: "1", STORE_URL: "https://shop.test", MAX_OPEN_ORDERS: "99",
  },
  outboundService: async (req) => {
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/v3/payment-intents")) return new Response("no", { status: 404 });
    if (req.method === "POST") {
      const b = await req.json(), id = `pi_${1000 + intents.size}`;
      const signed = ["amount", "order_number", "payer_email", "payer_name", "payment_channel"].map((k) => b[k]).join("|");
      sent.push({ channel: b.payment_channel, key: req.headers.get("Idempotency-Key"),
        signed: createHmac("sha256", SECRET).update(signed).digest("hex") === b.checksum });
      if (b.payment_channel === 6 && !qrOn) return Response.json({ message: "channel not active" }, { status: 422 });
      intents.set(id, { status: "new", amount: b.amount, order_number: b.order_number, attempts: [] });
      return Response.json({ id, url: `https://pay.test/${id}` });
    }
    const it = intents.get(u.pathname.split("/").pop());
    return it ? Response.json(it) : new Response("no", { status: 404 });
  },
}] }));

let pass = 0, fail = 0;
const ok = (label, cond, extra = "") => {
  if (cond) { pass++; console.log(`  ok  ${label}`); }
  else { fail++; console.log(`  XX  ${label} ${extra}`); }
};
try {
  const db = await mf.getD1Database("DB");
  const dir = path.join(root, "worker/migrations");
  for (const f of readdirSync(dir).sort()) {
    const sql = readFileSync(path.join(dir, f), "utf8")
      .replace(/('(?:[^']|'')*')|--[^\n]*|\/\*[\s\S]*?\*\//g, (_, quoted) => quoted ?? " ");
    for (const q of sql.match(/(?:'(?:[^']|'')*'|[^';])+/g) ?? []) if (q.trim()) await db.prepare(q).run();
  }
  const { meta } = await db.prepare(
    "INSERT INTO products (name, price_cents, stock, active, track_stock, sku) VALUES ('Test', 5000, 1000, 1, 1, 'T1')").run();
  const pid = meta.last_row_id;

  let n = 0;
  const call = (p, method = "POST", body, headers = {}) => mf.dispatchFetch(`https://shop.test/api/v1${p}`, {
    method, headers: { "Content-Type": "application/json", ...headers }, body: body && JSON.stringify(body) });
  const order = async () => {
    n++;
    const r = await call("/orders", "POST", {
      customer: { name: "A", phone: `0121${String(n).padStart(6, "0")}`, address: "x" }, items: [{ id: pid, qty: 1 }],
    }, { "CF-Connecting-IP": `10.0.0.${n}` });
    const j = await r.json();
    if (!j.token) throw new Error(JSON.stringify(j));
    return j;
  };
  const pay = async (o) => (await (await call(`/orders/${o.token}/pay`)).json()).url.split("/").pop();
  const settleAtBank = (id) => { intents.get(id).status = "paid"; };
  const callback = (o, good = true) => {
    const f = { transaction_id: "t1", exchange_reference_number: "", exchange_transaction_id: "", order_number: o.order_number,
      currency: "MYR", amount: "50.00", payer_bank_name: "", status: "3", status_description: "" };
    const sum = createHmac("sha256", SECRET).update(Object.keys(f).sort().map((k) => f[k]).join("|")).digest("hex");
    return call("/payments/bayarcash/callback", "POST", { ...f, checksum: good ? sum : "0".repeat(64) });
  };
  const row = (o) => db.prepare("SELECT * FROM orders WHERE token = ?").bind(o.token).first();
  const stock = async () => (await db.prepare("SELECT stock FROM products WHERE id = ?").bind(pid).first()).stock;
  const cancel = async (o) => call(`/admin/orders/${(await row(o)).id}`, "PUT", { action: "cancel" }, { "X-Admin-Key": KEY });
  const count = (s, w) => (s ?? "").split(w).length - 1;

  console.log("\npaying normally, and forgeries");
  let o = await order(), a = await pay(o), b;
  await callback(o);
  ok("an unpaid intent does not settle the order", (await row(o)).status === "pending_payment");
  settleAtBank(a);
  ok("a bad checksum is refused", (await callback(o, false)).status === 403 && (await row(o)).status === "pending_payment");
  await callback(o); await callback(o);
  ok("a paid intent settles it, with no false alarm on a repeat", (await row(o)).status === "paid" && !(await row(o)).admin_notes, JSON.stringify(await row(o)));
  o = await order(); a = await pay(o); settleAtBank(a); intents.get(a).amount = "1.00"; await callback(o);
  ok("a short payment does not settle it", (await row(o)).status === "pending_payment");
  o = await order(); a = await pay(o); settleAtBank(a); intents.get(a).order_number = "OTHER"; await callback(o);
  ok("an intent for another order does not settle it", (await row(o)).status === "pending_payment");

  console.log("\nevery shape `attempts` may arrive in");
  for (const [name, attempts] of [
    ["a list", [{ transaction_id: "trx_1", status: 3 }]], ["one object", { transaction_id: "trx_1", status: 3 }],
    ["null", null], ["missing", undefined], ["a list holding null", [null]],
  ]) {
    o = await order(); a = await pay(o); settleAtBank(a); intents.get(a).attempts = attempts; await callback(o);
    ok(`${name}: the payment is credited`, (await row(o)).status === "paid", (await row(o)).status);
  }
  o = await order(); a = await pay(o); intents.get(a).status = "unpaid";
  intents.get(a).attempts = { transaction_id: "trx_1", status: 2 }; await callback(o);
  ok("a failed attempt is still not a payment", (await row(o)).status === "pending_payment");

  console.log("\nPay pressed twice");
  o = await order(); a = await pay(o); b = await pay(o); settleAtBank(a); await callback(o);
  ok("paying on the FIRST page is credited by the callback", a !== b && (await row(o)).status === "paid");
  settleAtBank(b); await callback(o); await callback(o);
  ok("paying on both is flagged once", count((await row(o)).admin_notes, "[POSSIBLE DOUBLE PAYMENT]") === 1);
  o = await order(); a = await pay(o); await pay(o); settleAtBank(a);
  const v = await (await call(`/orders/${o.token}/verify-payment`)).json();
  ok("and by the customer's own check", v.paid === true && (await row(o)).status === "paid");

  console.log("\nDuitNow QR");
  const press = (o, body) => call(`/orders/${o.token}/pay`, "POST", body);
  const idOf = async (r) => (await r.json()).url.split("/").pop();
  o = await order();
  await press(o); const plain = sent.at(-1);
  a = await idOf(await press(o, { method: "fpx" })); const fpx = sent.at(-1);
  b = await idOf(await press(o, { method: "duitnow_qr", in_app: "TikTok" })); const qr = sent.at(-1);
  ok("a page that names no method still gets FPX", plain.channel === 1 && fpx.channel === 1);
  ok("QR asks for channel 6, correctly signed", qr.channel === 6 && qr.signed && fpx.signed, JSON.stringify(qr));
  ok("switching to QR is not mistaken for a repeat of FPX", qr.key !== fpx.key, qr.key);
  settleAtBank(b); await callback(o);
  ok("paying by QR settles the order", (await row(o)).status === "paid" && !(await row(o)).admin_notes);
  settleAtBank(a); await callback(o);
  ok("paying by FPX as well is flagged", count((await row(o)).admin_notes, "[POSSIBLE DOUBLE PAYMENT]") === 1);
  o = await order(); const asked = sent.length;
  const bad = [];
  for (const method of ["cards", "toString", 6, ""]) bad.push((await press(o, { method })).status);
  ok("an unknown method is refused before Bayarcash is asked", bad.every((s) => s === 400) && sent.length === asked, bad.join());
  qrOn = false;
  const no = await press(o, { method: "duitnow_qr" }), msg = (await no.json()).error?.message ?? "";
  const hint = (await db.prepare("SELECT value FROM sync_state WHERE key = 'last_gateway_hint'").first())?.value ?? "";
  ok("QR not switched on: a clear message, and the cause is recorded", no.status === 502 && /DuitNow QR/.test(msg) && /switched on/.test(hint), `${no.status} ${msg}`);
  ok("and FPX still works for that order", (await press(o, { method: "fpx" })).status === 200);

  console.log("\nmoney after a cancellation");
  o = await order(); a = await pay(o); await cancel(o); const before = await stock();
  await callback(o);
  ok("no payment, no flag", !(await row(o)).admin_notes);
  settleAtBank(a); await callback(o); await callback(o);
  ok("flagged once, still cancelled, stock untouched", (await row(o)).status === "cancelled"
    && count((await row(o)).admin_notes, "[PAID AFTER CANCEL]") === 1 && (await stock()) === before);

  console.log("\ncancel and payment at the same moment, 40 times");
  let paidN = 0, cancelledN = 0, wrong = [];
  for (let i = 0; i < 40; i++) {
    o = await order(); a = await pay(o); settleAtBank(a);
    const s0 = await stock();
    const id = (await row(o)).id;
    const doCancel = () => call(`/admin/orders/${id}`, "PUT", { action: "cancel" }, { "X-Admin-Key": KEY });
    const later = (fn) => new Promise((r) => setTimeout(r, i % 8)).then(fn);
    const [c] = await Promise.all([i % 2 ? later(doCancel) : doCancel(), i % 2 ? callback(o) : later(() => callback(o))]);
    const r = await row(o), back = (await stock()) - s0;
    const events = (await db.prepare("SELECT status FROM order_events WHERE order_id = ?").bind(id).all()).results.map((e) => e.status);
    if (r.status === "paid") { paidN++; if (c.status !== 409 || back !== 0) wrong.push("paid but cancelled too"); }
    else { cancelledN++; if (c.status !== 200 || back !== 1 || events.includes("paid") || !/PAID AFTER CANCEL/.test(r.admin_notes ?? "")) wrong.push("payment overwritten or unflagged"); }
  }
  ok(`one side always wins cleanly (${paidN} paid, ${cancelledN} cancelled and flagged)`, wrong.length === 0, `${wrong.length} wrong: ${wrong[0]}`);

  console.log("\na receipt still uploading when the payment lands");
  o = await order(); a = await pay(o); settleAtBank(a);
  let push; const body = new ReadableStream({ start(c) { push = c; } });
  const up = mf.dispatchFetch(`https://shop.test/api/v1/orders/${o.token}/receipt`,
    { method: "POST", headers: { "Content-Type": "image/png" }, body, duplex: "half" });
  push.enqueue(new Uint8Array(10));
  await new Promise((r) => setTimeout(r, 500));
  await callback(o);
  const mid = (await row(o)).status;
  push.enqueue(new Uint8Array(10)); push.close();
  const res = await up;
  ok("the order stays paid", mid === "paid" && (await row(o)).status === "paid" && res.status === 409, `${mid} -> ${(await row(o)).status} (${res.status})`);
  ok("the refused file is not kept", (await (await mf.getR2Bucket("MEDIA")).list({ prefix: `receipts/${(await row(o)).id}-` })).objects.length === 0);
} finally { await mf.dispose(); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
