import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const source = (file) => readFile(path.join(process.cwd(), file), "utf8");

test("announcements admin uses only the real API endpoints", async () => {
  const api = await source("src/lib/api/admin-announcements.ts");
  assert.match(api, /"\/api\/comunicados\/admin"/);
  assert.match(api, /\/api\/comunicados\/admin\/\$\{encodeURIComponent\(id\)\}\/publicar/);
  assert.match(api, /\/api\/comunicados\/admin\/\$\{encodeURIComponent\(id\)\}\/desativar/);
  assert.match(api, /ANNOUNCEMENT_TITLE_MAX = 120/);
  assert.match(api, /ANNOUNCEMENT_MESSAGE_MAX = 4000/);
});

test("announcements page is admin-only, confirms publishing and previews without marking read", async () => {
  const page = await source("src/app/(internal)/admin/announcements/announcements-page.tsx");
  assert.match(page, /<AdminWorkspace active="announcements">/);
  assert.match(page, /isAdminAccessToken\(token\)/);
  assert.match(page, /router\.replace\("\/dashboard"\)/);
  assert.match(page, /window\.confirm\(\s*`PUBLICAR COMUNICADO/);
  assert.match(page, /window\.confirm\(`DESATIVAR COMUNICADO/);
  assert.match(page, /<AnnouncementPreview/);
  assert.doesNotMatch(page, /\/lido/);
});

test("an announcement may carry an optional picture, uploaded to the API", async () => {
  const api = await source("src/lib/api/admin-announcements.ts");
  assert.match(api, /"\/api\/comunicados\/admin\/imagem"/);
  assert.match(api, /imagemUrl\?: string \| null/);
  assert.match(api, /startsWith\("\/uploads\/announcements\/"\)/);
  const page = await source("src/app/(internal)/admin/announcements/announcements-page.tsx");
  assert.match(page, /label="Imagem \(opcional\)"/);
  assert.match(page, /upload=\{uploadAdminAnnouncementImage\}/);
  // The picture never blocks saving: only the title and message are required.
  assert.match(page, /const canSave = titulo\.trim\(\)\.length > 0 && mensagem\.trim\(\)\.length > 0 && busy === null && !uploading;/);
});
