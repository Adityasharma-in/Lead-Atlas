import { useSyncExternalStore } from "react";

import {
  isActiveRunFresh,
  parseActiveRun,
} from "../../../public/active-run-core.js";
import {
  IMPORT_LIMITS,
  parseImportContent,
} from "../../../public/import-core.js";
import {
  OUTREACH,
  OUTREACH_NOTE_LIMIT,
  applyOutreachEntry,
  normalizeOutreachDate,
  normalizeOutreachNote,
  normalizeOutreachStatus,
  outreachCounts,
  outreachEntryFromLead,
  outreachEntryIsNewer,
  outreachKeyForLead,
  outreachStatusLabel,
} from "../../../public/outreach-core.js";
import {
  coalesceOutreachQueueEntry,
  isOutreachConstraintError,
  isUuid,
  outreachEntryFromPatch,
  outreachEntryFromSavedRow,
  outreachSyncEntryFromLead,
  promoteLegacyOutreachPatch,
} from "../../../public/outreach-sync-core.js";
import {
  REPORT_SORTS,
  filterReportLeads,
  hasActiveFilters,
  normalizeReportFilters,
} from "../../../public/report-core.js";
import {
  SCRIPT_LIMITS,
  activeScript,
  createScript,
  emptyScriptStore,
  exportScriptsPayload,
  filterScripts,
  findScript,
  importScriptsContent,
  isMissingScriptTableError,
  mergeScriptStores,
  removeScript,
  scriptExcerpt,
  scriptLibraryRow,
  scriptStoreFromRow,
  serializeScriptStore,
  setActiveScript,
  upsertScript,
} from "../../../public/scripts-core.js";
import {
  CALL_ACTIONS,
  CALL_NOTE_PRESETS,
  appendCallNote,
  planCallSession,
  stepCallQueue,
} from "../../../public/call-mode-core.js";
import { buildOutreachAnalytics } from "../../../public/analytics-core.js";
import { isMissingTokenColumnError, resolveAccountToken } from "../../../public/account-core.js";

import { FALLBACK_CONFIG, apiFetch, loadConfig } from "../lib/api.js";
import {
  configureSupabase,
  friendlyAuthError,
  friendlySupabaseError,
  supabase,
} from "../lib/supabase.js";
import {
  STORAGE,
  clearActiveRun,
  clearDashboardCache,
  clearOutreachStorage,
  clearScriptsDirty,
  clearStoredToken,
  emptyOutreachLedger,
  hasPendingScripts,
  markScriptsDirty,
  outreachLedgerKey,
  outreachQueueStorageKey,
  readActiveRunRaw,
  readBrief,
  readDashboardCache,
  readOutreachLedger,
  readOutreachQueue,
  readScriptCache,
  readStoredToken,
  scriptCacheKey,
  scriptDirtyKey,
  setSessionValue,
  writeActiveRun,
  writeBrief,
  writeDashboardCache,
  writeOutreachLedger,
  writeOutreachQueue,
  writeScriptCache,
  writeStoredToken,
} from "../lib/storage.js";
import {
  fetchSavedReportLeads,
  insertReportLeads,
  reportLeadCount,
  reportOutreach,
  reportSourceLabel,
  suggestedReportName,
  summarize,
} from "../lib/reports.js";
import { applyQueueEntry, mergeQueue, queueEntryForLead } from "../lib/outreach-sync.js";
import { downloadLeads } from "../lib/download.js";
import {
  formatNumber,
  formatRelative,
  greetingForNow,
  initials,
  money,
  phoneHref,
  pluralize,
  safeUrl,
  shortRunId,
} from "../lib/format.js";

export const WORKSPACE_VIEWS = Object.freeze([
  "dashboard",
  "library",
  "setup",
  "progress",
  "report",
  "data",
  "scripts",
]);

export const VIEW_META = Object.freeze({
  dashboard: { kicker: "Workspace / Overview", title: "Dashboard" },
  library: { kicker: "Workspace / Library", title: "Saved reports" },
  setup: { kicker: "Scanner / Field brief", title: "New scan" },
  progress: { kicker: "Scanner / Live run", title: "Reading the map" },
  report: { kicker: "Workspace / Field report", title: "Field report" },
  data: { kicker: "Workspace / Data desk", title: "Data desk" },
  scripts: { kicker: "Workspace / Call scripts", title: "Call scripts" },
});

const ROUTE_SET = new Set(WORKSPACE_VIEWS);
const ANALYTICS_PAGE_SIZE = 1000;
const ANALYTICS_ROW_LIMIT = 5000;
const STARTER_SCRIPT_BODY = `Hi, this is [your name] from [your company] — is now a bad time?

I was looking at {business} in {city} and noticed [what you noticed — no website, a quiet listing, a busy season]. I help {category} businesses [the single result you deliver], and I'm not calling to sell you anything today.

Would it be worth two minutes this week to see whether [the problem you solve] is on your radar? If not, I'll leave you to it — thanks for picking up.`;

function readInitialBrief() {
  const saved = readBrief();
  const source = saved && typeof saved === "object" ? saved : {};
  return {
    niche: typeof source.niche === "string" ? source.niche.slice(0, 120) : "",
    location: typeof source.location === "string" ? source.location.slice(0, 160) : "",
    websiteFilter: ["allPlaces", "withWebsite", "withoutWebsite"].includes(source.websiteFilter)
      ? source.websiteFilter
      : "allPlaces",
    maxResults: Number.isFinite(Number(source.maxResults)) ? Number(source.maxResults) : 40,
    minStars: typeof source.minStars === "string" ? source.minStars : "",
    minReviews: typeof source.minReviews === "string" ? source.minReviews : "10",
    skipClosed: source.skipClosed !== false,
    includeContacts: source.contactPreference !== false,
  };
}

function mergeConfig(config = {}) {
  return {
    ...FALLBACK_CONFIG,
    ...config,
    limits: { ...FALLBACK_CONFIG.limits, ...(config.limits || {}) },
    pricing: { ...FALLBACK_CONFIG.pricing, ...(config.pricing || {}) },
    minStars:
      Array.isArray(config.minStars) && config.minStars.length
        ? config.minStars
        : FALLBACK_CONFIG.minStars,
    minReviews:
      Array.isArray(config.minReviews) && config.minReviews.length
        ? config.minReviews
        : FALLBACK_CONFIG.minReviews,
    supabase: { ...FALLBACK_CONFIG.supabase, ...(config.supabase || {}) },
  };
}

function initialLibrary() {
  return {
    reports: [],
    stats: null,
    activity: [],
    analytics: null,
    loading: false,
    loaded: false,
    error: null,
    busyReportId: null,
    search: "",
    source: "all",
  };
}

function initialScripts() {
  return {
    store: emptyScriptStore(),
    selectedId: null,
    search: "",
    saveState: "saved",
    savedAt: null,
    cloudState: "idle",
    cloudSavedAt: null,
    cloudLoaded: false,
    storageErrorShown: false,
  };
}

function initialOutreach() {
  return {
    ledger: emptyOutreachLedger(),
    queue: [],
    legacySchema: false,
    loadedUserId: null,
    flushing: false,
    lastError: null,
    unsavedNoticeShown: false,
    errorNoticeShown: false,
    legacyNoticeShown: false,
  };
}

function initialCallMode() {
  return {
    open: false,
    queue: [],
    index: 0,
    scriptId: null,
    includeBlocked: false,
    complete: false,
    note: "",
    noteDirty: false,
    noteState: "Saved",
  };
}

const state = {
  status: "booting",
  bootError: "",
  config: mergeConfig(FALLBACK_CONFIG),
  auth: { configured: false, user: null, profile: null },
  view: "dashboard",
  key: { token: "", status: "empty", account: null, error: "", busy: false },
  brief: readInitialBrief(),
  running: null,
  progressError: null,
  results: null,
  savedReport: null,
  filters: normalizeReportFilters({}),
  drawerLeadId: null,
  drawerNoteDraft: null,
  library: initialLibrary(),
  scripts: initialScripts(),
  outreach: initialOutreach(),
  importDesk: null,
  dialogs: { key: false, save: false, callSheet: false, account: false },
  pendingBrief: null,
  callSheet: { leadId: null, scriptId: null },
  callMode: initialCallMode(),
  toasts: [],
  update: { available: false, applying: false, mode: "idle", info: null },
};

let snapshot = state;
const listeners = new Set();
let initialized = false;
let pollTimer = null;
let outreachTimer = null;
let scriptSaveTimer = null;
let scriptCloudTimer = null;
let summaryTimer = null;
let updateTimer = null;
let toastSeq = 0;
const toastTimers = new Map();

