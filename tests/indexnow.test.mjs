import test from "node:test";
import assert from "node:assert/strict";
import { parseSitemap, fingerprint, changedUrls } from "../scripts/indexnow.mjs";

const host = "https://playmythstride.com";
const homes = ["pt-BR", "en", "es"].map(locale => host + "/" + locale + "/");
const sitemap = urls => "<urlset>" + urls.map(url => "<url><loc>" + url + "</loc></url>").join("") + "</urlset>";

test("accepts localized public URLs, including future event and medal routes", () => {
  const event = host + "/en/events/earth/";
  const medal = host + "/pt-BR/medalhas/terra/";
  assert.deepEqual(parseSitemap(sitemap([...homes, event, medal, event])), [...homes, event, medal].sort());
});

test("rejects foreign, internal, query-bearing and incomplete sitemap entries", () => {
  for (const url of ["https://example.com/en/", host + "/en/admin/events/", host + "/en/player/abc/", host + "/en/?token=x", host + "/en/delete-account/confirm/"]) {
    assert.throws(() => parseSitemap(sitemap([...homes, url])));
  }
  assert.throws(() => parseSitemap(sitemap([])));
  assert.throws(() => parseSitemap(sitemap(homes.slice(1))));
  assert.throws(() => parseSitemap("<urlset><url><loc>" + homes[0]));
});

test("ignores generated runtime noise but detects changed rendered content and structured data", () => {
  const page = "<title>Race</title><h1>Earth</h1><script type=\"application/ld+json\">{\"name\":\"Earth\"}</script>";
  assert.equal(fingerprint(page + '<script src="/_next/a.js"></script>'), fingerprint(page + '<script src="/_next/b.js"></script>'));
  assert.equal(fingerprint(page + '<link rel="preload" href="/_next/a.js">'), fingerprint(page + '<link rel="preload" href="/_next/b.js">'));
  assert.notEqual(fingerprint(page), fingerprint(page.replace("<h1>Earth", "<h1>Fire")));
  assert.notEqual(fingerprint(page), fingerprint(page.replace('"Earth"', '"Fire"')));
});

test("reports new, updated and removed URLs only", () => {
  assert.deepEqual(changedUrls({ a: "1", b: "2", c: "3" }, { a: "1", b: "4", d: "5" }), ["b", "c", "d"]);
  assert.deepEqual(changedUrls({ a: "1" }, { a: "1" }), []);
});
