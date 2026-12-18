import { createHash } from "node:crypto";
import { readFile, writeFile, rename } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const origin = "https://playmythstride.com";
const key = "2111f66b03c543b0850620a7b90e77d2";
const statePath = ".indexnow-state.json";
const endpoint = "https://api.indexnow.org/indexnow";

function publicUrl(value) {
  const url = new URL(value);
  if (url.origin !== origin || url.username || url.password || url.search || url.hash ||
      !/^\/(?:pt-BR|en|es)\/(?:[a-z0-9-]+\/)*$/.test(url.pathname) ||
      /\/(?:admin|dashboard|login|player|confirm|purchases|closed-beta)\//i.test(url.pathname)) {
    throw new Error("Unexpected public sitemap URL: " + value);
  }
  return url.href;
}

export function parseSitemap(xml) {
  if (!/<urlset[\s>]/i.test(xml) || !/<\/urlset>/i.test(xml)) {
    throw new Error("Expected a complete sitemap urlset");
  }
  const entries = [...xml.matchAll(/<url(?:\s[^>]*)?>[\s\S]*?<\/url>/gi)];
  const urls = entries.map(([entry]) => {
    const loc = entry.match(/<loc>\s*([^<]+?)\s*<\/loc>/i);
    if (!loc) throw new Error("Sitemap entry without loc");
    return publicUrl(loc[1]);
  });
  if (!urls.length) throw new Error("Empty sitemap; refusing to mark pages removed");
  for (const locale of ["pt-BR", "en", "es"]) {
    if (!urls.includes(origin + "/" + locale + "/")) throw new Error("Missing locale homepage: " + locale);
  }
  return [...new Set(urls)].sort();
}

// Exclude Next runtime scripts, generated asset preloads and styles, but keep
// rendered HTML, metadata, JSON-LD, links and image references.
export function fingerprint(html) {
  const content = html
    .replace(/<script\b([^>]*)>[\s\S]*?<\/script\s*>/gi, (tag, attrs) =>
      /\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs) ? tag : "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "")
    .replace(/<link\b[^>]*>/gi, tag =>
      /\brel=["'](?:stylesheet|preload|modulepreload|prefetch)["']/i.test(tag) &&
      /\/_next\//i.test(tag) ? "" : tag);
  return createHash("sha256").update(content).digest("hex");
}

export function changedUrls(previous, current) {
  return [...new Set([...Object.keys(previous), ...Object.keys(current)])]
    .filter(url => previous[url] !== current[url]).sort();
}

async function fetchText(url, expectedType) {
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(25000),
    headers: { "User-Agent": "MythStrideIndexNow/1.0", "Cache-Control": "no-cache" }
  });
  if (!response.ok) throw new Error(url + ": HTTP " + response.status);
  if (expectedType && !expectedType.test(response.headers.get("content-type") ?? "")) {
    throw new Error(url + ": unexpected content type");
  }
  return response.text();
}

async function snapshot() {
  const urls = parseSitemap(await fetchText(origin + "/sitemap.xml", /xml/i));
  const pages = {};
  for (let offset = 0; offset < urls.length; offset += 6) {
    await Promise.all(urls.slice(offset, offset + 6).map(async url => {
      const html = await fetchText(url, /^text\/html\b/i);
      if (!html.includes('rel="canonical" href="' + url + '"')) {
        throw new Error(url + ": canonical mismatch");
      }
      if (/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) {
        throw new Error(url + ": noindex URL in sitemap");
      }
      pages[url] = fingerprint(html);
    }));
  }
  return pages;
}

async function loadState() {
  try {
    const state = JSON.parse(await readFile(statePath, "utf8"));
    if (state.version !== 1 || !state.pages || !Object.keys(state.pages).length) {
      throw new Error("Invalid IndexNow state");
    }
    for (const [url, hash] of Object.entries(state.pages)) {
      publicUrl(url);
      if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error("Invalid page hash");
    }
    return state.pages;
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function submit(urls) {
  for (let offset = 0; offset < urls.length; offset += 1000) {
    const urlList = urls.slice(offset, offset + 1000);
    const response = await fetch(endpoint, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(30000),
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(origin).host, key, keyLocation: origin + "/" + key + ".txt", urlList })
    });
    if (![200, 202].includes(response.status)) {
      throw new Error("IndexNow HTTP " + response.status + ": " + (await response.text()).slice(0, 300));
    }
    console.log("IndexNow accepted " + urlList.length + " URLs (HTTP " + response.status + ")");
  }
}

async function main() {
  const publishedKey = await fetchText(origin + "/" + key + ".txt", /^text\/plain\b/i);
  if (publishedKey.trim() !== key) throw new Error("Published IndexNow key does not match");
  const previous = await loadState();
  const current = await snapshot();
  const urls = previous ? changedUrls(previous, current) : [];
  if (!previous) console.log("No previous snapshot: recording baseline, no bulk submission.");
  else if (urls.length) {
    console.log("Changed public URLs:\n" + urls.join("\n"));
    await submit(urls);
  } else console.log("No public content changes; nothing submitted.");
  // Never advance the saved baseline after a failed fetch or rejected submission.
  await writeFile(statePath + ".tmp", JSON.stringify({ version: 1, pages: current }) + "\n");
  await rename(statePath + ".tmp", statePath);
  console.log("Snapshot saved: " + Object.keys(current).length + " public pages.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