function emit() {
  snapshot = { ...state };
  for (const listener of listeners) listener();
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot() {
  return snapshot;
}

export function useWorkspace() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/* ---------------- derived helpers ---------------- */

export function currentUser() {
  return state.auth.user;
}

export function accountDisplayName() {
  const profile = state.auth.profile || {};
  const user = state.auth.user || {};
  return (
    profile.full_name ||
    profile.company ||
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "Operator"
  );
}

export function accountEmail() {
  return state.auth.user?.email || state.auth.profile?.email || "";
}

export function accountInitials() {
  return initials(accountDisplayName());
}

export function estimateForBrief(brief = state.brief, config = state.config) {
  const pricing = config.pricing || FALLBACK_CONFIG.pricing;
  const maxResults = Number(brief.maxResults) || 40;
  const website = brief.websiteFilter;
  const includeContacts = website !== "withoutWebsite" && brief.includeContacts !== false;
  const filtersApplied =
    (website !== "allPlaces" ? 1 : 0) + (brief.skipClosed ? 1 : 0) + (brief.minStars ? 1 : 0);
  const perPlace =
    Number(pricing.place) +
    Number(pricing.placeDetails) +
    (includeContacts ? Number(pricing.contacts) : 0) +
    filtersApplied * Number(pricing.filter);
  const estimate = Math.round((maxResults * perPlace + Number(pricing.start)) * 10000) / 10000;
  const cap = Math.max(
    Number(pricing.minimumRunCharge) || 0.5,
    Math.ceil(estimate * 1.5 * 100) / 100,
  );
  return {
    maxResults,
    perPlace,
    estimate,
    cap,
    includeContacts,
    filtersApplied,
    start: Number(pricing.start) || 0,
  };
}

export function progressPercent(run) {
  if (!run) return 0;
  if (run.status === "SUCCEEDED" || run.status === "ABORTING") return 96;
  if (["FAILED", "TIMED-OUT", "ABORTED"].includes(run.status)) return run.lastPercent || 90;
  if (run.status === "RUNNING") {
    const elapsed = ((run.finishedAt || Date.now()) - run.startedAt) / 1000;
    const countRatio =
      run.itemCount > 0 && run.target > 0
        ? Math.min(0.76, (run.itemCount / run.target) * 0.76)
        : 0;
    const timeRatio = Math.min(0.6, (elapsed / 240) * 0.6);
    return Math.min(90, Math.round(6 + Math.max(countRatio, timeRatio) * 100));
  }
  return run.runId ? 5 : 3;
}

export function runStatusLabel(status) {
  const labels = {
    SUBMITTING: "Sending",
    READY: "Queued",
    RUNNING: "Reading map",
    SUCCEEDED: "Run complete",
    FAILED: "Failed",
    "TIMED-OUT": "Timed out",
    ABORTING: "Aborting",
    ABORTED: "Aborted",
  };
  return labels[status] || status || "Working";
}

export function drawerLead() {
  if (!state.drawerLeadId) return null;
  return (state.results?.leads || []).find((lead) => lead.id === state.drawerLeadId) || null;
}

export function callSheetLead() {
  if (!state.callSheet.leadId) return null;
  return (state.results?.leads || []).find((lead) => lead.id === state.callSheet.leadId) || null;
}

export function callModeLead() {
  const id = state.callMode.queue[state.callMode.index];
  if (!id) return null;
  return (state.results?.leads || []).find((lead) => lead.id === id) || null;
}

export function selectedScript() {
  return findScript(state.scripts.store, state.scripts.selectedId) || activeScript(state.scripts.store);
}

export function defaultScript() {
  return activeScript(state.scripts.store) || state.scripts.store.scripts[0] || null;
}

export function callSheetScript() {
  return (
    findScript(state.scripts.store, state.callSheet.scriptId) ||
    defaultScript()
  );
}

export function callModeScript() {
  return findScript(state.scripts.store, state.callMode.scriptId) || defaultScript();
}

export function visibleScripts() {
  return filterScripts(state.scripts.store.scripts, state.scripts.search);
}

export function filteredLeads() {
  return filterReportLeads(state.results?.leads || [], state.filters);
}

export function filtersActive() {
  return hasActiveFilters(state.filters);
}

export function outreachSummary() {
  return state.results?.summary?.outreach || outreachCounts(state.results?.leads || []);
}

export function keyConnected() {
  return state.key.status === "connected";
}

export function keyLabel() {
  const status = state.key.status;
  if (status === "connected") {
    return state.key.account?.username ? `@${state.key.account.username}` : "Connected";
  }
  if (status === "checking") return "Checking…";
  if (status === "invalid") return "Key rejected";
  if (status === "unverified") return "Unverified";
  return "No key";
}

export function greeting() {
  return greetingForNow();
}

export function savedReportCount() {
  return state.library.reports.length;
}

export function libraryStat(name) {
  return Number(state.library.stats?.[name]) || 0;
}

/* ---------------- toast ---------------- */

function removeToast(id) {
  const timer = toastTimers.get(id);
  if (timer) window.clearTimeout(timer);
  toastTimers.delete(id);
  state.toasts = state.toasts.filter((toast) => toast.id !== id);
  emit();
}

function toast(message, type = "info", options = {}) {
  const id = ++toastSeq;
  const item = {
    id,
    message,
    type,
    actionLabel: options.actionLabel || "",
    onAction: typeof options.onAction === "function" ? options.onAction : null,
  };
  state.toasts = [...state.toasts.slice(-2), item];
  emit();
  const duration = Number(options.duration) || 4400;
  if (duration > 0) {
    toastTimers.set(
      id,
      window.setTimeout(() => removeToast(id), duration),
    );
  }
  return id;
}

/* ---------------- routing ---------------- */

function viewFromHash() {
  const raw = String(window.location.hash || "")
    .replace(/^#\/?/, "")
    .split(/[?&]/)[0];
  return ROUTE_SET.has(raw) ? raw : "";
}

function syncViewRoute(view, { replace = false } = {}) {
  if (!state.auth.user) return;
  if (window.location.hash === `#${view}`) return;
  try {
    const method = replace ? "replaceState" : "pushState";
    window.history[method](
      { view },
      "",
      `${window.location.pathname}${window.location.search}#${view}`,
    );
  } catch {
    /* history can be unavailable in locked-down browsers */
  }
}

function documentTitleForView(view) {
  const title = VIEW_META[view]?.title || "Workspace";
  return `${title} — Lead Atlas`;
}

function setView(view, { history = "push", scroll = true } = {}) {
  let next = ROUTE_SET.has(view) ? view : "dashboard";
  if (next === "report" && !state.results) next = "library";
  if (next === "progress" && !state.running && !state.progressError) next = "setup";
  if (state.callMode.open && next !== "report") closeCallMode({ silent: true });
  state.view = next;
  if (history !== "none") syncViewRoute(next, { replace: history === "replace" });
  document.title = documentTitleForView(next);
  emit();
  if (next === "library" && !state.library.loaded) loadLibrary();
  if (scroll) window.scrollTo({ top: 0, behavior: "auto" });
}

function goToSignIn({ notice = "", next = "" } = {}) {
  setSessionValue(STORAGE.authNotice, notice);
  setSessionValue(STORAGE.authNext, next);
  window.location.replace("/auth.html?mode=signin");
}

function leaveWorkspace({ signedOut = false } = {}) {
  if (signedOut) {
    setSessionValue(
      STORAGE.siteNotice,
      "Signed out. Your library is waiting when you return.",
    );
  }
  window.location.assign("/");
}

/* ---------------- auth + boot ---------------- */

function resetLibrary() {
  state.library = initialLibrary();
}

function resetScripts() {
  window.clearTimeout(scriptSaveTimer);
  window.clearTimeout(scriptCloudTimer);
  scriptSaveTimer = null;
  scriptCloudTimer = null;
  state.scripts = initialScripts();
}

function resetOutreach() {
  window.clearTimeout(outreachTimer);
  outreachTimer = null;
  state.outreach = initialOutreach();
}

function clearLocalToken() {
  state.key.token = "";
  state.key.account = null;
  writeStoredToken("");
}

function applyToken(token) {
  const next = String(token || "").trim();
  state.key.token = next;
  writeStoredToken(next);
}

async function loadAccountProfile() {
  const sb = supabase();
  const user = state.auth.user;
  if (!sb || !user?.id) return;

  let profile = null;
  let profileAvailable = true;
  let columnMissing = false;
  try {
    profile = await sb.select(
      "profiles",
      {
        id: `eq.${user.id}`,
        select: "full_name,email,company,apify_token",
        limit: 1,
      },
      { single: true },
    );
  } catch (error) {
    if (isMissingTokenColumnError(error)) {
      columnMissing = true;
      try {
        profile = await sb.select(
          "profiles",
          { id: `eq.${user.id}`, select: "full_name,email,company", limit: 1 },
          { single: true },
        );
      } catch (fallbackError) {
        profileAvailable = false;
        console.warn("[lead-atlas] Profile could not be read.", fallbackError);
      }
      toast(
        "Your Supabase profile is missing the Apify-key column. Run supabase/schema.sql in the SQL Editor, then reload.",
        "error",
        { duration: 9000 },
      );
    } else {
      profileAvailable = false;
      console.warn("[lead-atlas] Profile could not be read.", error);
    }
  }

  if (profile) {
    state.auth.profile = profile;
    emit();
  }

  const resolved = resolveAccountToken({
    profileToken: profile?.apify_token,
    cachedToken: readStoredToken(),
    profileAvailable,
    columnMissing,
  });

  if (resolved.source === "account" || resolved.source === "cached") {
    applyToken(resolved.token);
    emit();
    return;
  }
  if (resolved.source === "none") {
    applyToken("");
    state.key.status = "empty";
    emit();
    return;
  }

  try {
    await saveTokenToAccount(resolved.token);
    applyToken(resolved.token);
    emit();
    toast("Your saved Apify key is now linked to this account.", "success");
  } catch (error) {
    applyToken(resolved.token);
    emit();
    toast(
      `Your Apify key still works here, but could not be saved to your account. ${friendlySupabaseError(error)}`,
      "error",
      { duration: 8000 },
    );
  }
}

async function saveTokenToAccount(token) {
  const sb = supabase();
  const user = state.auth.user;
  if (!sb || !user?.id) throw new Error("Sign in before saving an Apify key to your account.");
  const updated = await sb.update("profiles", { id: `eq.${user.id}` }, { apify_token: token });
  if (Array.isArray(updated) && updated.length) return updated[0];
  const inserted = await sb.insert("profiles", {
    id: user.id,
    email: user.email || null,
    apify_token: token,
  });
  return Array.isArray(inserted) ? inserted[0] : inserted;
}

async function clearTokenFromAccount() {
  const sb = supabase();
  const user = state.auth.user;
  if (!sb || !user?.id) return;
  await sb.update(
    "profiles",
    { id: `eq.${user.id}` },
    { apify_token: null },
    { returning: false },
  );
}

async function validateStoredKey({ silent = true } = {}) {
  if (!state.key.token) {
    state.key.status = "empty";
    emit();
    return false;
  }
  state.key.status = "checking";
  emit();
  try {
    const account = await apiFetch("/api/key/validate", {
      method: "POST",
      token: state.key.token,
      body: {},
    });
    state.key.account = account;
    state.key.status = "connected";
    emit();
    if (!silent) toast(`Apify key connected as @${account.username}.`, "success");
    return true;
  } catch (error) {
    state.key.account = null;
    const authFailure = error.status === 401 || error.status === 403;
    state.key.status = authFailure ? "invalid" : "unverified";
    emit();
    if (!silent) toast(error.message, "error");
    return false;
  }
}

function handleAuthEvent(event, session) {
  if (event === "SIGNED_OUT") {
    if (state.auth.user) {
      clearDashboardCache(state.auth.user.id);
    }
    state.auth.user = null;
    state.auth.profile = null;
    clearLocalToken();
    state.key.status = "empty";
    resetScripts();
    resetLibrary();
    resetOutreach();
    emit();
    goToSignIn({ notice: "Your session ended. Sign in again to open your workspace." });
    return;
  }
  if ((event === "TOKEN_REFRESHED" || event === "USER_UPDATED") && session) {
    state.auth.user = session.user || state.auth.user;
    emit();
  }
}

export async function initWorkspace() {
  if (initialized) return;
  initialized = true;

  const config = mergeConfig(await loadConfig());
  state.config = config;
  const configured = configureSupabase(config.supabase);
  state.auth.configured = configured;
  emit();

  if (!configured) {
    state.status = "error";
    state.bootError =
      "Supabase is not connected yet. Add SUPABASE_URL and SUPABASE_ANON_KEY to .env, run supabase/schema.sql, then restart.";
    emit();
    return;
  }

  const sb = supabase();
  sb.onAuthStateChange(handleAuthEvent);
  window.addEventListener("hashchange", () => {
    const view = viewFromHash();
    if (!view || view === state.view) return;
    setView(view, { history: "none" });
  });

  try {
    const session = await sb.getSession();
    if (!session?.access_token) {
      const here = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      goToSignIn({ notice: "Sign in to open your workspace.", next: here });
      return;
    }
    state.auth.user = session.user || null;
    state.auth.profile = null;
    loadOutreachState(session.user?.id);
    hydrateDashboardCache();

    const target = viewFromHash() || "dashboard";
    state.status = "ready";
    state.view = target === "report" && !state.results ? "library" : target;
    document.title = documentTitleForView(state.view);
    emit();
    if (state.view === "library" && !state.library.loaded) loadLibrary();

    const results = await Promise.allSettled([
      loadAccountProfile(),
      loadAccountScripts(),
      loadLibrary({ force: true }),
    ]);
    for (const result of results) {
      if (result.status === "rejected") {
        console.warn("[lead-atlas] Workspace refresh failed.", result.reason);
      }
    }

    if (state.outreach.queue.length) {
      flushOutreachQueue().catch((error) => {
        console.warn("[lead-atlas] Outreach queue could not resume.", error);
      });
    }

    if (state.key.token) {
      await validateStoredKey({ silent: true });
      await resumeActiveRun();
    }

    checkForUpdates();
    window.clearInterval(updateTimer);
    updateTimer = window.setInterval(() => checkForUpdates(), 5 * 60 * 1000);
  } catch (error) {
    console.error("[lead-atlas] Boot error:", error);
    state.status = "error";
    state.bootError =
      error?.message || "Reload the page, or check the server terminal.";
    emit();
  }
}

export function destroyWorkspace() {
  window.clearTimeout(pollTimer);
  window.clearTimeout(outreachTimer);
  window.clearTimeout(scriptSaveTimer);
  window.clearTimeout(scriptCloudTimer);
  window.clearTimeout(summaryTimer);
  window.clearInterval(updateTimer);
  pollTimer = null;
}

/* ---------------- key ---------------- */

function openKeyDialog() {
  state.dialogs.key = true;
  state.key.error = "";
  emit();
}

function closeKeyDialog() {
  state.dialogs.key = false;
  state.pendingBrief = null;
  emit();
}

async function submitKey(token) {
  const value = String(token || "").trim();
  if (!value) {
    state.key.error = "Paste your Apify API token first.";
    emit();
    return false;
  }
  if (value.length < 20 || /\s/.test(value)) {
    state.key.error = "That token looks incomplete. Copy the full token from Apify Console.";
    emit();
    return false;
  }
  if (!state.auth.user) {
    state.key.error = "Sign in before saving an Apify key to your account.";
    emit();
    return false;
  }

  const previousStatus = state.key.status;
  const previousAccount = state.key.account;
  state.key.busy = true;
  state.key.error = "";
  state.key.status = "checking";
  emit();

  try {
    const account = await apiFetch("/api/key/validate", {
      method: "POST",
      token: value,
      body: {},
    });
    try {
      await saveTokenToAccount(value);
    } catch (saveError) {
      throw new Error(
        `The key is valid, but it could not be saved to your account. ${friendlySupabaseError(saveError)}`,
      );
    }
    applyToken(value);
    state.key.account = account;
    state.key.status = "connected";
    state.key.busy = false;
    const pendingBrief = state.pendingBrief;
    state.dialogs.key = false;
    state.pendingBrief = null;
    emit();
    toast(`Connected to Apify as @${account.username}.`, "success");
    if (pendingBrief) startScan(pendingBrief);
    return true;
  } catch (error) {
    state.key.account = previousAccount;
    state.key.status = previousStatus === "checking" ? (state.key.token ? "unverified" : "empty") : previousStatus;
    state.key.busy = false;
    state.key.error = error.message || "The key could not be validated.";
    emit();
    return false;
  }
}

async function forgetKey() {
  let accountCopyCleared = false;
  state.key.busy = true;
  emit();
  try {
    if (state.auth.user && supabase()) {
      try {
        await clearTokenFromAccount();
        accountCopyCleared = true;
      } catch (error) {
        if (!isMissingTokenColumnError(error)) {
          toast(
            `The key could not be removed from your account. ${friendlySupabaseError(error)}`,
            "error",
            { duration: 8000 },
          );
          return;
        }
      }
    }
    clearLocalToken();
    state.key.status = "empty";
    state.key.error = "";
    toast(
      accountCopyCleared
        ? "Apify key removed from this browser and your account."
        : "Apify key removed from this browser.",
      "success",
    );
  } finally {
    state.key.busy = false;
    emit();
  }
}

/* ---------------- library ---------------- */

function accountAnalyticsLabel() {
  const profile = state.auth.profile || {};
  const user = state.auth.user || {};
  return profile.full_name || profile.company || user.email || "This account";
}

function rebuildAnalytics() {
  state.library.analytics = buildOutreachAnalytics({
    leads: state.library.activity,
    reports: state.library.reports,
    account: accountAnalyticsLabel(),
  });
  return state.library.analytics;
}

function hydrateDashboardCache() {
  const snapshotValue = readDashboardCache(state.auth.user?.id);
  if (!snapshotValue) return false;
  state.library.reports = snapshotValue.reports;
  state.library.stats = snapshotValue.stats;
  state.library.activity = snapshotValue.activity;
  state.library.loaded = true;
  state.library.loading = false;
  state.library.error = null;
  rebuildAnalytics();
  return true;
}

function writeDashboard() {
  if (!state.auth.user?.id || !state.library.loaded) return;
  writeDashboardCache(state.auth.user.id, {
    reports: state.library.reports,
    stats: state.library.stats,
    activity: state.library.activity,
  });
}

async function fetchLeadActivity(sb) {
  const rows = [];
  for (let offset = 0; offset < ANALYTICS_ROW_LIMIT; offset += ANALYTICS_PAGE_SIZE) {
    const page = await sb.select("leads", {
      select: "report_id,lead_key,outreach_status,contacted_at,created_at",
      order: "created_at.asc",
      limit: ANALYTICS_PAGE_SIZE,
      offset,
    });
    if (!Array.isArray(page) || !page.length) break;
    rows.push(...page);
    if (page.length < ANALYTICS_PAGE_SIZE) break;
  }
  return rows;
}

async function loadLibrary({ force = false } = {}) {
  const sb = supabase();
  if (!state.auth.user || !state.auth.configured || !sb) {
    if (!state.library.loaded) {
      state.library.loaded = true;
      state.library.reports = [];
      state.library.stats = null;
    }
    emit();
    return;
  }
  if (state.library.loading && !force) return;
  state.library.loading = true;
  state.library.error = null;
  emit();

  try {
    const [reportsResult, leadsResult, contactedResult, dncResult, activityResult] =
      await Promise.allSettled([
        sb.select("lead_reports", {
          select: "id,name,niche,location,source,run_id,lead_count,summary,created_at,updated_at",
          order: "created_at.desc",
          limit: 200,
        }),
        sb.count("leads"),
        sb.count("leads", { outreach_status: "in.(contacted,follow-up)" }),
        sb.count("leads", { outreach_status: "eq.do-not-contact" }),
        fetchLeadActivity(sb),
      ]);

    const reportsFresh = reportsResult.status === "fulfilled";
    if (reportsFresh) {
      state.library.reports = Array.isArray(reportsResult.value) ? reportsResult.value : [];
      state.library.loaded = true;
      state.library.error = null;
    } else if (!state.library.loaded) {
      state.library.error = friendlySupabaseError(reportsResult.reason);
    }

    if (reportsFresh) {
      const previous = state.library.stats || {};
      const totalFromReports = state.library.reports.reduce(
        (total, report) => total + reportLeadCount(report),
        0,
      );
      state.library.stats = {
        reports: state.library.reports.length,
        leads:
          leadsResult.status === "fulfilled"
            ? leadsResult.value
            : Number(previous.leads) || totalFromReports,
        contacted:
          contactedResult.status === "fulfilled"
            ? contactedResult.value
            : Number(previous.contacted) || 0,
        doNotContact:
          dncResult.status === "fulfilled"
            ? dncResult.value
            : Number(previous.doNotContact) || 0,
      };
      if (activityResult.status === "fulfilled" && Array.isArray(activityResult.value)) {
        state.library.activity = activityResult.value;
      }
    }

    rebuildAnalytics();
    writeDashboard();
  } catch (error) {
    if (!state.library.loaded) {
      state.library.error = friendlySupabaseError(error);
    }
  } finally {
    state.library.loading = false;
    emit();
  }
}

function setLibrarySearch(value) {
  state.library.search = String(value || "");
  emit();
}

function setLibrarySource(value) {
  state.library.source = ["all", "scan", "import"].includes(value) ? value : "all";
  emit();
}

export function visibleLibraryReports() {
  const query = state.library.search.trim().toLowerCase();
  return state.library.reports.filter((report) => {
    if (state.library.source !== "all" && report.source !== state.library.source) return false;
    if (!query) return true;
    return [report.name, report.niche, report.location]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });
}

function libraryReportById(id) {
  return state.library.reports.find((report) => report.id === id) || null;
}

async function openSavedReport(reportId, { scroll = true } = {}) {
  const sb = supabase();
  if (!sb || !reportId || state.library.busyReportId) return;
  state.library.busyReportId = reportId;
  emit();
  try {
    const [report, leads] = await Promise.all([
      sb.select("lead_reports", { id: `eq.${reportId}`, select: "*", limit: 1 }, { single: true }),
      fetchSavedReportLeads(sb, reportId),
    ]);
    if (!report) throw new Error("That saved report no longer exists.");

    state.results = {
      mode: "saved",
      savedReportId: report.id,
      leads,
      summary: {},
      query: { niche: report.niche, location: report.location },
      sourceName: report.name,
      format: "saved",
      importedAt: report.created_at,
      fetchedAt: report.updated_at || report.created_at,
      rowsRead: leads.length,
      skippedRows: 0,
      duplicateCount: 0,
      unnamedCount: 0,
      warnings: [],
      mappedFields: [],
      extraFieldNames: [],
      runId: report.run_id || null,
      datasetId: null,
      requested: null,
      runStatus: null,
    };
    hydrateOutreach(leads, { reportId: report.id, useLedger: true });
    state.results.summary = {
      ...(report.summary && typeof report.summary === "object" ? report.summary : {}),
      ...summarize(leads),
      outreach: outreachCounts(leads),
    };
    state.savedReport = {
      id: report.id,
      name: report.name,
      notes: state.results.summary.notes || "",
      createdAt: report.created_at,
      updatedAt: report.updated_at || report.created_at,
    };
    state.filters = normalizeReportFilters({});
    state.drawerLeadId = null;
    state.importDesk = null;
    state.progressError = null;
    setView("report", { history: "push", scroll });
  } catch (error) {
    toast(friendlySupabaseError(error), "error");
  } finally {
    state.library.busyReportId = null;
    emit();
  }
}

async function deleteSavedReport(reportId) {
  const report = libraryReportById(reportId);
  if (!report) return;
  const confirmed = window.confirm(
    `Delete "${report.name}" and every lead inside it? This cannot be undone.`,
  );
  if (!confirmed) return;
  const sb = supabase();
  if (!sb) return;
  try {
    await sb.remove("lead_reports", { id: `eq.${reportId}` });
    dropOutreachQueueForReport(reportId);
    if (state.results?.savedReportId === reportId) {
      state.results = null;
      state.savedReport = null;
    }
    state.library.reports = state.library.reports.filter((entry) => entry.id !== reportId);
    toast(`Deleted "${report.name}".`, "success");
    emit();
    await loadLibrary({ force: true });
  } catch (error) {
    toast(friendlySupabaseError(error), "error");
  }
}

async function exportSavedReport(reportId, format) {
  const report = libraryReportById(reportId);
  if (!report) return;
  try {
    let leads;
    if (state.results?.savedReportId === reportId && state.results.leads?.length) {
      leads = state.results.leads;
    } else {
      leads = await fetchSavedReportLeads(supabase(), reportId);
    }
    if (!leads.length) {
      toast("That report has no leads to export.", "error");
      return;
    }
    downloadLeads(leads, format, {
      name: report.name,
      query: { niche: report.niche, location: report.location },
      summary: report.summary || summarize(leads),
      runId: report.run_id,
      reportName: report.name,
    });
    toast(`${format.toUpperCase()} exported from "${report.name}".`, "success");
  } catch (error) {
    toast(friendlySupabaseError(error), "error");
  }
}

/* ---------------- outreach ---------------- */

function loadOutreachState(userId) {
  if (!userId) {
    resetOutreach();
    return;
  }
  if (state.outreach.loadedUserId === userId) return;
  resetOutreach();
  state.outreach.ledger = readOutreachLedger(userId);
  state.outreach.queue = readOutreachQueue(userId).map((entry) => ({
    ...entry,
    patch: promoteLegacyOutreachPatch(entry.patch),
  }));
  state.outreach.loadedUserId = userId;
}

function persistLedger() {
  if (state.auth.user?.id) writeOutreachLedger(state.auth.user.id, state.outreach.ledger);
}

function persistQueue() {
  if (state.auth.user?.id) writeOutreachQueue(state.auth.user.id, state.outreach.queue);
}

function pendingQueueForReport(reportId) {
  const map = new Map();
  if (!reportId) return map;
  for (const entry of state.outreach.queue) {
    if (entry.reportId === reportId && entry.leadKey) map.set(entry.leadKey, entry);
  }
  return map;
}

function hydrateOutreach(
  leads = [],
  { reportId = state.results?.savedReportId || null, useLedger = Boolean(reportId) } = {},
) {
  const entries = state.outreach.ledger.entries || {};
  const pending = pendingQueueForReport(reportId);
  let ledgerChanged = false;

  for (const lead of leads) {
    if (!lead) continue;
    const key = lead.outreachKey || (lead.outreachKey = outreachKeyForLead(lead));
    const ledgerKey = useLedger ? outreachLedgerKey(reportId, key) : "";
    const localEntry = ledgerKey ? entries[ledgerKey] || null : null;
    const pendingEntry = pending.get(key) || null;
    const pendingEntryValue = pendingEntry ? outreachEntryFromPatch(pendingEntry.patch) : null;
    const savedEntry = lead.outreachSource === "saved" ? outreachEntryFromLead(lead) : null;
    const fileEntry = lead.outreachSource === "file" ? outreachEntryFromLead(lead) : null;

    let chosen = null;
    let source = null;

    if (pendingEntryValue) {
      chosen = pendingEntryValue;
      source = "pending";
    } else if (savedEntry && localEntry) {
      if (outreachEntryIsNewer(localEntry, savedEntry)) {
        chosen = localEntry;
        source = "local";
      } else {
        chosen = savedEntry;
        source = "saved";
      }
    } else if (savedEntry) {
      chosen = savedEntry;
      source = "saved";
    } else if (fileEntry && localEntry) {
      if (outreachEntryIsNewer(localEntry, fileEntry)) {
        chosen = localEntry;
        source = "local";
      } else {
        chosen = fileEntry;
        source = "file";
      }
    } else if (fileEntry) {
      chosen = fileEntry;
      source = "file";
    } else if (localEntry) {
      chosen = localEntry;
      source = "local";
    }

    applyOutreachEntry(lead, chosen);
    if (source === "pending") {
      lead.outreachSource = reportId ? "saved" : "local";
      lead.outreachSyncState = "pending";
    } else if (source === "saved") {
      lead.outreachSource = "saved";
      lead.outreachSyncState = "saved";
    } else if (source === "file") {
      lead.outreachSource = "file";
    } else if (source === "local") {
      if (lead.savedRowId && reportId) {
        lead.outreachSource = "saved";
        lead.outreachSyncState = "pending";
      } else {
        lead.outreachSource = "local";
      }
    }

    if (source === "local" && ledgerKey) {
      entries[ledgerKey] = chosen;
      ledgerChanged = true;
    } else if (ledgerKey && localEntry && source !== "pending") {
      delete entries[ledgerKey];
      ledgerChanged = true;
    }
  }
  if (ledgerChanged) persistLedger();
}

function refreshOutreachSummary() {
  if (!state.results) return;
  const leads = state.results.leads || [];
  state.results.summary = {
    ...(state.results.summary || summarize(leads)),
    outreach: outreachCounts(leads),
  };
}

function scheduleSavedReportSummary() {
  const reportId = state.results?.savedReportId;
  if (!reportId || !state.auth.user) return;
  window.clearTimeout(summaryTimer);
  summaryTimer = window.setTimeout(async () => {
    const sb = supabase();
    if (!sb || state.results?.savedReportId !== reportId) return;
    const summary = {
      ...(state.results.summary || {}),
      outreach: outreachCounts(state.results.leads || []),
    };
    try {
      const updated = await sb.update("lead_reports", { id: `eq.${reportId}` }, { summary });
      const row = Array.isArray(updated) ? updated[0] : updated;
      const local = state.library.reports.find((report) => report.id === reportId);
      if (local) {
        local.summary = summary;
        local.updated_at = row?.updated_at || new Date().toISOString();
      }
      if (state.savedReport?.id === reportId) {
        state.savedReport.updatedAt = row?.updated_at || new Date().toISOString();
      }
      writeDashboard();
      emit();
    } catch (error) {
      console.warn("[lead-atlas] Saved report summary could not sync.", error);
    }
  }, 900);
}

function recordSavedLeadActivity(lead) {
  const reportId = state.results?.savedReportId;
  if (!reportId || !lead) return;
  const key = lead.outreachKey || outreachKeyForLead(lead);
  if (!key) return;
  const row = state.library.activity.find(
    (entry) => entry.report_id === reportId && entry.lead_key === key,
  );
  if (!row) return;
  row.outreach_status = normalizeOutreachStatus(lead.outreachStatus) || OUTREACH.TODO;
  row.contacted_at = lead.contactedAt || null;
  rebuildAnalytics();
  writeDashboard();
}

function showUnsavedOutreachNotice() {
  if (state.outreach.unsavedNoticeShown) return;
  state.outreach.unsavedNoticeShown = true;
  toast(
    "Outreach marks stay with this open report. Save it to your library so they follow you to every device.",
    "info",
    {
      duration: 9000,
      actionLabel: "Save report",
      onAction: openSaveDialog,
    },
  );
}

function showLegacyOutreachNotice() {
  if (state.outreach.legacyNoticeShown) return;
  state.outreach.legacyNoticeShown = true;
  toast(
    "This library still uses the old outreach states. Follow up is saved safely; run the updated supabase/schema.sql, then reload to store it natively.",
    "info",
    { duration: 12000 },
  );
}

function queueSavedLeadSync(lead) {
  const reportId = state.results?.savedReportId;
  const userId = state.auth.user?.id;
  if (!reportId || !lead || !userId) return false;
  const entry = queueEntryForLead(lead, {
    reportId,
    userId,
    legacy: state.outreach.legacySchema,
  });
  if (!entry) return false;
  state.outreach.queue = mergeQueue(state.outreach.queue, entry);
  lead.outreachSyncState = "pending";
  persistQueue();
  scheduleOutreachFlush(0);
  return true;
}

function scheduleOutreachFlush(delay = 0) {
  if (!state.outreach.queue.length || !state.auth.user) return;
  window.clearTimeout(outreachTimer);
  outreachTimer = window.setTimeout(() => {
    outreachTimer = null;
    flushOutreachQueue().catch((error) => {
      console.warn("[lead-atlas] Outreach queue flush failed.", error);
    });
  }, Math.max(0, Number(delay) || 0));
}

function scheduleNextOutreachFlush() {
  if (!state.outreach.queue.length || !state.auth.user) return;
  const next = Math.min(...state.outreach.queue.map((entry) => entry.nextAttemptAt || 0));
  scheduleOutreachFlush(Math.max(0, next - Date.now()));
}

function leadForQueueEntry(entry) {
  const results = state.results;
  if (!entry || !results || results.savedReportId !== entry.reportId) return null;
  return (
    (results.leads || []).find((lead) => {
      if (entry.rowId && lead.savedRowId === entry.rowId) return true;
      return (lead.outreachKey || outreachKeyForLead(lead)) === entry.leadKey;
    }) || null
  );
}

function removeQueueEntry(key) {
  const before = state.outreach.queue.length;
  state.outreach.queue = state.outreach.queue.filter((entry) => entry.key !== key);
  return state.outreach.queue.length !== before;
}

function markQueueError(entry, error) {
  entry.attempts = Math.max(0, Number(entry.attempts) || 0) + 1;
  entry.nextAttemptAt = Date.now() + Math.min(60000, 2000 * 2 ** Math.min(entry.attempts, 5));
  entry.lastError = error?.message || "The library sync failed.";
  state.outreach.lastError = entry.lastError;
  const lead = leadForQueueEntry(entry);
  if (lead) lead.outreachSyncState = "error";
  if (!state.outreach.errorNoticeShown) {
    state.outreach.errorNoticeShown = true;
    toast("Outreach saved in this browser. The library sync will retry automatically.", "info", {
      duration: 7000,
    });
  }
}

function applySyncedRow(entry, row) {
  const savedEntry = row && typeof row === "object" ? outreachEntryFromSavedRow(row) : null;
  const lead = leadForQueueEntry(entry);
  if (!lead) return;
  if (!savedEntry) return;
  applyOutreachEntry(lead, savedEntry);
  lead.outreachSource = "saved";
  lead.outreachSyncState = "saved";
  lead.outreachSyncedAt = row.updated_at || lead.outreachSyncedAt || null;
  if (row.id && isUuid(row.id)) lead.savedRowId = row.id;
  const ledgerKey = outreachLedgerKey(entry.reportId, lead.outreachKey || entry.leadKey);
  if (ledgerKey && state.outreach.ledger.entries[ledgerKey]) {
    delete state.outreach.ledger.entries[ledgerKey];
    persistLedger();
  }
  recordSavedLeadActivity(lead);
}

async function flushOutreachQueue() {
  const sb = supabase();
  const userId = state.auth.user?.id;
  if (!sb || !userId || state.outreach.flushing) return;
  state.outreach.flushing = true;
  emit();

  let synced = false;
  try {
    let guard = 0;
    while (state.outreach.queue.length && guard < 60) {
      guard += 1;
      const entry = state.outreach.queue.find(
        (item) => !item.nextAttemptAt || item.nextAttemptAt <= Date.now(),
      );
      if (!entry) break;
      const signature = JSON.stringify(entry.patch);
      try {
        const result = await applyQueueEntry(sb, entry, {
          legacy: state.outreach.legacySchema,
        });
        if (result.legacy && !state.outreach.legacySchema) {
          state.outreach.legacySchema = true;
          showLegacyOutreachNotice();
        }
        const current = state.outreach.queue.find((item) => item.key === entry.key);
        if (!current || JSON.stringify(current.patch) !== signature) {
          // A newer mark replaced this one while the write was in flight.
          continue;
        }
        removeQueueEntry(entry.key);
        if (result.status === "applied" || result.status === "remote") {
          applySyncedRow(entry, result.row);
          synced = true;
        } else if (result.status === "missing") {
          const lead = leadForQueueEntry(entry);
          if (lead) lead.outreachSyncState = "error";
        }
      } catch (error) {
        if (isOutreachConstraintError(error) && !state.outreach.legacySchema) {
          state.outreach.legacySchema = true;
          showLegacyOutreachNotice();
          continue;
        }
        markQueueError(entry, error);
        break;
      }
    }
    persistQueue();
    if (synced) {
      refreshOutreachSummary();
      scheduleSavedReportSummary();
      emit();
    }
  } finally {
    state.outreach.flushing = false;
    emit();
    scheduleNextOutreachFlush();
  }
}

function dropOutreachQueueForReport(reportId) {
  if (!reportId) return;
  const prefix = `${reportId}::`;
  let ledgerChanged = false;
  for (const key of Object.keys(state.outreach.ledger.entries || {})) {
    if (key.startsWith(prefix)) {
      delete state.outreach.ledger.entries[key];
      ledgerChanged = true;
    }
  }
  if (ledgerChanged) persistLedger();
  state.outreach.queue = state.outreach.queue.filter((entry) => entry.reportId !== reportId);
  persistQueue();
  scheduleNextOutreachFlush();
}

function setOutreachStatus(lead, status, { note, announce = true } = {}) {
  if (!lead) return false;
  const nextStatus = normalizeOutreachStatus(status) || OUTREACH.TODO;
  const effectiveNote =
    note === undefined ? normalizeOutreachNote(lead.outreachNote) : normalizeOutreachNote(note);
  const now = new Date().toISOString();
  const currentStatus = normalizeOutreachStatus(lead.outreachStatus) || OUTREACH.TODO;
  const currentContactedAt = normalizeOutreachDate(lead.contactedAt);
  const contactedAt =
    nextStatus === OUTREACH.CONTACTED || nextStatus === OUTREACH.FOLLOW_UP
      ? currentStatus === OUTREACH.TODO
        ? now
        : currentContactedAt || now
      : nextStatus === OUTREACH.DO_NOT_CONTACT
        ? currentContactedAt
        : null;

  if (
    currentStatus === nextStatus &&
    normalizeOutreachNote(lead.outreachNote) === effectiveNote &&
    currentContactedAt === contactedAt
  ) {
    return false;
  }

  const key = lead.outreachKey || (lead.outreachKey = outreachKeyForLead(lead));
  const reportId = state.results?.savedReportId || null;
  const ledgerKey = outreachLedgerKey(reportId, key);
  const previousEntry = outreachEntryFromLead(lead);
  const previousSource = lead.outreachSource || null;
  const previousLedger =
    ledgerKey && state.outreach.ledger.entries[ledgerKey]
      ? { ...state.outreach.ledger.entries[ledgerKey] }
      : null;
  const entry = {
    status: nextStatus,
    contactedAt,
    updatedAt: now,
    note: effectiveNote || null,
  };

  applyOutreachEntry(lead, entry);
  lead.outreachSource = "local";
  if (ledgerKey) state.outreach.ledger.entries[ledgerKey] = entry;
  persistLedger();
  syncSavedLead(lead);
  refreshOutreachSummary();
  emit();

  if (announce) {
    const undo = () => {
      if (ledgerKey) {
        if (previousLedger) state.outreach.ledger.entries[ledgerKey] = previousLedger;
        else delete state.outreach.ledger.entries[ledgerKey];
        persistLedger();
      }
      applyOutreachEntry(lead, previousLedger || previousEntry);
      lead.outreachSource = previousSource;
      syncSavedLead(lead);
      refreshOutreachSummary();
      emit();
      toast("Outreach mark undone.", "info", { duration: 2200 });
    };
    const label =
      nextStatus === OUTREACH.CONTACTED
        ? `${lead.name} marked as reached out.`
        : nextStatus === OUTREACH.FOLLOW_UP
          ? `${lead.name} marked for follow up.`
          : nextStatus === OUTREACH.DO_NOT_CONTACT
            ? `${lead.name} marked do not contact.`
            : `${lead.name} moved back to the contact list.`;
    toast(label, nextStatus === OUTREACH.DO_NOT_CONTACT ? "info" : "success", {
      actionLabel: "Undo",
      onAction: undo,
      duration: 7000,
    });
  }
  return true;
}

function writeOutreachNote(lead, value) {
  if (!lead) return null;
  const note = normalizeOutreachNote(value);
  if (note === normalizeOutreachNote(lead.outreachNote)) return null;
  const key = lead.outreachKey || (lead.outreachKey = outreachKeyForLead(lead));
  const reportId = state.results?.savedReportId || null;
  const ledgerKey = outreachLedgerKey(reportId, key);
  const now = new Date().toISOString();
  const status = normalizeOutreachStatus(lead.outreachStatus) || OUTREACH.TODO;
  const entry = {
    status,
    contactedAt: status === OUTREACH.TODO ? null : normalizeOutreachDate(lead.contactedAt),
    updatedAt: now,
    note: note || null,
  };
  applyOutreachEntry(lead, entry);
  lead.outreachSource = "local";
  if (ledgerKey) state.outreach.ledger.entries[ledgerKey] = entry;
  persistLedger();
  syncSavedLead(lead);
  refreshOutreachSummary();
  emit();
  return now;
}

function syncSavedLead(lead) {
  if (!lead) return;
  const reportId = state.results?.savedReportId;
  recordSavedLeadActivity(lead);
  if (!reportId) {
    showUnsavedOutreachNotice();
    return;
  }
  if (!state.auth.user || !supabase()) {
    lead.outreachSyncState = "error";
    return;
  }
  if (!queueSavedLeadSync(lead)) return;
  scheduleSavedReportSummary();
}

function markLeadCalled(lead) {
  if (!lead) return false;
  const status = normalizeOutreachStatus(lead.outreachStatus) || OUTREACH.TODO;
  if (status !== OUTREACH.TODO) return false;
  return setOutreachStatus(lead, OUTREACH.CONTACTED, { announce: false });
}

function saveLeadNote(lead, note) {
  const savedAt = writeOutreachNote(lead, note);
  if (savedAt) toast("Outreach note saved.", "success", { duration: 2200 });
  return savedAt;
}

/* ---------------- scanner ---------------- */

function setBrief(patch) {
  const next = { ...state.brief, ...patch };
  if (next.websiteFilter === "withoutWebsite") next.includeContacts = false;
  state.brief = next;
  writeBrief({
    niche: next.niche,
    location: next.location,
    websiteFilter: next.websiteFilter,
    maxResults: next.maxResults,
    minStars: next.minStars,
    minReviews: next.minReviews,
    skipClosed: next.skipClosed,
    contactPreference: next.includeContacts,
  });
  emit();
}

function validateBrief() {
  const niche = state.brief.niche.replace(/\s+/g, " ").trim();
  const location = state.brief.location.replace(/\s+/g, " ").trim();
  if (niche.length < 2) {
    toast("Enter a business type, niche, or business name (at least 2 characters).", "error");
    return null;
  }
  if (location.length < 2) {
    toast("Enter a city, region, country, or full address (at least 2 characters).", "error");
    return null;
  }
  return {
    niche,
    location,
    websiteFilter: state.brief.websiteFilter,
    includeContacts: state.brief.includeContacts && state.brief.websiteFilter !== "withoutWebsite",
    maxResults: Number(state.brief.maxResults),
    minStars: state.brief.minStars,
    minReviews: state.brief.minReviews,
    skipClosed: state.brief.skipClosed,
  };
}

function stopPolling() {
  window.clearTimeout(pollTimer);
  pollTimer = null;
}

function failRun(title, message) {
  stopPolling();
  if (state.running) {
    state.running.finishedAt = state.running.finishedAt || Date.now();
    state.running.status = state.running.status || "FAILED";
  }
  state.running = null;
  clearActiveRun();
  state.progressError = { title, message };
  emit();
}

function saveActiveRun(run) {
  writeActiveRun({
    runId: run.runId,
    startedAt: run.startedAt,
    brief: {
      niche: run.brief.niche,
      location: run.brief.location,
      maxResults: run.brief.maxResults,
    },
    target: run.target,
    cap: run.cap,
    consoleUrl: run.consoleUrl || null,
  });
}

function applyRunStatus(run, apiRun) {
  const status = String(apiRun?.status || run.status || "RUNNING");
  run.status = status;
  if (Number.isFinite(apiRun?.itemCount)) run.itemCount = apiRun.itemCount;
  if (Number.isFinite(apiRun?.targetCount) && apiRun.targetCount > 0) {
    run.target = apiRun.targetCount;
  }
  if (apiRun?.cost?.safetyCapUsd) run.cap = apiRun.cost.safetyCapUsd;
  if (apiRun?.consoleUrl) run.consoleUrl = apiRun.consoleUrl;
  if (apiRun?.runId) run.runId = apiRun.runId;
}

function isTerminal(status) {
  return ["SUCCEEDED", "FAILED", "TIMED-OUT", "ABORTED"].includes(status);
}

function delay(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function finishRun(run, apiRun, { partial = false } = {}) {
  if (state.running !== run) return;
  run.status = "SUCCEEDED";
  run.finishedAt = run.finishedAt || Date.now();
  emit();

  const params = new URLSearchParams({
    niche: run.brief.niche,
    location: run.brief.location,
  });
  let data = null;
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      data = await apiFetch(
        `/api/runs/${encodeURIComponent(run.runId)}/results?${params.toString()}`,
        { token: run.token },
      );
      break;
    } catch (error) {
      lastError = error;
      if (error.status === 409 && attempt < 2) {
        await delay(1600);
        if (state.running !== run) return;
        continue;
      }
      break;
    }
  }
  if (state.running !== run) return;

  if (!data) {
    failRun(
      "The report could not be pulled.",
      lastError?.message ||
        "Apify finished the run but the dataset could not be read. Open Apify Console to inspect the run.",
    );
    return;
  }

  state.importDesk = null;
  state.savedReport = null;
  state.results = {
    ...data,
    requested: run.target,
    mode: "live",
    runStatus: data.runStatus || apiRun.status,
    cost: run.cost,
  };
  hydrateOutreach(state.results.leads || [], { reportId: null, useLedger: false });
  state.results.summary = {
    ...(state.results.summary || summarize(state.results.leads || [])),
    outreach: outreachCounts(state.results.leads || []),
  };
  state.filters = normalizeReportFilters({});
  state.running = null;
  state.progressError = null;
  clearActiveRun();
  stopPolling();
  setView("report", { history: "push", scroll: true });
  toast(
    partial
      ? `Run ${String(apiRun.status).toLowerCase()} — showing ${pluralize(data.total, "recovered lead")}.`
      : `Report ready: ${pluralize(data.total, "lead")}.`,
    partial ? "error" : "success",
  );
}

async function pollRun(run) {
  if (state.running !== run || run.polling) return;
  run.polling = true;
  try {
    const data = await apiFetch(`/api/runs/${encodeURIComponent(run.runId)}`, {
      token: run.token,
    });
    if (state.running !== run) return;
    run.pollFailures = 0;
    const apiRun = data.run || {};
    applyRunStatus(run, apiRun);
    emit();

    if (isTerminal(apiRun.status)) {
      run.finishedAt = run.finishedAt || Date.now();
      const count = Number(apiRun.itemCount) || run.itemCount || 0;
      if (count > 0 || apiRun.status === "SUCCEEDED") {
        await finishRun(run, apiRun, { partial: apiRun.status !== "SUCCEEDED" });
      } else {
        const title =
          apiRun.status === "ABORTED"
            ? "The scan was aborted."
            : apiRun.status === "TIMED-OUT"
              ? "The scan timed out."
              : "The scan failed before returning places.";
        failRun(
          title,
          apiRun.statusMessage ||
            "Apify did not return any places. Try a broader niche or a larger location, then run again.",
        );
      }
      return;
    }

    pollTimer = window.setTimeout(() => pollRun(run), 2600);
  } catch (error) {
    if (state.running !== run) return;
    if (error.status === 404) {
      failRun(
        "That scan can't be found.",
        "Apify has no record of this run — it may have been deleted or belong to a different account. Start a fresh scan.",
      );
      return;
    }
    if (error.status === 401 || error.status === 403) {
      state.key.account = null;
      state.key.status = "invalid";
      failRun(
        "Apify rejected the key.",
        "Your saved Apify key stopped working. Replace it in the key dialog, then start a new scan.",
      );
      return;
    }
    run.pollFailures += 1;
    if (run.pollFailures >= 4) {
      failRun(
        "Lost contact with the run.",
        `${error.message} The scan may still be running in Apify — open Apify Console to check before starting another.`,
      );
      return;
    }
    emit();
    pollTimer = window.setTimeout(() => pollRun(run), 2600);
  } finally {
    run.polling = false;
  }
}

async function startScan(briefInput) {
  if (state.running) return;
  const brief = briefInput || validateBrief();
  if (!brief) return;

  if (!state.key.token || state.key.status === "invalid") {
    state.pendingBrief = brief;
    openKeyDialog();
    return;
  }

  const cost = estimateForBrief(
    {
      ...state.brief,
      ...brief,
      includeContacts: brief.includeContacts,
    },
    state.config,
  );
  const run = {
    token: state.key.token,
    brief,
    startedAt: Date.now(),
    finishedAt: null,
    runId: null,
    target: brief.maxResults,
    cap: cost.cap,
    cost: null,
    status: "SUBMITTING",
    itemCount: 0,
    consoleUrl: null,
    polling: false,
    pollFailures: 0,
    lastPercent: 3,
  };

  state.running = run;
  state.progressError = null;
  state.results = null;
  state.savedReport = null;
  state.importDesk = null;
  state.key.error = "";
  setView("progress", { history: "push", scroll: true });

  try {
    const data = await apiFetch("/api/runs", {
      method: "POST",
      body: brief,
      token: run.token,
    });
    if (state.running !== run) return;
    run.runId = data.run?.runId || null;
    if (!run.runId) throw new Error("Apify accepted the request without returning a run ID.");
    run.cost = data.cost || data.run?.cost || null;
    if (data.run?.targetCount) run.target = data.run.targetCount;
    if (run.cost?.safetyCapUsd) run.cap = run.cost.safetyCapUsd;
    if (data.run?.consoleUrl) run.consoleUrl = data.run.consoleUrl;
    applyRunStatus(run, data.run || {});
    saveActiveRun(run);
    emit();
    pollTimer = window.setTimeout(() => pollRun(run), 800);
  } catch (error) {
    if (state.running !== run) return;
    stopPolling();
    if (error.status === 400) {
      state.running = null;
      setView("setup", { history: "replace", scroll: true });
      toast(error.message, "error");
      return;
    }
    if (error.status === 401) {
      state.running = null;
      state.key.account = null;
      state.key.status = "invalid";
      setView("setup", { history: "replace", scroll: true });
      openKeyDialog();
      state.key.error = error.message;
      emit();
      return;
    }
    failRun(
      "The scan could not start.",
      `${error.message} Return to the brief and try again, or check your Apify account.`,
    );
  }
}

async function resumeActiveRun() {
  if (state.running || !state.key.token) return false;
  const raw = readActiveRunRaw();
  const record = parseActiveRun(raw);
  if (!record || !isActiveRunFresh(record)) {
    if (raw) clearActiveRun();
    return false;
  }
  const run = {
    token: state.key.token,
    brief: record.brief,
    startedAt: record.startedAt,
    finishedAt: null,
    runId: record.runId,
    target: record.target,
    cap: record.cap,
    cost: null,
    status: "RUNNING",
    itemCount: 0,
    consoleUrl: record.consoleUrl || null,
    polling: false,
    pollFailures: 0,
    lastPercent: 3,
  };
  state.running = run;
  state.results = null;
  state.savedReport = null;
  state.progressError = null;
  if (state.view === "dashboard" || state.view === "library" || state.view === "setup") {
    setView("progress", { history: "replace", scroll: false });
  } else {
    emit();
  }
  pollTimer = window.setTimeout(() => pollRun(run), 400);
  return true;
}

async function abortRun() {
  const run = state.running;
  if (!run?.runId) return;
  const confirmed = window.confirm(
    "Abort this scan? Apify may still charge for work completed before the abort.",
  );
  if (!confirmed) return;
  try {
    const data = await apiFetch(`/api/runs/${encodeURIComponent(run.runId)}/abort`, {
      method: "POST",
      token: run.token,
    });
    if (data.run) applyRunStatus(run, data.run);
    emit();
    toast("Abort signal sent to Apify.", "info");
  } catch (error) {
    toast(error.message, "error");
  }
}

function returnToBrief() {
  setView("setup", { history: "push", scroll: false });
}

function retryScan() {
  state.progressError = null;
  setView("setup", { history: "replace", scroll: true });
}

/* ---------------- report ---------------- */

function setFilter(patch) {
  const next = { ...state.filters, ...patch };
  if (!("page" in patch)) next.page = 1;
  state.filters = normalizeReportFilters(next);
  emit();
}

function resetFilters() {
  state.filters = normalizeReportFilters({});
  emit();
}

function openLead(leadId) {
  const lead = (state.results?.leads || []).find((entry) => entry.id === leadId);
  if (!lead) return;
  state.drawerLeadId = lead.id;
  state.drawerNoteDraft = lead.outreachNote || "";
  emit();
}

function closeLead() {
  state.drawerLeadId = null;
  state.drawerNoteDraft = null;
  emit();
}

function setDrawerNote(value) {
  state.drawerNoteDraft = String(value || "").slice(0, OUTREACH_NOTE_LIMIT);
  emit();
}

function saveDrawerNote() {
  const lead = drawerLead();
  if (!lead) return false;
  const changed = saveLeadNote(lead, state.drawerNoteDraft || "");
  state.drawerNoteDraft = lead.outreachNote || "";
  emit();
  return Boolean(changed);
}

function setLeadStatus(leadId, status, { announce = true } = {}) {
  const lead = (state.results?.leads || []).find((entry) => entry.id === leadId);
  return setOutreachStatus(lead, status, { announce });
}

function exportCurrent(format) {
  const results = state.results;
  if (!results?.leads?.length) {
    toast("There are no leads to export yet.", "error");
    return;
  }
  const name = state.savedReport?.name || suggestedReportName(results);
  downloadLeads(results.leads, format, {
    name,
    query: results.query,
    summary: results.summary,
    runId: results.runId,
    reportName: state.savedReport?.name,
  });
  toast(`${format.toUpperCase()} exported.`, "success");
}

/* ---------------- save report ---------------- */

function openSaveDialog() {
  if (!state.results?.leads?.length) {
    toast("This report has no leads to save.", "error");
    return;
  }
  if (!state.auth.user) {
    goToSignIn({ notice: "Sign in to save this report to your library." });
    return;
  }
  state.dialogs.save = true;
  emit();
}

function closeSaveDialog() {
  state.dialogs.save = false;
  emit();
}

async function saveReport({ name, notes } = {}) {
  const sb = supabase();
  const user = state.auth.user;
  const leads = state.results?.leads || [];
  if (!sb || !user?.id || !leads.length) {
    return { ok: false, error: "Sign in again, then reopen this report to save it." };
  }
  const title = String(name || "").trim();
  if (!title) return { ok: false, error: "Give this report a name first." };
  if (title.length > 120) return { ok: false, error: "Keep the report name under 120 characters." };

  const results = state.results;
  const previousSavedReport = state.savedReport;
  const cleanNotes = String(notes || "").trim();
  const summary = {
    ...(results.summary || summarize(leads)),
    outreach: outreachCounts(leads),
    notes: cleanNotes || null,
  };
  const savedId = results.savedReportId;
  const niche = results.query?.niche || results.niche || null;
  const location = results.query?.location || results.location || null;

  try {
    if (savedId) {
      const updated = await sb.update(
        "lead_reports",
        { id: `eq.${savedId}` },
        { name: title, niche, location, lead_count: leads.length, summary },
      );
      const row = Array.isArray(updated) ? updated[0] : updated;
      if (state.results === results) {
        state.savedReport = {
          id: savedId,
          name: title,
          notes: cleanNotes,
          createdAt: previousSavedReport?.createdAt || row?.created_at || new Date().toISOString(),
          updatedAt: row?.updated_at || new Date().toISOString(),
        };
        state.results.summary = summary;
      }
      toast(`Updated "${title}".`, "success");
    } else {
      const source = results.mode === "import" ? "import" : "scan";
      const inserted = await sb.insert("lead_reports", {
        user_id: user.id,
        name: title,
        niche,
        location,
        source,
        run_id: results.runId || null,
        lead_count: leads.length,
        summary,
      });
      const report = Array.isArray(inserted) ? inserted[0] : inserted;
      if (!report?.id) throw new Error("Supabase did not return the saved report.");

      try {
        await insertReportLeads(sb, report.id, user.id, leads);
      } catch (error) {
        try {
          await sb.remove("lead_reports", { id: `eq.${report.id}` });
        } catch (cleanupError) {
          console.warn("[lead-atlas] Partial report rollback failed.", cleanupError);
          throw new Error(
            `The report could not be fully saved and its partial row could not be removed. Delete it from your library, then save again.${error?.message ? ` (${error.message})` : ""}`,
          );
        }
        throw error;
      }
      if (state.results === results) {
        state.results.savedReportId = report.id;
        state.savedReport = {
          id: report.id,
          name: title,
          notes: cleanNotes,
          createdAt: report.created_at,
          updatedAt: report.updated_at || report.created_at,
        };
        state.results.summary = summary;
        // The leads now have saved rows; hydrate their sync metadata.
        for (const lead of leads) {
          lead.outreachSource = "saved";
          lead.outreachSyncState = "saved";
        }
      }
      toast(`Saved "${title}" — ${pluralize(leads.length, "lead")} in your library.`, "success");
    }

    state.dialogs.save = false;
    emit();
    await loadLibrary({ force: true });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: friendlySupabaseError(error) };
  }
}

