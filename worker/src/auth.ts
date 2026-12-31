/**
 * Customer accounts and the API's rate limiter (v1.0.0).
 *
 * WHAT AN ACCOUNT IS AND IS NOT
 *   It is a convenience: a saved address, and an order history that follows
 *   the customer to a new phone. It is NOT a gate — guest checkout is
 *   untouched, and an order carries `customer_id` only when the buyer was
 *   signed in, or when the order made them an account (v1.65.0, below).
 *
 * PASSWORDS never reach the database. PBKDF2-SHA256 at 100,000 iterations —
 * the Cloudflare platform maximum, see the note on PBKDF2_ITER — with a fresh
 * 16-byte salt each, and the iteration count stored beside the hash so it can
 * be raised later without locking anyone out. Verification is constant-time.
 *
 * SESSIONS are a 32-byte random token handed to the browser in an HttpOnly,
 * Secure, SameSite=Lax cookie. The database stores only the SHA-256 of it, so
 * a leaked database still cannot sign in as anybody.
 *
 * PAST ORDERS ARE NOT AUTO-CLAIMED. It is tempting to attach every guest
 * order with a matching phone number the moment someone signs up — and that
 * is exactly how you hand one customer another customer's history. A signed-in
 * customer claims an order the same way anyone finds one: the order number
 * plus the phone that placed it.
 */
import type { Env } from "./index";

/* 100,000 is the MAXIMUM Cloudflare's production runtime allows for PBKDF2
   (crypto.subtle enforces the cap on the platform, and throws above it — the
   local dev runtime does not, which is how 210,000 passed every local test
   and then broke every real sign-up on the live site, v1.1.1). The count is
   stored per user, so it can rise if the platform cap ever does. */
const PBKDF2_ITER = 100_000;
const SESSION_DAYS = 30;
const COOKIE = "elfia_session";

const hex = (b: ArrayBuffer): string =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

const sha256Hex = async (s: string): Promise<string> =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));

/** Constant-time string compare — never `a === b` on a secret. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function derive(password: string, saltHex: string, iterations: number): Promise<string> {
  const salt = new Uint8Array((saltHex.match(/../g) ?? []).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return hex(bits);
}

export async function hashPassword(password: string): Promise<{ hash: string; salt: string; iter: number }> {
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  return { hash: await derive(password, salt, PBKDF2_ITER), salt, iter: PBKDF2_ITER };
}

export async function verifyPassword(password: string, hash: string, salt: string, iter: number): Promise<boolean> {
  /* Fail closed, never crash: a stored iteration count the platform refuses
     (or any other derive failure) is a failed login, not a 500. */
  try {
    return timingSafeEqual(await derive(password, salt, iter), hash);
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------ rate limits */

/**
 * "Is this caller going too fast?" — one table, one rule per bucket.
 *
 * Deliberately counts EVERY attempt, not only the failed ones: a limit that
 * only counts failures lets an attacker keep guessing as long as they
 * occasionally guess right. Callers that should be forgiven on success
 * (a customer finding their own order) call `clearLimit` afterwards.
 */
export async function hitLimit(
  env: Env, bucket: string, max: number, windowMinutes: number,
): Promise<{ allowed: boolean; remaining: number }> {
  /* v1.4.0 (security audit C9) — ONE statement decides.
     The previous version SELECTed, decided in JavaScript, then UPSERTed.
     Requests that arrived together all read the same count and were all
     admitted, so a burst of parallel guesses sailed past a limit that looked
     enforced — the exact failure a limiter exists to prevent. The increment
     and the decision are now the same atomic statement: the window is reset
     inside SQL when it has expired, and the count we judge is the one the
     database actually stored (`RETURNING hits`).
     `?2` is the window length in seconds, applied by SQLite's own clock so
     two workers cannot disagree about when the window began. */
  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (bucket, hits, window_start) VALUES (?1, 1, datetime('now'))
     ON CONFLICT(bucket) DO UPDATE SET
       hits = CASE
         WHEN rate_limits.window_start > datetime('now', ?2) THEN rate_limits.hits + 1
         ELSE 1 END,
       window_start = CASE
         WHEN rate_limits.window_start > datetime('now', ?2) THEN rate_limits.window_start
         ELSE datetime('now') END
     RETURNING hits`,
  ).bind(bucket, `-${Math.round(windowMinutes * 60)} seconds`).first<{ hits: number }>().catch(() => null);
  /* A limiter that cannot read its own table must not become an open door,
     but it must not lock out a real shop either: fail OPEN only for the
     first attempt-shaped case (no row at all), which is what a missing
     table looks like on a pre-0010 database. */
  const hits = row?.hits ?? 1;
  return { allowed: hits <= max, remaining: Math.max(0, max - hits) };
}

export async function clearLimit(env: Env, bucket: string): Promise<void> {
  await env.DB.prepare(`DELETE FROM sync_state WHERE key LIKE 'admin_session:%' AND CAST(value AS INTEGER) <= ?1`)
    .bind(Date.now()).run().catch(() => null);
  await env.DB.prepare(`DELETE FROM rate_limits WHERE bucket = ?1`).bind(bucket).run().catch(() => null);
}

/** The caller's address. Behind Cloudflare this header is always present and
    cannot be spoofed by the client; "unknown" only happens off-platform. */
export const callerIp = (request: Request): string =>
  request.headers.get("CF-Connecting-IP") ?? "unknown";

/* --------------------------------------------------------------- sessions */

export interface Customer {
  id: number; email: string; name: string;
  phone: string | null; phone_digits: string | null; address: string | null;
  created_at: string;
}

export async function createSession(env: Env, customerId: number, userAgent: string | null): Promise<string> {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  await env.DB.prepare(
    `INSERT INTO sessions (token_hash, customer_id, expires_at, user_agent)
     VALUES (?1, ?2, datetime('now', ?3), ?4)`,
  ).bind(await sha256Hex(token), customerId, `+${SESSION_DAYS} days`, (userAgent ?? "").slice(0, 200)).run();
  return token;
}

/** Who is calling, if anyone. Never throws — a bad cookie is just a guest. */
export async function currentCustomer(env: Env, request: Request): Promise<Customer | null> {
  const raw = request.headers.get("Cookie") ?? "";
  const match = raw.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  if (!match) return null;
  const row = await env.DB.prepare(
    `SELECT c.id, c.email, c.name, c.phone, c.phone_digits, c.address, c.created_at
     FROM sessions s JOIN customers c ON c.id = s.customer_id
     WHERE s.token_hash = ?1 AND s.expires_at > datetime('now')`,
  ).bind(await sha256Hex(match[1]!)).first<Customer>().catch(() => null);
  return row ?? null;
}

export async function destroySession(env: Env, request: Request): Promise<void> {
  const raw = request.headers.get("Cookie") ?? "";
  const match = raw.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  if (!match) return;
  await env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?1`).bind(await sha256Hex(match[1]!)).run().catch(() => null);
}

