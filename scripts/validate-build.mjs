import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "out");
const locales = ["pt-BR", "en", "es"];
const publicSlugs = [
  "features",
  "how-it-works",
  "aethron",
  "wear-os",
  "events",
  "community",
  "organizadores",
  "faq",
  "support",
  "privacy",
  "terms",
  "delete-account",
  "community-guidelines",
  "ai-transparency",
  "third-party-services",
  "running-rpg",
  "gamified-fitness",
  "virtual-running-medals",
];
const failures = [];
// Payment states ("pending payments", "pagamentos pendentes") are billing disclosures, not status.
const publicEngineeringLanguage = /\b(?:draft|pending(?!\s+payments)|under validation|in development|planned|roadmap|placeholder|future)\b|rascunho|(?<!pagamentos )pendente|em validação|em desenvolvimento|planejado|disponível futuramente|espaço reservado|arte futura|captura final|decisão do responsável|en validación|en desarrollo|planificado/iu;
const unsupportedPlatformMarketing = /\b(?:Galaxy S23|raids|sagas)\b/iu;

async function exists(relativePath) {
  try {
    await access(path.join(out, relativePath));
    return true;
  } catch {
    return false;
  }
}

const requiredArtifacts = [
  "index.html",
  "organizadores/index.html",
  "404.html",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
  "llms-full.txt",
  "manifest.webmanifest",
  "login/index.html",
  "dashboard/index.html",
  "admin/events/index.html",
  "player/index.html",
  "player/profile-preview-disabled/index.html",
];

for (const locale of locales) {
  requiredArtifacts.push(`${locale}/index.html`);
  for (const slug of publicSlugs) {
    requiredArtifacts.push(`${locale}/${slug}/index.html`);
  }
  requiredArtifacts.push(`${locale}/delete-account/confirm/index.html`);
}

for (const artifact of requiredArtifacts) {
  if (!(await exists(artifact))) failures.push(`missing build artifact: ${artifact}`);
}

const campaignLanding = await readFile(
  path.join(out, "organizadores", "index.html"),
  "utf8",
);
if (!campaignLanding.includes('href="mailto:contato@playmythstride.com?')) {
  failures.push("organizers campaign URL lacks the contact CTA");
}
if (!campaignLanding.includes("Sua prova termina.")) {
  failures.push("organizers campaign URL lacks the PT-BR sales headline");
}

for (const locale of locales) {
  const home = await readFile(path.join(out, locale, "index.html"), "utf8");
  if (!home.includes(`<html lang="${locale}"`)) {
    failures.push(`${locale} home has incorrect html lang`);
  }
  if (!home.includes(`rel="canonical" href="https://playmythstride.com/${locale}/"`)) {
    failures.push(`${locale} home has incorrect canonical`);
  }
  if (
    !home.includes('hrefLang="pt-BR"') ||
    !home.includes('hrefLang="en"') ||
    !home.includes('hrefLang="es"')
  ) {
    failures.push(`${locale} home is missing hreflang alternates`);
  }
  if (!home.includes('id="join"')) {
    failures.push(`${locale} home is missing the download target`);
  }
  if (publicEngineeringLanguage.test(home)) {
    failures.push(`${locale} home exposes engineering-status language`);
  }
  if (unsupportedPlatformMarketing.test(home)) {
    failures.push(`${locale} home promotes an out-of-scope platform or mode`);
  }

  for (const slug of publicSlugs) {
    const html = await readFile(
      path.join(out, locale, slug, "index.html"),
      "utf8",
    );
    if (publicEngineeringLanguage.test(html)) {
      failures.push(`${locale}/${slug} exposes engineering-status language`);
    }
    if (unsupportedPlatformMarketing.test(html)) {
      failures.push(`${locale}/${slug} promotes an out-of-scope platform or mode`);
    }
    if (slug === "delete-account") {
      // The public, non-enumerating deletion-request form is the intended
      // implementation of this page: it must exist, and its response text
      // must stay generic (never confirm or deny that an email has an
      // account) regardless of locale wording.
      if (!/<form[\s>]/i.test(html)) {
        failures.push(`${locale}/${slug} is missing the account-deletion request form`);
      }
      if (/#token=/i.test(html)) {
        failures.push(`${locale}/${slug} leaks a deletion token into static HTML`);
      }
    } else if (/<form[\s>]/i.test(html)) {
      failures.push(`${locale}/${slug} unexpectedly contains a form`);
    }
  }

  const confirmHtml = await readFile(
    path.join(out, locale, "delete-account", "confirm", "index.html"),
    "utf8",
  );
  if (!confirmHtml.includes('name="robots" content="noindex, nofollow')) {
    failures.push(`${locale}/delete-account/confirm is missing noindex,nofollow`);
  }
  if (/<form[\s>]/i.test(confirmHtml)) {
    failures.push(`${locale}/delete-account/confirm unexpectedly contains a form`);
  }
  if (/#token=/i.test(confirmHtml)) {
    failures.push(`${locale}/delete-account/confirm leaks a deletion token into static HTML`);
  }
}

async function collectHtml(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collectHtml(target)));
    else if (entry.name.endsWith(".html")) files.push(target);
  }
  return files;
}

for (const file of await collectHtml(out)) {
  const html = await readFile(file, "utf8");
  const relative = path.relative(out, file);
  const forbidden = [
    [/\bAugusto\b/i, "personal profile fixture"],
    [/screen-(?:run|shop|inventory|dashboard)\.(?:jpg|png|webp)/i, "debug or unapproved screenshot"],
    [/(?:R\$\s*\d|\$\s*\d+\.\d{2})/i, "fake price"],
    [/NEXT_PUBLIC_STATIC_PLAYER_USERNAMES/i, "public profile export variable"],
  ];
  for (const [pattern, label] of forbidden) {
    if (pattern.test(html)) failures.push(`${relative}: ${label}`);
  }
}

// The LLM discovery files must ship at the public root with valid local targets.
for (const name of ["llms.txt", "llms-full.txt"]) {
  if (!(await exists(name))) continue;
  const content = await readFile(path.join(out, name), "utf8");
  if (!content.startsWith("# MythStride")) failures.push(name + ": missing product heading");
  if (/closed beta|beta fechado|beta cerrada/i.test(content)) failures.push(name + ": stale availability");
  for (const locale of locales) {
    if (name === "llms.txt" && !content.includes("https://playmythstride.com/" + locale + "/")) {
      failures.push(name + ": missing locale " + locale);
    }
  }
  for (const match of content.matchAll(/\]\((https:\/\/playmythstride\.com\/[^)]+)\)/g)) {
    const pathname = new URL(match[1]).pathname;
    const target = pathname.slice(1) + (pathname.endsWith("/") ? "index.html" : "");
    if (!(await exists(target))) failures.push(name + ": broken local URL " + pathname);
  }
}
const sitemap = await readFile(path.join(out, "sitemap.xml"), "utf8");
for (const slug of publicSlugs) {
  if (!sitemap.includes(`/${slug}/`)) {
    failures.push(`sitemap is missing public route: ${slug}`);
  }
}
for (const forbidden of ["/login/", "/dashboard/", "/admin/", "/player/"]) {
  if (sitemap.includes(forbidden)) {
    failures.push(`sitemap includes internal route: ${forbidden}`);
  }
}

JSON.parse(await readFile(path.join(out, "manifest.webmanifest"), "utf8"));

if (failures.length) {
  console.error("Build validation failed:\n" + failures.join("\n"));
  process.exit(1);
}

console.log(`Build validation passed for ${requiredArtifacts.length} artifacts.`);