/* ---------------- import ---------------- */

async function importFile(file) {
  if (!file) return;
  if (state.importDesk?.status === "reading") return;
  if (state.running) {
    state.importDesk = {
      status: "error",
      error: "A scan is still running. Stop it or wait for it to finish before importing a file.",
      fileName: file.name || null,
    };
    toast(state.importDesk.error, "error");
    emit();
    return;
  }

  const fileName = String(file.name || "lead file");
  state.importDesk = { status: "reading", error: null, fileName };
  emit();

  try {
    if (file.size > IMPORT_LIMITS.maxBytes) {
      throw new Error(
        `That file is ${Math.round(file.size / 1024)} KB. The import limit is ${Math.round(
          IMPORT_LIMITS.maxBytes / 1024,
        )} KB.`,
      );
    }
    const source = await file.text();
    const parsed = parseImportContent({ name: fileName, text: source });
    const leads = parsed.leads;
    const importedAt = new Date().toISOString();
    const sourceName = parsed.sourceName || fileName || "Imported leads";

    hydrateOutreach(leads, { reportId: null, useLedger: false });
    state.savedReport = null;
    state.results = {
      mode: "import",
      savedReportId: null,
      leads,
      summary: summarize(leads),
      query: parsed.query,
      sourceName,
      format: parsed.format,
      importedAt,
      fetchedAt: importedAt,
      rowsRead: parsed.rowsRead,
      skippedRows: parsed.skippedRows,
      duplicateCount: parsed.duplicateCount,
      unnamedCount: parsed.unnamedCount,
      warnings: parsed.warnings,
      mappedFields: parsed.mappedFields,
      extraFieldNames: parsed.extraFieldNames,
      runId: null,
      datasetId: null,
      requested: null,
      runStatus: null,
    };
    state.filters = normalizeReportFilters({});
    state.importDesk = { status: "loaded", error: null, fileName: sourceName };
    state.progressError = null;
    setView("report", { history: "push", scroll: true });

    const notes = [];
    if (parsed.duplicateCount) notes.push(`${pluralize(parsed.duplicateCount, "duplicate")} merged`);
    if (parsed.skippedRows) notes.push(`${pluralize(parsed.skippedRows, "row")} skipped`);
    const outreach = outreachCounts(leads);
    if (outreach.marked) notes.push(`${pluralize(outreach.marked, "outreach mark")} restored`);
    toast(
      `Imported ${pluralize(leads.length, "lead")} from ${sourceName}${
        notes.length ? ` — ${notes.join(" · ")}` : ""
      }.`,
      "success",
    );
  } catch (error) {
    state.importDesk = {
      status: "error",
      error: error?.message || "That file could not be read.",
      fileName,
    };
    toast(state.importDesk.error, "error");
    emit();
  }
}

