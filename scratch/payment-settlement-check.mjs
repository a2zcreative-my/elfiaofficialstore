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
const SECRET = randomUUID(), KEY = randomUUID(), BRIDGE = randomUUID();
const intents = new Map(), asks = [];
let qrOn = true;
const mf = new Miniflare(options({
  workers: [{ name: "shop", modules: true, script: out.outputFiles[0].text, compatibilityDate: "2026-07-01",
  d1Databases: ["DB"], r2Buckets: ["MEDIA"],
  bindings: {
    ADMIN_KEY: KEY, BRIDGE_KEY: BRIDGE, BAYARCASH_PAT: "x", BAYARCASH_PORTAL: "x", BAYARCASH_SECRET: SECRET,
    BAYARCASH_SANDBOX: "1", STORE_URL: "https://shop.test", MAX_OPEN_ORDERS: "99",
  },
  outboundService: async (req) => {
    const u = new URL(req.url);
    if (!u.pathname.startsWith("/v3/payment-intents")) return new Response("no", { status: 404 });
    if (req.method === "POST") {
      const b = await req.json(), id = `pi_${1000 + intents.size}`;
      const signed = ["amount", "order_number", "payer_email", "payer_name", "payment_channel"].map((k) => b[k]).join("|");
      asks.push({ channel: b.payment_channel, key: req.headers.get("Idempotency-Key"),
        signed: createHmac("sha256", SECRET).update(signed).digest("hex") === b.checksum });
      if (b.payment_channel !== 1 && !qrOn) return Response.json({ message: "channel not active" }, { status: 422 });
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

  console.log("\nDuitNow QR and Boost PayFlex");
  const press = (o, body) => call(`/orders/${o.token}/pay`, "POST", body);
  const idOf = async (r) => (await r.json()).url.split("/").pop();
  o = await order();
  await press(o); const plain = asks.at(-1);
  a = await idOf(await press(o, { method: "fpx" })); const fpx = asks.at(-1);
  b = await idOf(await press(o, { method: "duitnow_qr", in_app: "TikTok" })); const qr = asks.at(-1);
  ok("a page that names no method still gets FPX", plain.channel === 1 && fpx.channel === 1);
  ok("QR asks for channel 6, correctly signed", qr.channel === 6 && qr.signed && fpx.signed, JSON.stringify(qr));
  ok("switching to QR is not mistaken for a repeat of FPX", qr.key !== fpx.key, qr.key);
  settleAtBank(b); await callback(o);
  ok("paying by QR settles the order", (await row(o)).status === "paid" && !(await row(o)).admin_notes);
  settleAtBank(a); await callback(o);
  ok("paying by FPX as well is flagged", count((await row(o)).admin_notes, "[POSSIBLE DOUBLE PAYMENT]") === 1);
  o = await order(); const asked = asks.length;
  const bad = [];
  for (const method of ["cards", "toString", 6, ""]) bad.push((await press(o, { method })).status);
  ok("an unknown method is refused before Bayarcash is asked", bad.every((s) => s === 400) && asks.length === asked, bad.join());
  o = await order();
  const viaQr = await idOf(await press(o, { method: "duitnow_qr" })), q = asks.at(-1);
  b = await idOf(await press(o, { method: "boost_payflex" })); const flex = asks.at(-1);
  ok("Boost PayFlex asks for channel 8, correctly signed", flex.channel === 8 && flex.signed, JSON.stringify(flex));
  ok("and switching from QR to it opens its own page", flex.key !== q.key && b !== viaQr);
  settleAtBank(b); await callback(o);
  ok("paying by PayFlex settles the order, in the portal's terms", (await row(o)).status === "paid" && (await row(o)).payment_method === "fpx" && !(await row(o)).admin_notes);
  o = await order();
  const offers = (await (await call(`/orders/${o.token}`, "GET")).json()).config;
  ok("the order page is told all three online methods", offers?.gateway === true && offers.gateway_methods?.join() === "fpx,duitnow_qr,boost_payflex", JSON.stringify(offers?.gateway_methods));
  qrOn = false;
  const flexNo = await press(o, { method: "boost_payflex" }), flexMsg = (await flexNo.json()).error?.message ?? "";
  ok("PayFlex not switched on: the message names it", flexNo.status === 502 && /Boost PayFlex/.test(flexMsg), `${flexNo.status} ${flexMsg}`);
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

  console.log("\nthe customer cancels their own order (v1.54.0)");
  const mine = (o, p = "cancel", headers) => call(`/orders/${o.token}/${p}`, "POST", undefined, headers);
  const codeOf = async (r) => (await r.json()).error?.code;
  o = await order(); let s1 = await stock();
  let r1 = await mine(o);
  ok("an unpaid order is cancelled and restocked", r1.status === 200 && (await row(o)).status === "cancelled" && (await stock()) === s1 + 1);
  ok("the portal is told the pieces came back", (await db.prepare("SELECT SUM(delta) AS d FROM stock_events WHERE order_number = ?").bind(o.order_number).first()).d === 0);
  ok("updated_at moves, so the orders feed resends it", Boolean((await row(o)).updated_at));
  r1 = await mine(o);
  ok("cancelling twice restocks once", r1.status === 200 && (await stock()) === s1 + 1);
  o = await order(); s1 = await stock();
  await Promise.all([mine(o), mine(o), mine(o)]);
  ok("three presses at once restock once", (await stock()) === s1 + 1);
  o = await order(); a = await pay(o); settleAtBank(a); s1 = await stock();
  ok("money that just landed wins over the cancel", (await codeOf(await mine(o))) === "already_paid" && (await row(o)).status === "paid" && (await stock()) === s1);
  o = await order(); a = await pay(o);
  ok("an opened but unpaid bank page does not block it", (await mine(o)).status === 200);
  o = await order(); a = await pay(o); intents.delete(a);
  ok("no answer from the bank: not cancelled", (await codeOf(await mine(o))) === "payment_unsure" && (await row(o)).status === "pending_payment");
  o = await order(); await db.prepare("UPDATE orders SET status = 'payment_review' WHERE token = ?").bind(o.token).run();
  ok("a receipt already sent: not cancelled", (await codeOf(await mine(o))) === "receipt_sent" && (await row(o)).status === "payment_review");
  o = await order();
  ok("another website cannot cancel it", (await mine(o, "cancel", { Origin: "https://evil.test" })).status === 403 && (await row(o)).status === "pending_payment");
  ok("an unknown order is not found", (await mine({ token: "f".repeat(32) })).status === 404);

  console.log("\nthe portal corrects an unpaid order (v1.55.0)");
  const act = (o, body, key = BRIDGE) => call(`/bridge/orders/${o.order_number}`, "POST", body, { "X-Bridge-Key": key });
  const edit = (o, body, key) => act(o, { action: "edit", ...body }, key);
  o = await order(); let w = await row(o);
  let e1 = await edit(o, { shipping_cents: 350, was: { shipping_cents: w.shipping_cents } });
  let e2 = await row(o);
  ok("postage changes and the total follows it", e1.status === 200 && e2.shipping_cents === 350 && e2.total_cents === e2.subtotal_cents + 350 && (await e1.json()).total_cents === e2.total_cents);
  ok("the change is in the order's history, and the feed resends it", Boolean(e2.updated_at)
    && /new total RM 53\.50/.test((await db.prepare("SELECT note FROM order_events WHERE order_id = ? ORDER BY id DESC").bind(e2.id).first()).note));
  ok("a total sent in is ignored", (await edit(o, { shipping_cents: 400, total_cents: 1 })).status === 200 && (await row(o)).total_cents === 5400);
  ok("a stale screen is refused", (await codeOf(await edit(o, { shipping_cents: 100, was: { shipping_cents: 350 } }))) === "conflict" && (await row(o)).shipping_cents === 400);
  for (const bad of [-1, 1.5, "300", 100001, null]) ok(`postage ${JSON.stringify(bad)} is refused`, (await edit(o, { shipping_cents: bad })).status === 400 && (await row(o)).shipping_cents === 400);
  ok("free postage is allowed", (await edit(o, { shipping_cents: 0 })).status === 200 && (await row(o)).total_cents === 5000);
  s1 = await stock();
  e1 = await edit(o, { customer_name: "B", phone: "+60 12-999 8888", address: "New place" }); e2 = await row(o);
  ok("name, phone and address change, stock and items do not", e1.status === 200 && e2.customer_name === "B" && e2.address === "New place" && e2.phone_digits === "60129998888" && (await stock()) === s1 && e2.items === w.items);
  ok("an empty address or a short phone is refused", (await edit(o, { address: " " })).status === 400 && (await edit(o, { phone: "123" })).status === 400);
  ok("nothing changed is said", (await edit(o, {})).status === 400);
  ok("the wrong key cannot edit", (await edit(o, { shipping_cents: 1 }, "nope")).status !== 200 && (await row(o)).shipping_cents === 0);
  a = await pay(o);
  ok("an open bank page locks the postage, not the address", intents.get(a).amount === "50.00" && (await codeOf(await edit(o, { shipping_cents: 500 }))) === "payment_open"
    && (await edit(o, { address: "Third" })).status === 200 && (await row(o)).total_cents === 5000);
  settleAtBank(a);
  ok("the portal's cancel loses to money that just landed", (await codeOf(await act(o, { action: "cancel" }))) === "already_paid" && (await row(o)).status === "paid");
  ok("a paid order cannot be edited or cancelled", (await edit(o, { address: "Z" })).status === 409 && (await act(o, { action: "cancel" })).status === 409 && (await row(o)).status === "paid");
  o = await order(); await db.prepare("UPDATE orders SET status = 'payment_review' WHERE token = ?").bind(o.token).run();
  ok("a receipt already sent locks the postage", (await codeOf(await edit(o, { shipping_cents: 5 }))) === "receipt_sent" && (await edit(o, { address: "Y" })).status === 200);
  o = await order(); s1 = await stock();
  ok("the portal cancels an unpaid order once", (await act(o, { action: "cancel" })).status === 200 && (await act(o, { action: "cancel" })).status === 409 && (await stock()) === s1 + 1);
  o = await order(); a = await pay(o); intents.delete(a);
  ok("no answer from the bank: the portal does not cancel", (await codeOf(await act(o, { action: "cancel" }))) === "payment_unsure" && (await row(o)).status === "pending_payment");

  /* v1.56.0 — the address line by line, and the customer's own change of it */
  const good = { unit: " 08-01-02, ", street: "Persiaran  Indahpura 6", area: "", postcode: "81000", city: "Kulai", state: "Johor" };
  const place = async (address_parts, phone = "0129990000") => call("/orders", "POST",
    { customer: { name: "A", phone, address: "ignored", address_parts }, items: [{ id: pid, qty: 1 }] }, { "CF-Connecting-IP": `10.1.0.${++n % 250}` });
  s1 = await stock();
  for (const [what, bad] of [["no unit", { unit: " , " }], ["no street", { street: "6" }], ["a short postcode", { postcode: "8100" }],
    ["a postcode that does not exist", { postcode: "99999" }], ["no city", { city: "" }], ["an unknown state", { state: "Texas" }],
    ["a postcode from another state", { state: "Selangor" }]]) ok(`an order with ${what} is refused`, (await place({ ...good, ...bad })).status === 400);
  ok("no parts, or a short phone, is refused", (await place(null)).status === 400 && (await place(good, "0123")).status === 400);
  ok("a refused order takes no stock", (await stock()) === s1);
  o = await (await place({ ...good, state: "Selangor", confirmed: true })).json();
  ok("a confirmed postcode and state are accepted", (await row(o)).address === "08-01-02\nPersiaran Indahpura 6\n81000 Kulai\nSelangor", JSON.stringify(o));
  const move = (o, parts, was, headers) => call(`/orders/${o.token}/address`, "PUT", { address_parts: parts, was }, headers);
  w = await row(o);
  e1 = await move(o, { ...good, area: "Bandar Indahpura" }, w.address); e2 = await row(o);
  ok("the customer changes the address and nothing else", e1.status === 200 && e2.address === "08-01-02\nPersiaran Indahpura 6\nBandar Indahpura\n81000 Kulai\nJohor"
    && e2.total_cents === w.total_cents && e2.phone === w.phone && e2.customer_name === w.customer_name && e2.status === w.status);
  ok("it is in the history, and the feed resends it", Boolean(e2.updated_at)
    && /changed by the customer/.test((await db.prepare("SELECT note FROM order_events WHERE order_id = ? ORDER BY id DESC").bind(e2.id).first()).note));
  ok("a stale page does not overwrite it", (await codeOf(await move(o, good, w.address))) === "conflict" && (await row(o)).address === e2.address);
  ok("a bad address, another site and a wrong link are refused", (await move(o, { ...good, unit: "" }, e2.address)).status === 400
    && (await move(o, good, e2.address, { Origin: "https://evil.example" })).status === 403 && (await move({ token: "0".repeat(32) }, good)).status === 404
    && (await row(o)).address === e2.address);
  for (const [st, code] of [["payment_review", 200], ["paid", 409], ["shipped", 409], ["completed", 409], ["cancelled", 409]]) {
    await db.prepare("UPDATE orders SET status = ?, address = 'old' WHERE token = ?").bind(st, o.token).run();
    const r = await move(o, good, "old");
    ok(`address change while ${st}: ${code === 200 ? "allowed" : "refused"}`, r.status === code && ((await row(o)).address === "old") === (code !== 200));
  }

  let mismatch = 0, sent = 0;
  for (let i = 0; i < 40; i++) {
    o = await order();
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const [p] = await Promise.all([wait(i % 4).then(() => call(`/orders/${o.token}/pay`)), wait((i >> 2) % 4).then(() => edit(o, { shipping_cents: 900 }))]);
    if (p.status !== 200) continue;
    sent++;
    if (Math.round(Number(intents.get((await p.json()).url.split("/").pop()).amount) * 100) !== (await row(o)).total_cents) mismatch++;
  }
  ok(`edit and Pay at the same moment, 40 times: nobody pays an old total (${sent} sent to the bank)`, sent > 0 && mismatch === 0, `${mismatch} wrong`);

  console.log("\nphone number alone (v1.54.0)");
  const from = (p, body, ip) => call(p, "POST", body, { "CF-Connecting-IP": ip });
  const ph = (await row(o)).phone;
  let seen = "";
  for (const [i, p] of [ph, `6${ph}`, `+60 ${ph.slice(1, 3)}-${ph.slice(3)}`].entries()) {
    const t = await (await from("/orders/by-phone", { phone: p }, `10.1.0.${i}`)).text(); seen += t;
    ok(`${p}: finds the order`, JSON.parse(t).orders?.length === 1, t);
  }
  ok("only status, total and month are given", Object.keys(JSON.parse(await (await from("/orders/by-phone", { phone: ph }, "10.1.0.9")).text()).orders[0]).sort().join() === "month,status,total_cents"
    && !seen.includes(o.token) && !seen.includes(o.order_number));
  ok("another number finds nothing", (await (await from("/orders/by-phone", { phone: "0199999999" }, "10.1.0.8")).json()).orders.length === 0);
  let last; for (let i = 0; i < 9; i++) last = await from("/orders/by-phone", { phone: `01988888${10 + i}` }, "10.1.0.7");
  ok("the ninth try in fifteen minutes is refused", last.status === 429);
  const look = (num, ip) => from("/orders/lookup", { order_number: num, phone: ph }, ip);
  ok("order number and phone still open it", (await (await look(o.order_number, "10.2.0.1")).json()).token === o.token);
  for (let i = 0; i < 5; i++) last = await look(`ELF-010100-${i}`, `10.2.1.${i}`);
  ok("five wrong order numbers are plain misses", last.status === 404);
  ok("then that phone is closed, from any address", (await look(o.order_number, "10.2.2.1")).status === 429);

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
