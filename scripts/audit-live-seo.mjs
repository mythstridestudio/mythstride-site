import { mkdir, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";

const origin = "https://playmythstride.com";
const locales = ["pt-BR", "en", "es"];
const slugs = ["", "faq/", "running-rpg/", "gamified-fitness/", "virtual-running-medals/", "events/"];
const pages = locales.flatMap(locale => slugs.map(slug => "/" + locale + "/" + slug));
const rows = [];
const errors = [];

async function probe(path) {
  const url = origin + path;
  const start = performance.now();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: "follow", headers: { "User-Agent": "MythStrideSiteAudit/1.0" } });
    const text = await response.text();
    const row = { path, status: response.status, finalUrl: response.url, contentType: response.headers.get("content-type") ?? "", responseMs: Math.round(performance.now() - start), bytes: Buffer.byteLength(text), checks: [] };
    rows.push(row);
    function check(condition, name) {
      row.checks.push({ name, passed: Boolean(condition) });
      if (!condition) errors.push(path + ": " + name);
    }
    check(response.status === 200, "HTTP 200");
    check(response.url === url, "canonical URL served without redirect");
    return { text, check, row };
  } catch (error) {
    rows.push({ path, status: null, responseMs: Math.round(performance.now() - start), error: String(error) });
    errors.push(path + ": request failed");
    return null;
  }
}

const robots = await probe("/robots.txt");
if (robots) {
  robots.check(/sitemap:\s*https:\/\/playmythstride\.com\/sitemap\.xml/i.test(robots.text), "sitemap declared");
  robots.check(!/^\s*disallow:\s*\/\s*$/im.test(robots.text), "no blanket crawl block");
  for (const route of ["/login/", "/dashboard/", "/admin/", "/player/"]) {
    robots.check(robots.text.includes("Disallow: " + route), "internal restriction " + route);
  }
}
const sitemap = await probe("/sitemap.xml");
if (sitemap) {
  sitemap.check(/<urlset[\s>]/.test(sitemap.text), "XML sitemap");
  for (const path of pages) sitemap.check(sitemap.text.includes("<loc>" + origin + path + "</loc>"), "listed " + path);
  sitemap.row.sitemapUrlCount = [...sitemap.text.matchAll(/<loc>/g)].length;
  sitemap.check(!/<loc>https:\/\/playmythstride\.com\/(?:login|dashboard|admin|player)\//.test(sitemap.text), "no internal routes");
}
for (const path of ["/llms.txt", "/llms-full.txt"]) {
  const result = await probe(path);
  if (result) {
    result.check(/^text\/plain\b/i.test(result.row.contentType), "plain text");
    result.check(result.text.startsWith("# MythStride"), "product heading");
    result.check(!/closed beta|beta fechado|beta cerrada/i.test(result.text), "current launch status");
  }
}
for (const path of pages) {
  const result = await probe(path);
  if (!result) continue;
  const { text, check, row } = result;
  check(/^text\/html\b/i.test(row.contentType), "HTML content");
  check(text.includes('rel="canonical" href="' + origin + path + '"'), "self canonical");
  check(!/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(text), "not noindex");
  for (const locale of locales) check(text.includes('hrefLang="' + locale + '"'), "hreflang " + locale);
  if (path.endsWith("/faq/")) check(text.includes('"@type":"FAQPage"'), "FAQ markup");
  if (locales.some(locale => path === "/" + locale + "/")) {
    check(text.includes('"@type":"SoftwareApplication"'), "app schema");
    check(!/closed beta|beta fechado|beta cerrada/i.test(text), "current public launch status");
  }
}

const report = {
  measuredAt: new Date().toISOString(),
  origin,
  probes: rows.length,
  http200: rows.filter(row => row.status === 200).length,
  checksPassed: rows.flatMap(row => row.checks ?? []).filter(check => check.passed).length,
  checksTotal: rows.flatMap(row => row.checks ?? []).length,
  errors,
  rows,
  notes: "Synthetic single-region HTTP measurements, not Core Web Vitals, search rankings, indexed URL counts or user traffic."
};
await mkdir("reports", { recursive: true });
await writeFile("reports/seo-live-audit.json", JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