function clearImportDesk() {
  state.importDesk = null;
  emit();
}

/* ---------------- scripts ---------------- */

function adoptScriptStore(store) {
  state.scripts.store = serializeScriptStore(store);
  state.scripts.selectedId = activeScript(state.scripts.store)?.id || null;
  emit();
}

function readScriptsCache(userId) {
  return readScriptCache(userId);
}

async function loadAccountScripts() {
  const sb = supabase();
  const user = state.auth.user;
  if (!sb || !user?.id) return;

  const cacheKey = scriptCacheKey(user.id);
  const cache = readScriptsCache(user.id);
  const legacy = readScriptsCache(null);
  const dirty = hasPendingScripts(user.id);
  state.scripts.cloudLoaded = false;

  let row = null;
  let schemaMissing = false;
  try {
    row = await sb.select(
      "script_libraries",
      { user_id: `eq.${user.id}`, select: "active_id,scripts,updated_at", limit: 1 },
      { single: true },
    );
  } catch (error) {
    schemaMissing = isMissingScriptTableError(error);
    state.scripts.cloudState = schemaMissing ? "missing" : "error";
    const fallback = cache.present ? cache.store : legacy.store;
    adoptScriptStore(fallback);
    writeScriptCache(user.id, fallback);
    if (schemaMissing) {
      toast(
        "Call-script sync needs the Supabase schema. Run supabase/schema.sql in the SQL Editor, then reload. Scripts still work in this browser.",
        "error",
        { duration: 9000 },
      );
    }
    emit();
    return;
  }

  let store;
  let needsUpload = false;
  let migratedLegacy = false;

  if (row) {
    const cloudStore = scriptStoreFromRow(row) || emptyScriptStore();
    if (dirty && cache.present) {
      store = cache.store;
      needsUpload = true;
    } else {
      store = cloudStore;
      clearScriptsDirty(user.id);
    }
    state.scripts.cloudState = "saved";
  } else if (cache.present) {
    store = cache.store;
    needsUpload = true;
    state.scripts.cloudState = "saving";
  } else if (legacy.present && legacy.store.scripts.length) {
    store = legacy.store;
    needsUpload = true;
    migratedLegacy = true;
    state.scripts.cloudState = "saving";
  } else {
    store = emptyScriptStore();
    state.scripts.cloudState = "idle";
  }

  adoptScriptStore(store);
  writeScriptCache(user.id, store);
  state.scripts.cloudLoaded = true;
  emit();

  if (needsUpload) {
    const saved = await saveScriptsToAccount({ announceError: true });
    if (saved && migratedLegacy) {
      toast("Your call scripts are now saved to this account.", "success", { duration: 5000 });
    }
  }
}

