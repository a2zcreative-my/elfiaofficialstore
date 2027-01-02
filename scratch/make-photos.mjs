/**
 * Light copies of the product photos (v1.51.0).
 *
 * The portal's photos are 1080x1350 PNGs of about 900 KB each, so a phone
 * opening the shop downloaded around 20 MB. This makes WebP copies (15-60 KB)
 * that the pages ask for first, and lists them in lib/photos.json.
 *
 * v1.67.0 — it also gives each new product its address, in lib/known.json
 * (/p/shawl-ash-blue). Run it after adding a product in the portal; until then
 * the product opens at /p?id=N.
 *
 * For the photos, since v1.52.0, this is optional: a photo that is not in the list is resized
 * by Cloudflare instead (see Photo in app/ui.tsx). To refresh the copies:
 *     node scratch/make-photos.mjs
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { LOOK_WIDTH, lookOf } from "../lib/look.ts";

const SHOP = "https://elfiaofficialstore.my";
const root = fileURLToPath(new URL("..", import.meta.url));
const dir = path.join(root, "public/photos");
const WIDTHS = [400, 800];

const { products } = await (await fetch(`${SHOP}/api/v1/products`)).json();
const keys = [...new Set(products.map((p) => p.image_key).filter((k) => /^products\/[\w.-]+$/.test(k ?? "")))].sort();
if (!keys.length) throw new Error("the shop returned no photos; nothing was changed");

const looks = {};
const made = await Promise.all(keys.map(async (key) => {
  const r = await fetch(`${SHOP}/api/v1/media/${key}`);
  if (!r.ok) throw new Error(`${key}: ${r.status}`);
  const photo = Buffer.from(await r.arrayBuffer());
  const { data, info } = await sharp(photo).resize(LOOK_WIDTH).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const look = lookOf(data, info.width, info.height);
  if (look) looks[key] = look;
  const name = path.basename(key).replace(/\.\w+$/, "");
  return Promise.all(WIDTHS.map(async (w) => [`${name}-${w}.webp`, await sharp(photo).resize(w).webp({ quality: 80, alphaQuality: 90 }).toBuffer()]));
}));
mkdirSync(dir, { recursive: true });
const files = made.flat();
for (const [name, bytes] of files) writeFileSync(path.join(dir, name), bytes);
for (const f of readdirSync(dir)) if (/^\d+-\d+-\d+\.webp$/.test(f) && !files.some(([n]) => n === f)) rmSync(path.join(dir, f));
writeFileSync(path.join(root, "lib/photos.json"), `${JSON.stringify(keys, null, 1)}\n`);
writeFileSync(path.join(root, "lib/looks.json"), `{\n${keys.filter((k) => looks[k]).map((k) => ` ${JSON.stringify(k)}: ${JSON.stringify(looks[k])}`).join(",\n")}\n}\n`);

/* An address already given is kept, whatever the product is called now, and a
   product that has left the shop loses its page. */
const knownFile = path.join(root, "lib/known.json");
const had = existsSync(knownFile) ? JSON.parse(readFileSync(knownFile, "utf8")) : [];
const taken = new Set(had.map((p) => p.slug));
const known = products.filter((p) => !/^add[ -]?ons?$/i.test((p.category ?? "").trim())).sort((a, b) => a.id - b.id).map((p) => {
  const category = (p.category ?? "").trim() || "Bawal";
  let slug = had.find((k) => k.id === p.id)?.slug;
  if (!slug) {
    const base = `${category} ${p.name.split(" — ").pop()}`.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    slug = taken.has(base) ? `${base}-${p.id}` : base;
    taken.add(slug);
  }
  return { id: p.id, slug, name: p.name, category, sku: p.sku ?? null, image_key: p.image_key ?? null };
});
writeFileSync(knownFile, `[\n${known.map((k) => ` ${JSON.stringify(k)}`).join(",\n")}\n]\n`);
console.log(`${known.length} product pages`);
console.log(`${keys.length} photos, ${Math.round(files.reduce((n, [, b]) => n + b.length, 0) / 1024)} KB in all`);
