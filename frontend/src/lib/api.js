import {
  CONFIG_CACHE_KEY,
  parseConfigCache,
  serializeConfigCache,
} from "../../../public/boot-cache-core.js";

export const FALLBACK_CONFIG = {
  appVersion: "2.0.4",
  supabase: { configured: false, url: null, anonKey: null, projectRef: null },
  limits: { minResults: 1, maxResults: 500, defaultResults: 40 },
  minStars: [
    { value: "", label: "Any rating" },
    { value: "two", label: "2+ stars" },
    { value: "twoAndHalf", label: "2.5+ stars" },
    { value: "three", label: "3+ stars" },
    { value: "threeAndHalf", label: "3.5+ stars" },
    { value: "four", label: "4+ stars" },
    { value: "fourAndHalf", label: "4.5+ stars" },
  ],
  minReviews: [
    { value: "", label: "Any reviews" },
    { value: "10", label: "10+ reviews", selected: true },
    { value: "25", label: "25+ reviews" },
    { value: "50", label: "50+ reviews" },
    { value: "100", label: "100+ reviews" },
    { value: "250", label: "250+ reviews" },
    { value: "500", label: "500+ reviews" },
  ],
  pricing: {
    place: 0.004,
    placeDetails: 0.002,
    contacts: 0.002,
    filter: 0.001,
    start: 0.007,
    minimumRunCharge: 0.5,
    currency: "USD",
  },
};

export function readCachedConfig() {
  try {
    return parseConfigCache(window.localStorage.getItem(CONFIG_CACHE_KEY));
  } catch {
    return null;
  }
}

export function cacheConfig(config) {
  try {
    const raw = serializeConfigCache(config);
    if (raw) window.localStorage.setItem(CONFIG_CACHE_KEY, raw);
  } catch {
    /* storage may be unavailable */
  }
}

export async function loadConfig() {
  try {
    const response = await fetch("/api/config", { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Config request failed (${response.status})`);
    const config = await response.json();
    cacheConfig(config);
    return { ...FALLBACK_CONFIG, ...config };
  } catch {
    return readCachedConfig() || FALLBACK_CONFIG;
  }
}

export async function apiFetch(path, { method = "GET", body, token, signal } = {}) {
  const headers = { Accept: "application/json" };
  if (token) headers["x-apify-token"] = token;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
    signal,
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : await response.text().catch(() => "");

  if (!response.ok) {
    const error = new Error(
      payload?.error?.message || `The local server returned HTTP ${response.status}.`,
    );
    error.status = response.status;
    error.code = payload?.error?.code || "REQUEST_FAILED";
    throw error;
  }
  return payload;
}

export function friendlyApiError(error) {
  if (error?.code === "AUTH_REQUIRED") {
    return "Sign in again, then reopen this report.";
  }
  if (error?.code === "RUN_NOT_READY") {
    return "That scan is still running. Results will appear when it finishes.";
  }
  return error?.message || "That request did not go through. Try again.";
}
