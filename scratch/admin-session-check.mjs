/**
 * Can the shop sign in to /admin, and only the shop? (v1.49.2)
 *
 * Runs the REAL worker in Miniflare. Nothing leaves this computer.
 *
 *   cd worker && npm install && cd ..
 *   node scratch/admin-session-check.mjs           (add an entry file to test another version)
 *   npx next build && node scratch/admin-session-check.mjs --serve
 *       serves the built site on http://localhost:3000 to try by hand,
 *       with the local-only passcode below.
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const need = createRequire(path.join(root, "worker/package.json"));
const { Miniflare, Response, convertV4MiniflareOptions } = need("miniflare");
const { build } = need("esbuild");
const serve = process.argv.includes("--serve");
const entry = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? path.join(root, "worker/src/index.ts");
const out = await build({ entryPoints: [path.resolve(entry)], bundle: true, format: "esm", write: false, logLevel: "error" });

const PASS = "test-passcode-123";
const store = mkdtempSync(path.join(tmpdir(), "elfia-admin-"));
const options = (passcode) => (convertV4MiniflareOptions ?? ((o) => o))({
  d1Persist: store,
  workers: [{ name: "shop", modules: true, script: out.outputFiles[0].text, compatibilityDate: "2026-07-01",
    d1Databases: ["DB"], r2Buckets: ["MEDIA"],
    bindings: { ADMIN_KEY: passcode, STORE_URL: "https://shop.test" },
    outboundService: () => new Response("offline", { status: 503 }) }],
});
const mf = new Miniflare(options(PASS));

let pass = 0, fail = 0;
const ok = (label, cond, extra = "") => {
  if (cond) { pass++; console.log(`  ok  ${label}`); } else { fail++; console.log(`  XX  ${label} ${extra}`); }
};
const migrate = async () => {
  const db = await mf.getD1Database("DB"), dir = path.join(root, "worker/migrations");
  for (const f of readdirSync(dir).sort()) {
    const sql = readFileSync(path.join(dir, f), "utf8")
      .replace(/('(?:[^']|'')*')|--[^\n]*|\/\*[\s\S]*?\*\//g, (_, quoted) => quoted ?? " ");
    for (const q of sql.match(/(?:'(?:[^']|'')*'|[^';])+/g) ?? []) if (q.trim()) await db.prepare(q).run();
  }
  return db;
};

const checks = async () => {
  const db = await migrate();
  const HOME = "https://shop.test";
  let ip = "10.0.0.1";
  const call = (method, p, { body, cookie, key, origin = HOME } = {}) => mf.dispatchFetch(`${HOME}/api/v1/admin${p}`, {
    method, body: body && JSON.stringify(body),
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip, ...(origin ? { Origin: origin } : {}),
      ...(cookie ? { Cookie: cookie } : {}), ...(key === undefined ? {} : { "X-Admin-Key": key }) } });
  const signIn = (key, o = {}) => call("POST", "/session", { body: { key }, ...o });
  const jar = (r) => (r.headers.get("set-cookie") ?? "").split(";")[0];
  const see = async (cookie) => (await call("GET", "/orders", { cookie, key: "", origin: null })).status;

  console.log("\nsigning in");
  ok("nothing shows before signing in", await see() === 401);
  const wrong = await signIn("nope");
  ok("a wrong passcode is refused, with no cookie", wrong.status === 401 && !wrong.headers.get("set-cookie"));
  const r = await signIn(PASS), cookie = jar(r), flags = r.headers.get("set-cookie") ?? "";
  ok("the right one signs in", r.status === 200 && /^elfia_admin=[a-f0-9]{64}$/.test(cookie), `${r.status}`);
  ok("the cookie is HttpOnly, Secure, Strict and admin-only",
    /HttpOnly/.test(flags) && /Secure/.test(flags) && /SameSite=Strict/.test(flags) && /Path=\/api\/v1\/admin;/.test(flags));
  ok("orders open with the cookie, as the page asks for them", await see(cookie) === 200);
  ok("a made-up cookie is refused", await see(`elfia_admin=${"a".repeat(64)}`) === 401);
  const rows = JSON.stringify((await db.prepare("SELECT * FROM sync_state").all()).results);
  ok("the database holds neither the cookie nor the passcode", !!cookie && !rows.includes(cookie.split("=")[1]) && !rows.includes(PASS));

  console.log("\nchanges need the shop's own page");
  const test = (origin) => call("POST", "/gateway-test", { cookie, key: "", origin });
  ok("from the shop: allowed", (await test(HOME)).status === 200);
  ok("from another site: refused", (await test("https://evil.test")).status === 403);
  ok("with no origin: refused", (await test(null)).status === 403);
  ok("another site cannot sign in either", (await signIn(PASS, { origin: "https://evil.test" })).status === 403);
  ok("the passcode header still works for scripts", (await call("GET", "/orders", { key: PASS, origin: null })).status === 200);

  console.log("\nthe lockout");
  ip = "10.0.0.2";
  for (let i = 0; i < 15; i++) await see();
  ok("opening the page 15 times costs no tries", (await signIn(PASS)).status === 200);
  const seen = [];
  for (let i = 0; i < 11; i++) seen.push((await signIn("nope")).status);
  ok("ten wrong tries, then locked", seen.slice(0, 10).every((s) => s === 401) && seen[10] === 429, seen.join());
  ok("locked out even with the right passcode", (await signIn(PASS)).status === 429);
  ok("and by the header", (await call("GET", "/orders", { key: PASS })).status === 429);
  ok("someone already signed in is not affected", await see(cookie) === 200);
  ip = "10.0.0.3";
  ok("nor is another address", (await signIn(PASS)).status === 200);

  console.log("\nending a session");
  const other = jar(await signIn(PASS));
  const bye = await call("POST", "/logout", { cookie });
  ok("signing out clears the cookie", bye.status === 200 && /Max-Age=0/.test(bye.headers.get("set-cookie") ?? ""));
  ok("and the old cookie is dead", await see(cookie) === 401);
  ok("other devices stay signed in", await see(other) === 200);
  await db.prepare("UPDATE sync_state SET value = '1' || substr(value, instr(value, '.')) WHERE key LIKE 'admin_session:%'").run();
  ok("an expired session is refused", await see(other) === 401);
  const last = jar(await signIn(PASS));
  const before = await see(last);
  await mf.setOptions(options("another-local-one"));
  ok("changing the passcode ends every session", before === 200 && await see(last) === 401);
};

if (serve) {
  await migrate();
  const site = path.join(root, "out");
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2" };
  http.createServer(async (req, res) => {
    const u = new URL(req.url, "http://localhost:3000");
    if (u.pathname.startsWith("/api/")) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const { host, connection, "content-length": _, ...headers } = req.headers;
      const r = await mf.dispatchFetch(u.href, { method: req.method, headers, body: chunks.length ? Buffer.concat(chunks) : undefined });
      const cookies = r.headers.getSetCookie();
      res.writeHead(r.status, { "content-type": r.headers.get("content-type") ?? "", ...(cookies.length ? { "set-cookie": cookies } : {}) });
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    const base = path.join(site, path.normalize(u.pathname));
    const file = [base, `${base}.html`, path.join(base, "index.html")].find((f) => f.startsWith(site) && existsSync(f) && statSync(f).isFile());
    if (!file) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  }).listen(3000, "127.0.0.1", () => console.log("http://localhost:3000/admin"));
} else {
  try { await checks(); } finally { await mf.dispose(); rmSync(store, { recursive: true, force: true, maxRetries: 5 }); }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exitCode = fail ? 1 : 0;
}