async function saveScriptsToAccount({ announceError = true } = {}) {
  const sb = supabase();
  const user = state.auth.user;
  if (!sb || !user?.id) return false;

  window.clearTimeout(scriptCloudTimer);
  scriptCloudTimer = null;
  state.scripts.cloudState = "saving";
  emit();

  const payload = scriptLibraryRow(state.scripts.store);
  const signature = JSON.stringify(payload);
  try {
    const updated = await sb.update(
      "script_libraries",
      { user_id: `eq.${user.id}` },
      { active_id: payload.active_id, scripts: payload.scripts },
      { returning: true },
    );
    if (!Array.isArray(updated) || updated.length === 0) {
      try {
        await sb.insert(
          "script_libraries",
          { user_id: user.id, active_id: payload.active_id, scripts: payload.scripts },
          { returning: false },
        );
      } catch (insertError) {
        const duplicate =
          String(insertError?.code || "") === "23505" ||
          /duplicate key|already exists/i.test(String(insertError?.message || ""));
        if (!duplicate) throw insertError;
        await sb.update(
          "script_libraries",
          { user_id: `eq.${user.id}` },
          { active_id: payload.active_id, scripts: payload.scripts },
          { returning: false },
        );
      }
    }
    if (JSON.stringify(scriptLibraryRow(state.scripts.store)) !== signature) {
      state.scripts.cloudState = "saving";
      emit();
      scheduleScriptsCloudSave();
      return true;
    }
    clearScriptsDirty(user.id);
    state.scripts.cloudState = "saved";
    state.scripts.cloudSavedAt = new Date().toISOString();
    emit();
    return true;
  } catch (error) {
    state.scripts.cloudState = "error";
    emit();
    console.warn("[lead-atlas] Call scripts could not be saved to the account.", error);
    if (announceError) {
      toast(
        `Scripts are saved in this browser but not synced to your account. ${friendlySupabaseError(error)}`,
        "error",
        { duration: 9000 },
      );
    }
    return false;
  }
}

