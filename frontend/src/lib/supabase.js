import "../../../public/supabase-client.js";

export function supabase() {
  return window.LeadAtlasSupabase || null;
}

export function configureSupabase(config) {
  const client = supabase();
  if (!client || !config) return false;
  client.configure(config);
  return Boolean(config.configured && config.url && config.anonKey && client.isConfigured());
}

export function friendlySupabaseError(error) {
  const code = String(error?.code || "").toUpperCase();
  const message = String(error?.message || "").trim();
  if (code === "NOT_CONFIGURED") {
    return "Supabase is not connected yet. Add SUPABASE_URL and SUPABASE_ANON_KEY to .env, run supabase/schema.sql, then restart.";
  }
  if (code === "AUTH_REQUIRED" || error?.status === 401) {
    return "Sign in again to read or save your library.";
  }
  if (code === "42501" || /row-level security|permission denied/i.test(message)) {
    return "Your account is not allowed to do that. Check the Supabase RLS policies and try again.";
  }
  if (code === "42P01" || code === "PGRST205") {
    return "The Supabase tables are missing. Run supabase/schema.sql in the SQL Editor, then reload.";
  }
  if (/failed to fetch|networkerror|network request failed/i.test(message)) {
    return "Could not reach Supabase. Check your connection, then try again.";
  }
  return message || "Supabase did not answer. Try again in a moment.";
}

export function friendlyAuthError(error) {
  const code = String(error?.code || "").toLowerCase();
  const message = String(error?.message || "").trim();
  const lower = message.toLowerCase();
  if (code === "invalid_credentials" || lower.includes("invalid login credentials")) {
    return "Email or password is incorrect. Try again, or use “Email me a sign-in link”.";
  }
  if (code === "email_not_confirmed" || lower.includes("email not confirmed")) {
    return "Confirm your email first — open the link Supabase sent you, then sign in.";
  }
  if (code === "user_already_exists" || lower.includes("already registered")) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (code === "over_email_send_rate_limit" || lower.includes("rate limit")) {
    return "Too many emails sent. Wait a minute, then try again.";
  }
  if (code === "weak_password" || lower.includes("password should be")) {
    return "That password is too weak. Use at least 6 characters.";
  }
  if (code === "not_configured") {
    return "Supabase is not connected yet. Add SUPABASE_URL and SUPABASE_ANON_KEY to .env, run supabase/schema.sql, then restart.";
  }
  if (code === "pkce_missing") {
    return "Open the email link in the same browser where you requested it, or request a fresh link.";
  }
  return message || "That did not work. Check your details and try again.";
}
