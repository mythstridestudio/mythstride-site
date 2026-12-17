import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const file = (p) => readFile(path.join(root, p), "utf8");

test("admin users page shows the selected player's runs and sync state", async () => {
  const page = await file("src/app/(internal)/admin/users/users-page.tsx");
  const panel = await file("src/app/(internal)/admin/users/player-activity-panel.tsx");
  const api = await file("src/lib/api/admin-players.ts");
  assert.match(page, /<PlayerActivityPanel key=\{selected\.playerId\} token=\{token\} playerId=\{selected\.playerId\} \/>/);
  assert.match(panel, /getAdminPlayerActivity\(token, playerId, days\)/);
  assert.match(panel, /Importações recebidas/);
  assert.match(panel, /Corridas no histórico/);
  assert.doesNotMatch(panel, /dangerouslySetInnerHTML/);
  assert.match(api, /\/api\/admin\/players\/\$\{encodeURIComponent\(playerId\)\}\/runs\?days=\$\{days\}/);
  assert.match(api, /cache: "no-store"/);
  // Never surface integration secrets in the admin client contract.
  assert.doesNotMatch(api, /accessToken:\s*string|refreshToken|rawPayload/i);
});

test("admin user profile enrolls in open events and credits currency safely", async () => {
  const page = await file("src/app/(internal)/admin/users/users-page.tsx");
  const panel = await file("src/app/(internal)/admin/users/player-profile-panel.tsx");
  const api = await file("src/lib/api/admin-players.ts");
  assert.match(page, /<PlayerProfilePanel key=\{`profile-\$\{selected\.playerId\}`\} token=\{token\} playerId=\{selected\.playerId\} \/>/);
  assert.match(panel, /enrollAdminEventPlayers\(token, event\.id, \[playerId\], enrollReason, freeConfirmed\)/);
  assert.match(panel, /creditAdminPlayer\(token, playerId, currency, parsedAmount, creditReason, creditKey\)/);
  assert.match(panel, /window\.confirm\(/);
  assert.match(panel, /parsedAmount >= 1 && parsedAmount <= max/);
  assert.doesNotMatch(panel, /debit|dangerouslySetInnerHTML/i);
  assert.match(api, /\/api\/admin\/players\/\$\{encodeURIComponent\(playerId\)\}\/credits/);
  assert.match(api, /idempotencyKey/);
});

test("health monitor is wired into protected users workspace and avoids raw payloads", async () => {
  const page = await file("src/app/(internal)/admin/users/users-page.tsx");
  const panel = await file("src/app/(internal)/admin/users/health-integration-monitor.tsx");
  const player = await file("src/app/(internal)/admin/users/player-activity-panel.tsx");
  const api = await file("src/lib/api/admin-players.ts");
  assert.ok(page.includes("<HealthIntegrationMonitor token={token} />"));
  assert.ok(page.includes("<AdminProtectedWorkspace"));
  assert.ok(panel.includes("getAdminHealthMonitor(token, days)"));
  assert.ok(panel.includes("unknownLast24Hours"));
  assert.ok(panel.includes("source.needsSourceReview"));
  assert.ok(panel.includes("window.clearTimeout(timer)"));
  assert.doesNotMatch(panel, /setInterval|60_000/);
  assert.ok(panel.includes("setRevision((n) => n + 1)"));
  assert.ok(panel.includes("const REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000;"));
  assert.ok(panel.includes("window.setTimeout(() => void load(), REFRESH_INTERVAL_MS)"));
  assert.equal((panel.match(/window\.setTimeout\(/g) ?? []).length, 2);
  assert.ok(player.includes("item.originalSourceApp"));
  assert.ok(api.includes("/api/admin/health-integrations/monitor"));
  assert.doesNotMatch(panel, /dangerouslySetInnerHTML|rawPayload|refreshToken/i);
});


test("health monitor distinguishes historical import time and recovery candidates", async () => {
  const panel = await file("src/app/(internal)/admin/users/health-integration-monitor.tsx");
  const api = await file("src/lib/api/admin-players.ts");
  assert.ok(panel.includes("Última importação"));
  assert.ok(panel.includes("Última atualização"));
  assert.ok(panel.includes("source.recoveryCandidates"));
  assert.ok(panel.includes("Revisar sobreposição"));
  assert.ok(api.includes("recoveryCandidates?: number"));
});