function scheduleScriptsCloudSave() {
  if (!state.auth.user?.id) return;
  window.clearTimeout(scriptCloudTimer);
  state.scripts.cloudState = "saving";
  emit();
  scriptCloudTimer = window.setTimeout(() => {
    scriptCloudTimer = null;
    saveScriptsToAccount();
  }, 900);
}

function writeScripts() {
  const userId = state.auth.user?.id;
  writeScriptCache(userId, state.scripts.store);
  if (userId) markScriptsDirty(userId);
  state.scripts.savedAt = new Date().toISOString();
  state.scripts.saveState = "saved";
  emit();
  scheduleScriptsCloudSave();
}

function scheduleScriptSave() {
  window.clearTimeout(scriptSaveTimer);
  state.scripts.saveState = "saving";
  emit();
  scriptSaveTimer = window.setTimeout(() => {
    scriptSaveTimer = null;
    writeScripts();
  }, 450);
}

function createNewScript({ starter = false } = {}) {
  if (state.scripts.store.scripts.length >= SCRIPT_LIMITS.maxScripts) {
    toast(
      `You can keep up to ${formatNumber(SCRIPT_LIMITS.maxScripts)} scripts. Delete one before adding another.`,
      "error",
      { duration: 6000 },
    );
    return null;
  }
  if (scriptSaveTimer) writeScripts();
  const created = createScript({
    title: starter ? "Starter call script" : "Untitled script",
    body: starter ? STARTER_SCRIPT_BODY : "",
  });
  state.scripts.store = upsertScript(state.scripts.store, created);
  state.scripts.store = setActiveScript(state.scripts.store, created.id);
  state.scripts.selectedId = created.id;
  state.scripts.search = "";
  writeScripts();
  if (starter) toast("Sample script added. Make the words your own.", "success");
  return created;
}

