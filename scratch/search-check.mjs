/* v1.67.0 — what the shop's search and collection links answer, on the live
   list (or the list in the file given). Needs nothing running:
     node scratch/search-check.mjs [products.json] */
import { readFileSync } from "node:fs";
import { build } from "../worker/node_modules/esbuild/lib/main.js";

const out = await build({ stdin: { contents: `export * from "./lib/search"; export * from "./lib/config"; export * from "./lib/known";`, resolveDir: new URL("..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1"), loader: "ts" },
  bundle: true, format: "esm", write: false, alias: { "@": new URL("..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1").replace(/\/$/, "") } });
const m = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);
const list = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], "utf8")) : await (await fetch("https://elfiaofficialstore.my/api/v1/products")).json();
const all = m.shadesOf(list.products), n = (k) => all.filter((p) => m.collectionKey(m.collectionOf(p)) === k).length;
const bawal = n("bawal"), shawl = n("shawl");
let bad = 0;
const ok = (what, got, want) => { const good = typeof want === "function" ? want(got) : got === want; if (!good) bad++; console.log(`${good ? "ok  " : "FAIL"} ${what} -> ${got}`); };
const find = (q) => all.filter((p) => m.matchesSearch(p, q));

ok("shawl", find("shawl").length, shawl); ok("bawal", find("bawal").length, bawal);
ok("SHAWL ", find(" SHAWL ").length, shawl); ok("tudung bawal", find("tudung bawal").length, bawal);
ok("selendang", find("selendang").length, shawl); ok("tudung", find("tudung").length, all.length);
ok("shawl biru: all shawls", find("shawl biru").every((p) => p.category === "shawl") && find("shawl biru").length > 0, true);
ok("bawal merah jambu", find("bawal merah jambu").map((p) => p.name).join(), "LUMI BLUSH");
ok("biru has ASH BLUE and LUMI MIDNIGHT", ["ASH BLUE", "LUMI MIDNIGHT"].every((x) => find("biru").some((p) => p.name === x)), true);
ok("chiffon", find("chiffon").length, shawl); ok("LUMI003", find("LUMI003").length, 1);
ok("emas is not kemas", find("emas").length, (x) => x < 4); ok("zzzz", find("zzzz").length, 0);
for (const [q, want] of [["c=shawl", shawl], ["c=Shawl", shawl], ["category=shawl", shawl], ["kategori=Bawal", bawal], ["collection=shawls", shawl], ["koleksi=tudung-bawal", bawal], ["cat=BAWAL", bawal], ["c=nothing", all.length], ["", all.length]])
  ok(`/shop?${q}`, m.inGroup(all, m.askedCollection(new URLSearchParams(q))).length, want);
ok("?c=nothing is known to be unknown", m.collectionAt(all, "nothing"), null);
ok("addresses are all different", new Set(m.known.map((k) => k.slug)).size, m.known.length);
ok("every shade has an address", all.filter((p) => m.productPath(p.id).includes("?")).map((p) => p.name).join() || "all", "all");
if (bad) { console.log(`${bad} failed`); process.exit(1); }