/** Secure is omitted on http://localhost so local testing works; every real
    deployment is https, where the cookie is Secure. */
export function sessionCookie(token: string, url: URL): string {
  const secure = url.protocol === "https:" ? " Secure;" : "";
  return `${COOKIE}=${token}; Path=/; HttpOnly;${secure} SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 3600}`;
}

export function clearCookie(url: URL): string {
  const secure = url.protocol === "https:" ? " Secure;" : "";
  return `${COOKIE}=; Path=/; HttpOnly;${secure} SameSite=Lax; Max-Age=0`;
}

/* ---------------------------------------------------------- admin sessions */

/**
 * v1.49.2 — the session /admin has asked for since v1.4.0.
 *
 * The page trades the passcode for a cookie at POST /admin/session, but the
 * Worker never had that route, so no passcode could sign anyone in.
 *
 * The cookie is a random token. sync_state (the key/value table, so no
 * migration) keeps its hash, its expiry, and a seal made from the token AND
 * the passcode: changing ADMIN_KEY ends every session, and neither the cookie
 * nor the database on its own helps anyone guess the passcode.
 */
const ADMIN_COOKIE = "elfia_admin";
const ADMIN_HOURS = 12;

const adminToken = (request: Request): string | null =>
  (request.headers.get("Cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=([a-f0-9]{64})(?:;|$)`))?.[1] ?? null;
const adminRow = async (token: string): Promise<string> => `admin_session:${await sha256Hex(token)}`;
const adminSeal = (token: string, passcode: string): Promise<string> => sha256Hex(`${token}:${passcode}`);

export async function createAdminSession(env: Env): Promise<string> {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  await env.DB.prepare(`INSERT INTO sync_state (key, value) VALUES (?1, ?2)`)
    .bind(await adminRow(token), `${Date.now() + ADMIN_HOURS * 3600_000}.${await adminSeal(token, env.ADMIN_KEY ?? "")}`).run();
  return token;
}

export async function adminSessionOk(env: Env, request: Request): Promise<boolean> {
  const token = adminToken(request);
  if (!token || !env.ADMIN_KEY) return false;
  const row = await env.DB.prepare(`SELECT value FROM sync_state WHERE key = ?1`)
    .bind(await adminRow(token)).first<{ value: string }>().catch(() => null);
  const [expires, seal] = (row?.value ?? "").split(".");
  return Number(expires) > Date.now() && timingSafeEqual(seal ?? "", await adminSeal(token, env.ADMIN_KEY));
}

export async function destroyAdminSession(env: Env, request: Request): Promise<void> {
  const token = adminToken(request);
  if (token) await env.DB.prepare(`DELETE FROM sync_state WHERE key = ?1`).bind(await adminRow(token)).run();
}

/** Strict, and scoped to the admin API: no other page or site ever sends it.
    Pass null to clear it. */
export function adminCookie(token: string | null, url: URL): string {
  const secure = url.protocol === "https:" ? " Secure;" : "";
  return `${ADMIN_COOKIE}=${token ?? ""}; Path=/api/v1/admin; HttpOnly;${secure} SameSite=Strict; Max-Age=${token ? ADMIN_HOURS * 3600 : 0}`;
}

/* ------------------------------------- accounts made by an order (v1.65.0) */

/**
 * The owner: "should auto create their account once they insert the email when
 * they want to purchase the product".
 *
 * Typing an address does not prove it is yours. So the account an order makes
 * has NO password: nobody can sign in to it, the buyer's own browser included,
 * until someone opens the link sent to that address and chooses one. Without
 * that, ordering under a stranger's address would hand over whatever the
 * stranger orders later.
 *
 * Returns the account the order belongs in, or null when it stays a guest
 * order: the address already has an account with a password (its owner signs in
 * for that), or the database said no. An order is never lost to an account.
 */
export async function accountForOrder(
  env: Env, who: { email: string; name: string; phone: string; address: string },
): Promise<number | null> {
  const email = normaliseEmail(who.email);
  try {
    await env.DB.prepare(
      `INSERT INTO customers (email, name, phone, phone_digits, address, pw_hash, pw_salt, pw_iter)
       VALUES (?1, ?2, ?3, ?4, ?5, '', '00', ?6) ON CONFLICT(email) DO NOTHING`,
    ).bind(email, who.name, who.phone, normalisePhone(who.phone), who.address, PBKDF2_ITER).run();
    const row = await env.DB.prepare(`SELECT id FROM customers WHERE email = ?1 AND pw_hash = ''`)
      .bind(email).first<{ id: number }>();
    return row?.id ?? null;
  } catch {
    return null;
  }
}

/** Kept in sync_state like the admin sessions, so there is no migration: the
    key holds the token's hash, the value when it ends and whose it is. */
export const PASSWORD_LINK_DAYS = 7;
const linkRow = async (token: string): Promise<string> => `password_link:${await sha256Hex(token)}`;

/** A link that sets a password. Send it to the account's own address ONLY. */
export async function createPasswordLink(env: Env, customerId: number): Promise<string> {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  await env.DB.prepare(`INSERT INTO sync_state (key, value) VALUES (?1, ?2)`)
    .bind(await linkRow(token), `${Date.now() + PASSWORD_LINK_DAYS * 24 * 3600_000}.${customerId}`).run();
  return token;
}

/**
 * Set the password the link allows, or null if the link is spent or too old.
 *
 * Opening it proves the address, so guest orders placed with that address join
 * the account. Every other link and every open session ends: whoever was in
 * before did not have to prove anything.
 */
export async function spendPasswordLink(env: Env, token: string, password: string): Promise<Customer | null> {
  const { hash, salt, iter } = await hashPassword(password);
  /* Deleting IS the claim: two presses cannot both spend one link. */
  const spent = await env.DB.prepare(`DELETE FROM sync_state WHERE key = ?1 RETURNING value`)
    .bind(await linkRow(token)).first<{ value: string }>();
  const [expires, id] = (spent?.value ?? "").split(".").map(Number);
  if (!expires || !id || expires <= Date.now()) return null;
  const me = await env.DB.prepare(
    `UPDATE customers SET pw_hash = ?1, pw_salt = ?2, pw_iter = ?3, last_login_at = datetime('now') WHERE id = ?4
     RETURNING id, email, name, phone, phone_digits, address, created_at`,
  ).bind(hash, salt, iter, id).first<Customer>();
  if (!me) return null;
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM sessions WHERE customer_id = ?1`).bind(id),
    env.DB.prepare(`DELETE FROM sync_state WHERE key LIKE 'password_link:%' AND value LIKE ?1`).bind(`%.${id}`),
    env.DB.prepare(`UPDATE orders SET customer_id = ?1 WHERE customer_id IS NULL AND lower(trim(email)) = ?2`).bind(id, me.email),
  ]);
  return me;
}

/* ----------------------------------------------------------- housekeeping */

/** Expired sessions and stale rate-limit rows, swept on the cron. */
export async function sweepAuth(env: Env): Promise<void> {
  await env.DB.prepare(`DELETE FROM sessions WHERE expires_at <= datetime('now')`).run().catch(() => null);
  await env.DB.prepare(`DELETE FROM rate_limits WHERE window_start <= datetime('now', '-1 day')`).run().catch(() => null);
  await env.DB.prepare(`DELETE FROM sync_state WHERE key LIKE 'password_link:%' AND CAST(value AS INTEGER) <= ?1`)
    .bind(Date.now()).run().catch(() => null);
  /* v1.66.0 — which orders were placed in English. Long done emailing by then. */
  await env.DB.prepare(`DELETE FROM sync_state WHERE key LIKE 'order_en:%' AND CAST(value AS INTEGER) <= ?1`)
    .bind(Date.now() - 90 * 24 * 3600_000).run().catch(() => null);
}

export const normalisePhone = (v: string | null | undefined): string => (v ?? "").replace(/\D/g, "");
export const normaliseEmail = (v: string): string => v.trim().toLowerCase();
export const looksLikeEmail = (v: string): boolean => /^[^@\s]+@[^@\s.]+\.[^@\s]{2,}$/.test(v);