function selectScriptById(id) {
  if (!findScript(state.scripts.store, id)) return;
  state.scripts.selectedId = id;
  emit();
}

function updateScriptById(id, patch) {
  const script = findScript(state.scripts.store, id);
  if (!script) return;
  const next = {
    ...script,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  state.scripts.store = upsertScript(state.scripts.store, next);
  scheduleScriptSave();
}

function deleteScriptById(id) {
  const script = findScript(state.scripts.store, id);
  if (!script) return;
  const confirmed = window.confirm(`Delete the script "${script.title}"? This cannot be undone.`);
  if (!confirmed) return;
  state.scripts.store = removeScript(state.scripts.store, id);
  if (state.scripts.selectedId === id) {
    state.scripts.selectedId = activeScript(state.scripts.store)?.id || null;
  }
  writeScripts();
  toast("Script deleted.", "success");
}

function makeDefaultScript(id) {
  state.scripts.store = setActiveScript(state.scripts.store, id);
  writeScripts();
  toast("This script now opens by default.", "success");
}

function setScriptSearch(value) {
  state.scripts.search = String(value || "");
  emit();
}

async function importScriptsFile(file) {
  if (!file) return;
  if (file.size > SCRIPT_LIMITS.importBytes) {
    toast(
      `That file is too large. Keep script imports under ${Math.round(
        SCRIPT_LIMITS.importBytes / (1024 * 1024),
      )} MB.`,
      "error",
      { duration: 6000 },
    );
    return;
  }
  try {
    const source = await file.text();
    const imported = importScriptsContent({ name: file.name, text: source });
    const merged = mergeScriptStores(state.scripts.store, imported.store);
    state.scripts.store = merged.store;
    state.scripts.selectedId = activeScript(merged.store)?.id || state.scripts.selectedId;
    writeScripts();
    const parts = [];
    if (merged.added) parts.push(`${pluralize(merged.added, "script")} added`);
    if (merged.updated) parts.push(`${pluralize(merged.updated, "script")} updated`);
    if (merged.skipped) parts.push(`${pluralize(merged.skipped, "duplicate")} skipped`);
    toast(parts.length ? `Imported scripts — ${parts.join(", ")}.` : "No scripts were imported.", "success");
  } catch (error) {
    toast(error?.message || "That script file could not be read.", "error");
  }
}

function exportScripts() {
  const payload = exportScriptsPayload(state.scripts.store);
  const text = JSON.stringify(payload, null, 2);
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `lead-atlas-scripts-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast("Script library exported.", "success");
}

/* ---------------- call sheet + call mode ---------------- */

function openCallSheet(leadId) {
  const lead = (state.results?.leads || []).find((entry) => entry.id === leadId);
  if (!lead) return;
  state.callSheet = {
    leadId,
    scriptId: callSheetScript()?.id || null,
  };
  state.dialogs.callSheet = true;
  emit();
}

function closeCallSheet() {
  state.dialogs.callSheet = false;
  emit();
}

function setCallSheetScript(id) {
  state.callSheet.scriptId = id;
  emit();
}

function startCallMode({ leadId = "", includeBlocked = false } = {}) {
  const plan = planCallSession(filteredLeads(), { leadId, includeBlocked });
  if (!plan.ids.length) {
    toast("No leads are available for a call session with the current filters.", "error");
    return;
  }
  const script = callSheetScript() || defaultScript();
  const lead = (state.results?.leads || []).find((entry) => entry.id === plan.ids[plan.startIndex]);
  state.callMode = {
    open: true,
    queue: plan.ids,
    index: plan.startIndex,
    scriptId: script?.id || null,
    includeBlocked,
    complete: false,
    note: lead?.outreachNote || "",
    noteDirty: false,
    noteState: "Saved",
  };
  state.dialogs.callSheet = false;
  emit();
}

function closeCallMode({ silent = false } = {}) {
  if (state.callMode.noteDirty) saveCallModeNote({ silent: true });
  state.callMode = initialCallMode();
  emit();
  if (!silent) window.scrollTo({ top: 0, behavior: "auto" });
}

function syncCallModeLead() {
  const lead = callModeLead();
  state.callMode.note = lead?.outreachNote || "";
  state.callMode.noteDirty = false;
  state.callMode.noteState = "Saved";
  emit();
}

function advanceCallMode(direction) {
  if (!state.callMode.open) return;
  if (state.callMode.noteDirty) saveCallModeNote({ silent: true });
  const step = stepCallQueue(state.callMode.index, state.callMode.queue.length, direction);
  if (direction > 0 && step.done) {
    state.callMode.complete = true;
    state.callMode.note = "";
    state.callMode.noteDirty = false;
    emit();
    return;
  }
  if (!step.moved) return;
  state.callMode.index = step.index;
  state.callMode.complete = false;
  syncCallModeLead();
}

function setCallModeScript(id) {
  if (!findScript(state.scripts.store, id)) return;
  state.callMode.scriptId = id;
  emit();
}

function setCallModeNote(value) {
  state.callMode.note = String(value || "").slice(0, OUTREACH_NOTE_LIMIT);
  state.callMode.noteDirty = true;
  state.callMode.noteState = "Unsaved";
  emit();
}

function saveCallModeNote({ silent = false } = {}) {
  const lead = callModeLead();
  if (!lead) return false;
  const savedAt = writeOutreachNote(lead, state.callMode.note);
  state.callMode.noteDirty = false;
  state.callMode.noteState = savedAt ? "Saved" : "Saved";
  emit();
  if (!silent && savedAt) toast("Outreach note saved.", "success", { duration: 2200 });
  return Boolean(savedAt);
}

function addCallModePreset(presetId) {
  const preset = CALL_NOTE_PRESETS.find((entry) => entry.id === presetId);
  if (!preset) return;
  const result = appendCallNote(state.callMode.note, preset.text, OUTREACH_NOTE_LIMIT);
  if (result.added) {
    state.callMode.note = result.note;
    state.callMode.noteDirty = true;
    state.callMode.noteState = "Unsaved";
    emit();
    return;
  }
  state.callMode.noteState = result.reason === "duplicate" ? "Already in the note" : "Note is full";
  emit();
}

function applyCallModeStatus(status, { advance = false } = {}) {
  const lead = callModeLead();
  if (!lead) return;
  setOutreachStatus(lead, status, {
    note: state.callMode.note,
    announce: false,
  });
  state.callMode.noteDirty = false;
  state.callMode.noteState = "Saved";
  if (advance) advanceCallMode(1);
  else emit();
}

function callModePrimary() {
  const lead = callModeLead();
  if (!lead) return;
  const status = normalizeOutreachStatus(lead.outreachStatus) || OUTREACH.TODO;
  if (status === OUTREACH.TODO) {
    applyCallModeStatus(OUTREACH.CONTACTED, { advance: true });
    return;
  }
  advanceCallMode(1);
}

function restartCallMode() {
  startCallMode({ includeBlocked: state.callMode.includeBlocked });
}

function handleCallModeShortcut(event) {
  if (!state.callMode.open) return;
  if (event.defaultPrevented || event.isComposing) return;
  const target = event.target instanceof Element ? event.target : null;
  const typing = Boolean(
    target?.closest('input, textarea, select, [contenteditable="true"]'),
  );
  if (typing || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;

  const key = event.key;
  let action = "";
  if (key === "j" || key === "ArrowRight") action = CALL_ACTIONS.NEXT;
  else if (key === "k" || key === "ArrowLeft") action = CALL_ACTIONS.PREVIOUS;
  else if (key === "c") action = OUTREACH.CONTACTED;
  else if (key === "f") action = OUTREACH.FOLLOW_UP;
  else if (key === "x") action = OUTREACH.DO_NOT_CONTACT;
  else if (key === "u") action = OUTREACH.TODO;
  else if (key === "n") action = CALL_ACTIONS.NOTE;
  else if (key === "Escape") {
    event.preventDefault();
    closeCallMode();
    return;
  }
  if (!action) return;
  if (state.callMode.complete && action !== CALL_ACTIONS.PREVIOUS) return;
  event.preventDefault();

  if (action === CALL_ACTIONS.NOTE) {
    document.querySelector("[data-call-note]")?.focus();
    return;
  }
  if (action === CALL_ACTIONS.NEXT) {
    advanceCallMode(1);
    return;
  }
  if (action === CALL_ACTIONS.PREVIOUS) {
    advanceCallMode(-1);
    return;
  }
  applyCallModeStatus(action, {
    advance:
      action === OUTREACH.CONTACTED ||
      action === OUTREACH.FOLLOW_UP ||
      action === OUTREACH.DO_NOT_CONTACT,
  });
}

/* ---------------- account ---------------- */

async function signOutUser() {
  if (state.running) {
    const confirmed = window.confirm(
      "A scan is still running. Sign out anyway? It will keep running on Apify and you can reconnect after signing in.",
    );
    if (!confirmed) return;
  }
  const sb = supabase();
  const userId = state.auth.user?.id;
  if (scriptSaveTimer) writeScripts();
  if (state.auth.user && (scriptCloudTimer || hasPendingScripts(state.auth.user.id))) {
    await saveScriptsToAccount({ announceError: false });
  }
  if (state.outreach.queue.length) {
    await flushOutreachQueue().catch(() => {});
  }
  try {
    await sb?.signOut();
  } catch (error) {
    console.warn("[lead-atlas] Sign out failed.", error);
  }
  clearDashboardCache(userId);
  clearOutreachStorage(userId);
  clearStoredToken();
  state.auth.user = null;
  state.auth.profile = null;
  clearLocalToken();
  state.key.status = "empty";
  resetScripts();
  resetLibrary();
  resetOutreach();
  state.savedReport = null;
  state.results = null;
  state.importDesk = null;
  state.filters = normalizeReportFilters({});
  emit();
  leaveWorkspace({ signedOut: true });
}

function toggleAccountMenu() {
  state.dialogs.account = !state.dialogs.account;
  emit();
}

function closeAccountMenu() {
  state.dialogs.account = false;
  emit();
}

/* ---------------- updates ---------------- */

async function checkForUpdates() {
  if (state.running || state.update.applying) return null;
  try {
    const status = await apiFetch("/api/version", { token: null });
    if (status?.enabled) {
      state.update.info = status;
      state.update.available = Boolean(status.updateAvailable);
    } else {
      state.update.info = null;
      state.update.available = false;
    }
    emit();
    return status;
  } catch (error) {
    console.warn("[lead-atlas] Update check skipped:", error?.message || error);
    return null;
  }
}

async function waitForRestart() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await delay(1200);
    try {
      const status = await apiFetch("/api/version", { token: null });
      if (status) return true;
    } catch {
      /* the server is still restarting */
    }
  }
  return false;
}

async function applyUpdate() {
  const update = state.update;
  if (!update.available || update.applying || state.running) return;
  update.applying = true;
  update.mode = "applying";
  emit();
  try {
    const result = await apiFetch("/api/update", { method: "POST", token: null, body: {} });
    const nextShort = result?.short || update.info?.latest?.short || "";
    if (result?.restarting) {
      update.mode = "restarting";
      emit();
      toast("Update applied — restarting the local server.", "info");
      const confirmed = await waitForRestart();
      if (confirmed) setSessionValue("leadAtlas.updatedTo.v1", nextShort);
      window.location.reload();
      return;
    }
    toast("Update applied. Restart the local server once to load the new build.", "success", {
      duration: 9000,
    });
    update.applying = false;
    update.mode = "idle";
    update.available = false;
    emit();
    checkForUpdates();
  } catch (error) {
    toast(error?.message || "The update could not be applied.", "error");
    update.applying = false;
    update.mode = "idle";
    emit();
    checkForUpdates();
  }
}

/* ---------------- exports ---------------- */

export const workspace = {
  init: initWorkspace,
  destroy: destroyWorkspace,
  toast,
  dismissToast: removeToast,
  setView,
  setBrief,
  estimate: estimateForBrief,
  startScan,
  abortRun,
  retryScan,
  returnToBrief,
  loadLibrary,
  openSavedReport,
  deleteSavedReport,
  exportSavedReport,
  setLibrarySearch,
  setLibrarySource,
  setFilter,
  resetFilters,
  openLead,
  closeLead,
  setDrawerNote,
  saveDrawerNote,
  setLeadStatus,
  markLeadCalled,
  saveLeadNote,
  exportCurrent,
  openSaveDialog,
  closeSaveDialog,
  saveReport,
  importFile,
  clearImportDesk,
  createNewScript,
  selectScript: selectScriptById,
  updateScript: updateScriptById,
  deleteScript: deleteScriptById,
  makeDefaultScript,
  setScriptSearch,
  importScriptsFile,
  exportScripts,
  openCallSheet,
  closeCallSheet,
  setCallSheetScript,
  startCallMode,
  closeCallMode,
  advanceCallMode,
  callModePrimary,
  restartCallMode,
  setCallModeScript,
  setCallModeNote,
  saveCallModeNote,
  addCallModePreset,
  applyCallModeStatus,
  handleCallModeShortcut,
  openKeyDialog,
  closeKeyDialog,
  submitKey,
  forgetKey,
  validateStoredKey,
  toggleAccountMenu,
  closeAccountMenu,
  signOutUser,
  checkForUpdates,
  applyUpdate,
  goToSignIn,
};

export const format = {
  money,
  number: formatNumber,
  pluralize,
  relative: formatRelative,
  phoneHref,
  safeUrl,
  shortRunId,
};

export { OUTREACH, OUTREACH_NOTE_LIMIT, REPORT_SORTS, CALL_ACTIONS, CALL_NOTE_PRESETS, SCRIPT_LIMITS, scriptExcerpt, outreachStatusLabel, reportOutreach, reportSourceLabel, reportLeadCount, state };
