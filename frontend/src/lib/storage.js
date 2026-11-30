import {
  emptyScriptStore,
  parseScriptStore,
  serializeScriptStore,
} from "../../../public/scripts-core.js";
import {
  normalizeOutreachEntry,
} from "../../../public/outreach-core.js";
import {
  parseOutreachSyncQueue,
  serializeOutreachSyncQueue,
} from "../../../public/outreach-sync-core.js";
import {
  dashboardCacheKey,
  parseDashboardCache,
  serializeDashboardCache,
} from "../../../public/boot-cache-core.js";

export const STORAGE = {
  token: "leadAtlas.apifyToken.v1",
  brief: "leadAtlas.brief.v1",
  outreach: "leadAtlas.outreach.v1",
  outreachQueue: "leadAtlas.outreachQueue.v1",
  scripts: "leadAtlas.scripts.v1",
  activeRun: "leadAtlas.activeRun.v1",
  authNotice: "leadAtlas.authNotice",
  authNext: "leadAtlas.authNext",
  siteNotice: "leadAtlas.siteNotice",
};

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage can be unavailable in private mode */
  }
}

function remove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* noop */
  }
}

/* ---------------- token ---------------- */

export function readStoredToken() {
  return String(read(STORAGE.token) || "").trim();
}

export function writeStoredToken(token) {
  const value = String(token || "").trim();
  if (value) write(STORAGE.token, value);
  else remove(STORAGE.token);
}

export function clearStoredToken() {
  remove(STORAGE.token);
}

/* ---------------- brief ---------------- */

export function readBrief() {
  try {
    const raw = read(STORAGE.brief);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeBrief(brief) {
  try {
    write(STORAGE.brief, JSON.stringify(brief));
  } catch {
    /* non-critical */
  }
}

/* ---------------- outreach ledger ---------------- */

export function emptyOutreachLedger() {
  return { version: 1, entries: {} };
}

export function outreachLedgerStorageKey(userId) {
  return userId ? `${STORAGE.outreach}.${userId}` : "";
}

export function outreachQueueStorageKey(userId) {
  return userId ? `${STORAGE.outreachQueue}.${userId}` : "";
}

export function outreachLedgerKey(reportId, leadKey) {
  if (!reportId || !leadKey) return "";
  return `${reportId}::${leadKey}`;
}

export function readOutreachLedger(userId) {
  const key = outreachLedgerStorageKey(userId);
  if (!key) return emptyOutreachLedger();
  let raw = read(key);
  if (!raw) {
    const legacy = read(STORAGE.outreach);
    if (legacy) {
      raw = legacy;
      write(key, legacy);
      remove(STORAGE.outreach);
    }
  }
  if (!raw) return emptyOutreachLedger();
  try {
    const parsed = JSON.parse(raw);
    const entries = {};
    for (const [entryKey, value] of Object.entries(parsed?.entries || {})) {
      const entry = normalizeOutreachEntry(value);
      if (entryKey && entry) entries[entryKey] = entry;
    }
    return { version: 1, entries };
  } catch {
    return emptyOutreachLedger();
  }
}

export function writeOutreachLedger(userId, ledger) {
  const key = outreachLedgerStorageKey(userId);
  if (!key) return;
  write(key, JSON.stringify(ledger));
}

export function readOutreachQueue(userId) {
  const key = outreachQueueStorageKey(userId);
  if (!key) return [];
  return parseOutreachSyncQueue(read(key)).entries;
}

export function writeOutreachQueue(userId, queue) {
  const key = outreachQueueStorageKey(userId);
  if (!key) return;
  const raw = serializeOutreachSyncQueue(queue);
  if (raw) write(key, raw);
  else remove(key);
}

export function clearOutreachStorage(userId) {
  remove(outreachLedgerStorageKey(userId));
  remove(outreachQueueStorageKey(userId));
}

/* ---------------- scripts ---------------- */

export function scriptCacheKey(userId) {
  return userId ? `${STORAGE.scripts}.${userId}` : STORAGE.scripts;
}

export function scriptDirtyKey(userId) {
  return userId ? `${scriptCacheKey(userId)}.dirty` : "";
}

export function readScriptCache(userId) {
  const raw = read(scriptCacheKey(userId));
  return {
    present: raw !== null,
    store: raw === null ? emptyScriptStore() : parseScriptStore(raw),
  };
}

export function writeScriptCache(userId, store) {
  write(scriptCacheKey(userId), JSON.stringify(serializeScriptStore(store)));
}

export function markScriptsDirty(userId) {
  if (userId) write(scriptDirtyKey(userId), "1");
}

export function clearScriptsDirty(userId) {
  if (userId) remove(scriptDirtyKey(userId));
}

export function hasPendingScripts(userId) {
  return Boolean(userId && read(scriptDirtyKey(userId)));
}

/* ---------------- active run ---------------- */

export function readActiveRunRaw() {
  return read(STORAGE.activeRun);
}

export function writeActiveRun(record) {
  write(STORAGE.activeRun, JSON.stringify(record));
}

export function clearActiveRun() {
  remove(STORAGE.activeRun);
}

/* ---------------- dashboard cache ---------------- */

export function readDashboardCache(userId) {
  const key = dashboardCacheKey(userId);
  if (!key) return null;
  return parseDashboardCache(read(key));
}

export function writeDashboardCache(userId, snapshot) {
  const key = dashboardCacheKey(userId);
  if (!key) return;
  const raw = serializeDashboardCache(snapshot);
  if (raw) write(key, raw);
}

export function clearDashboardCache(userId) {
  const key = dashboardCacheKey(userId);
  if (key) remove(key);
}

/* ---------------- handoff notices ---------------- */

export function takeSessionValue(key) {
  try {
    const value = window.sessionStorage.getItem(key) || "";
    window.sessionStorage.removeItem(key);
    return value;
  } catch {
    return "";
  }
}

export function setSessionValue(key, value) {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    /* the redirect still works */
  }
}

export function takeSiteNotice() {
  return takeSessionValue(STORAGE.siteNotice);
}
