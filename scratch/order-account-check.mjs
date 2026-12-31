/**
 * Does an order make the buyer's account, and does nobody else get into it?
 * (v1.65.0)
 *
 * Runs the REAL worker and every migration in Miniflare with a pretend email
 * service. Nothing leaves this computer.
 *
 *   node scratch/order-account-check.mjs [folder to save the emails in]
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

const box = [];
const shop = (name, extra) => ({
  name, modules: true, script: out.outputFiles[0].text, compatibilityDate: "2026-07-01",
  d1Databases: { DB: "one" }, r2Buckets: ["MEDIA"],
  bindings: { ADMIN_KEY: randomUUID(), STORE_URL: "https://shop.test", MAX_OPEN_ORDERS: "99", ...extra },
  serviceBindings: { EMAIL: "mail" }, outboundService: async () => new Response("no", { status: 404 }),
});
const mf = new Miniflare(options({ workers: [
  shop("shop", { MAIL_FROM: "orders@shop.test" }), shop("off", {}),
  { name: "mail", modules: true, compatibilityDate: "2026-07-01",
    script: `import { WorkerEntrypoint } from "cloudflare:workers";
      export default class extends WorkerEntrypoint {
        async send(m) { await fetch("https://mail.test/", { method: "POST", body: JSON.stringify(m) }); return { messageId: "1" }; }
      }`,
    outboundService: async (req) => { box.push(await req.json()); return new Response("ok"); } },
] }));

let pass = 0, fail = 0;
const ok = (label, cond, extra = "") => {
  if (cond) { pass++; console.log(`  ok  ${label}`); } else { fail++; console.log(`  XX  ${label} ${extra}`); }
};
try {
  const db = await mf.getD1Database("DB", "shop");
  const dir = path.join(root, "worker/migrations");
  for (const f of readdirSync(dir).sort()) {
    const sql = readFileSync(path.join(dir, f), "utf8")
      .replace(/('(?:[^']|'')*')|--[^\n]*|\/\*[\s\S]*?\*\//g, (_, quoted) => quoted ?? " ");
    for (const q of sql.match(/(?:'(?:[^']|'')*'|[^';])+/g) ?? []) if (q.trim()) await db.prepare(q).run();
  }
  const add = async (stock, sku) => (await db.prepare("INSERT INTO products (name, price_cents, stock, active, track_stock, sku) VALUES ('Lumi', 1900, ?, 1, 1, ?)").bind(stock, sku).run()).meta.last_row_id;
  const pid = await add(1000, "T1"), soldOut = await add(0, "T2");

  const W = { shop: await mf.getWorker("shop"), off: await mf.getWorker("off") };
  let n = 0;
  /* Every call from a new address unless one is given, so limits only bite
     where they are what is being tested. */
  /* localhost: the one origin both Miniflare and the worker accept. */
  const call = async (p, method = "GET", body, { cookie, ip, to = "shop", origin = "http://localhost:3000" } = {}) => {
    n++;
    const r = await W[to].fetch(`https://shop.test/api/v1${p}`, { method, body: body && JSON.stringify(body), headers: {
      "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}), "CF-Connecting-IP": ip ?? `10.0.${n >> 8}.${n & 255}`, ...(cookie ? { Cookie: cookie } : {}) } });
    return { status: r.status, cookie: r.headers.get("Set-Cookie")?.split(";")[0] ?? null, body: await r.json() };
  };
  const place = (email, more = {}, opts) => call("/orders", "POST", {
    customer: { name: "Nurul Test", phone: `0121${String(++n).padStart(6, "0")}`, address: "9 Jalan Contoh", email, ...more }, items: [{ id: more.item ?? pid, qty: 1 }] }, opts);
  const who = (email) => db.prepare("SELECT * FROM customers WHERE email = ?").bind(email).first();
  const orderOf = (r) => db.prepare("SELECT * FROM orders WHERE token = ?").bind(r.body.token).first();
  const settle = () => new Promise((r) => setTimeout(r, 200));
  const tick = async (to = "shop") => { const at = box.length; await W[to].scheduled({ cron: "* * * * *" }); await settle(); return box.slice(at); };
  const linkIn = (m) => m?.text.match(/https:\/\/shop\.test\/account#set=([a-f0-9]{64})/)?.[1];
  const mine = async (cookie) => (await call("/auth/orders", "GET", undefined, { cookie })).body.orders?.length;
  const set = (token, password, opts) => call("/auth/password", "POST", { token, password }, opts);
  const PW = randomUUID(), PW2 = randomUUID();

  console.log("\nan order with a new email");
  const first = await place("Nurul@Mail.test", { marketing: true });
  let c = await who("nurul@mail.test");
  ok("makes an account from the order's own details", first.status === 201 && c?.name === "Nurul Test" && c.address === "9 Jalan Contoh", JSON.stringify(first.body));
  ok("the order is in it", (await orderOf(first)).customer_id === c.id);
  ok("the promotions tick is on it", Boolean(c.marketing_consent_at));
  ok("the buyer's browser is NOT signed in", first.cookie === null);
  ok("the order page is told", (await call(`/orders/${first.body.token}`)).body.account_new === true);
  const second = await place("NURUL@mail.test");
  ok("a second order joins the same account", (await orderOf(second)).customer_id === c.id && (await db.prepare("SELECT COUNT(*) AS n FROM customers").first()).n === 1);

  console.log("\nnobody gets in without the emailed link");
  for (const [label, password] of [["an empty password", ""], ["a guess", "password123"]]) ok(`${label} is refused`, (await call("/auth/login", "POST", { email: "nurul@mail.test", password })).status === 401);
  const grab = await call("/auth/signup", "POST", { email: "nurul@mail.test", name: "Stranger", password: PW });
  ok("signing up over it is refused", grab.status === 409 && !grab.cookie && (await who("nurul@mail.test")).pw_hash === "");
  ok("a made-up link is refused", (await set("a".repeat(64), PW)).status === 410 && (await set("%", PW)).status === 410);

  console.log("\nthe link");
  const mails = await tick(), placedMail = mails[0], token = linkIn(placedMail), other = linkIn(mails[1]);
  ok("is in the order's email, to that address", mails.length === 2 && placedMail.to.toLowerCase() === "nurul@mail.test" && Boolean(token) && placedMail.html.includes(token));
  ok("is not readable from the database", !JSON.stringify((await db.prepare("SELECT * FROM sync_state").all()).results).includes(token));
  ok("a short password is refused, and the link survives", (await set(token, "short")).status === 400);
  ok("another website cannot use it", (await set(token, PW, { origin: null, cookie: "elfia_session=x" })).status === 403);
  const two = await Promise.all([set(token, PW), set(token, PW)]);
  const won = two.find((r) => r.status === 200);
  ok("two presses at once: one works", two.map((r) => r.status).sort().join() === "200,410", two.map((r) => r.status).join());
  ok("signs them in, with both orders", Boolean(won.cookie) && await mine(won.cookie) === 2);
  ok("the older link is dead too", (await set(other, PW2)).status === 410);
  ok("the password works", (await call("/auth/login", "POST", { email: "Nurul@mail.test", password: PW })).status === 200);
  ok("the order page stops saying so", (await call(`/orders/${first.body.token}`)).body.account_new === false);

  console.log("\nan email that already has an account");
  const third = await place("nurul@mail.test");
  ok("a guest order is placed but stays out of it", third.status === 201 && (await orderOf(third)).customer_id === null && await mine(won.cookie) === 2);
  ok("and its answer does not say so", Object.keys(third.body).sort().join() === Object.keys(first.body).sort().join());
  ok("its email carries no link", !linkIn((await tick())[0]));
  const inOrder = await place("someone-else@mail.test", {}, { cookie: won.cookie });
  ok("signed in: the order is theirs, whatever email is typed", (await orderOf(inOrder)).customer_id === c.id && !(await who("someone-else@mail.test")));
  await tick();

  console.log("\nasking for a link");
  let at = box.length;
  const known = await call("/auth/password-link", "POST", { email: "Nurul@Mail.test" }), unknown = await call("/auth/password-link", "POST", { email: "nobody@mail.test" });
  await settle();
  ok("same answer for a known and an unknown address", known.status === unknown.status && JSON.stringify(known.body) === JSON.stringify(unknown.body));
  ok("only the real account is emailed", box.length === at + 1 && box[at].to === "nurul@mail.test" && Boolean(linkIn(box[at])));
  const resetMail = box[at];
  const reset = await set(linkIn(resetMail), PW2);
  ok("a new password ends every earlier session", reset.status === 200 && (await call("/auth/me", "GET", undefined, { cookie: won.cookie })).status === 401);
  ok("the old password stops working", (await call("/auth/login", "POST", { email: "nurul@mail.test", password: PW })).status === 401);
  ok("the address is proven, so the guest order joins", (await orderOf(third)).customer_id === c.id);
  at = box.length;
  for (let i = 0; i < 7; i++) await call("/auth/password-link", "POST", { email: "nurul@mail.test" });
  await settle();
  ok("one inbox gets at most five a day", box.length - at === 4, String(box.length - at));
  let last; for (let i = 0; i < 6; i++) last = await call("/auth/password-link", "POST", { email: "x@mail.test" }, { ip: "10.9.9.9" });
  ok("one caller gets five an hour", last.status === 429);

  console.log("\nBahasa Malaysia first, English on request");
  const wrong = (cookie) => call("/auth/login", "POST", { email: "nobody@mail.test", password: "x" }, { cookie });
  ok("a message is in Bahasa Malaysia", (await wrong()).body.error.message === "Emel dan kata laluan itu tidak sepadan.");
  ok("in English for the English page", (await wrong("elfia_lang=en")).body.error.message === "That email and password do not match.");
  const badAddress = (cookie) => place("addr@mail.test", { address: undefined, address_parts: { unit: "1", street: "Jalan Contoh", postcode: "4300", city: "Kajang", state: "Selangor" } }, { cookie });
  ok("so are the address rules", (await badAddress()).body.error.message === "Isi poskod 5 digit." && (await badAddress("elfia_lang=en")).body.error.message === "Enter the 5-digit postcode.");
  ok("the password email is too", /Tetapkan kata laluan/.test(resetMail.subject) && /Pilih kata laluan baharu/.test(resetMail.text));

  console.log("\nold links");
  await place("late@mail.test");
  const late = linkIn((await tick())[0]);
  await db.prepare("UPDATE sync_state SET value = '1' || substr(value, instr(value, '.')) WHERE key LIKE 'password_link:%'").run();
  ok("an expired link is refused", (await set(late, PW)).status === 410 && (await who("late@mail.test")).pw_hash === "");
  await tick();
  ok("and swept away", (await db.prepare("SELECT COUNT(*) AS n FROM sync_state WHERE key LIKE 'password_link:%'").first()).n === 0);
  const paidFirst = await place("quick@mail.test");
  await db.prepare("UPDATE orders SET status = 'paid' WHERE token = ?").bind(paidFirst.body.token).run();
  await db.prepare("UPDATE order_emails SET kind = 'paid' WHERE order_id = ?").bind((await orderOf(paidFirst)).id).run();
  ok("paid within the minute: the paid email carries the link", Boolean(linkIn((await tick())[0])));

  console.log("\nno account is made");
  const count = async () => (await db.prepare("SELECT COUNT(*) AS n FROM customers").first()).n;
  const before = await count();
  const none = await place(undefined);
  ok("without an email", none.status === 201 && (await orderOf(none)).customer_id === null);
  ok("for an order that was refused", (await place("sold@mail.test", { item: soldOut })).status === 409);
  const off = await place("off@mail.test", {}, { to: "off" });
  ok("when the shop cannot send email", off.status === 201 && (await call("/auth/password-link", "POST", { email: "off@mail.test" }, { to: "off" })).status === 503);
  ok("so there are no more accounts than before", await count() === before);

  const dirOut = process.argv[2];
  if (dirOut) for (const [k, v] of Object.entries({ "account-placed": placedMail, "account-link": resetMail })) writeFileSync(path.join(dirOut, `mail-${k}.html`), v.html);
} finally { await mf.dispose(); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
