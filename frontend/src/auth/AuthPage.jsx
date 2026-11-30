import { useEffect, useRef, useState } from "react";
import { Brand, Icon } from "../components/Icon.jsx";
import { loadConfig } from "../lib/api.js";
import {
  configureSupabase,
  friendlyAuthError,
  supabase,
} from "../lib/supabase.js";
import { isEmail } from "../lib/format.js";
import { STORAGE, takeSessionValue } from "../lib/storage.js";

const COPY = {
  signin: {
    kicker: "Account / Sign in",
    title: "Welcome back.",
    sub: "Sign in to open your lead library.",
    submit: "Sign in",
    passwordLabel: "Password",
    autocomplete: "current-password",
  },
  signup: {
    kicker: "Account / Create",
    title: "Build your workspace.",
    sub: "One account keeps every saved report and outreach mark in reach.",
    submit: "Create account",
    passwordLabel: "Password",
    autocomplete: "new-password",
  },
  magic: {
    kicker: "Account / Email link",
    title: "Skip the password.",
    sub: "We will email you a secure link that signs you in.",
    submit: "Email me a sign-in link",
    passwordLabel: "Password",
    autocomplete: "current-password",
  },
  forgot: {
    kicker: "Account / Recovery",
    title: "Reset your password.",
    sub: "Enter your email and we will send a recovery link.",
    submit: "Send reset link",
    passwordLabel: "Password",
    autocomplete: "current-password",
  },
  recovery: {
    kicker: "Account / New password",
    title: "Choose a new password.",
    sub: "Pick something you have not used on another site.",
    submit: "Update password",
    passwordLabel: "New password",
    autocomplete: "new-password",
  },
};

function readModeFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode");
    if (mode === "signup" || mode === "signin") return mode;
  } catch {
    /* ignore malformed URLs */
  }
  return "signin";
}

function goToApp() {
  let next = "";
  try {
    next = window.sessionStorage.getItem(STORAGE.authNext) || "";
    window.sessionStorage.removeItem(STORAGE.authNext);
  } catch {
    /* fall back to the workspace home */
  }
  if (!/^\/app\.html(?:[?#].*)?$/.test(next)) next = "/app.html";
  window.location.replace(next);
}

export default function AuthPage() {
  const [mode, setMode] = useState(readModeFromUrl);
  const [configured, setConfigured] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [version, setVersion] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const copy = COPY[mode] || COPY.signin;
  const recovery = mode === "recovery";
  const emailOnly = mode === "magic" || mode === "forgot";
  const showName = mode === "signup";
  const showEmail = !recovery;
  const showPasswordField = !emailOnly;
  const showConfirm = recovery;

  useEffect(() => {
    document.body.classList.add("is-auth");
    document.body.classList.remove("is-landing");
    return () => document.body.classList.remove("is-auth");
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const config = await loadConfig();
      if (cancelled) return;
      const client = supabase();
      const ready = configureSupabase(config.supabase);
      setConfigured(ready);
      setVersion(config.appVersion || "");
      if (!ready || !client) {
        setConfigured(false);
        return;
      }

      const redirect = await client.handleRedirect();
      if (cancelled) return;
      if (redirect?.error) {
        setError(friendlyAuthError({ message: redirect.error }));
      }
      if (redirect?.type === "recovery") {
        setMode("recovery");
        setNotice("Choose a new password to finish resetting your account.");
        return;
      }
      if (redirect?.session || redirect?.type) {
        goToApp();
        return;
      }

      const session = await client.getSession();
      if (session?.access_token) {
        goToApp();
        return;
      }

      const storedNotice = takeSessionValue(STORAGE.authNotice);
      if (storedNotice) setNotice(storedNotice);
      const target = readModeFromUrl() === "signup" ? emailRef.current : emailRef.current;
      window.setTimeout(() => target?.focus({ preventScroll: true }), 80);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setError("");
    setNotice("");
    setForm((value) => ({ ...value, password: "", confirm: "" }));
    window.setTimeout(() => {
      const target = recovery ? passwordRef.current : emailRef.current;
      target?.focus({ preventScroll: true });
    }, 60);
  }, [mode, recovery]);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    if (error) setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const client = supabase();
    if (!configured || !client) {
      setError(
        "Supabase is not connected yet. Add SUPABASE_URL and SUPABASE_ANON_KEY to .env, then restart the app.",
      );
      return;
    }

    const email = form.email.trim();
    const password = form.password;
    const confirm = form.confirm;
    const name = form.name.trim();

    if (!recovery && !isEmail(email)) {
      setError("Enter a valid email address.");
      emailRef.current?.focus();
      return;
    }
    if ((mode === "signin" || mode === "signup") && password.length < 6) {
      setError("Passwords need at least 6 characters.");
      passwordRef.current?.focus();
      return;
    }
    if (recovery) {
      if (password.length < 6) {
        setError("Choose a password with at least 6 characters.");
        passwordRef.current?.focus();
        return;
      }
      if (password !== confirm) {
        setError("The two passwords do not match.");
        return;
      }
    }

    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (mode === "signin") {
        await client.signInWithPassword({ email, password });
        goToApp();
        return;
      }
      if (mode === "signup") {
        const result = await client.signUp({ email, password, fullName: name });
        if (result.needsConfirmation) {
          setMode("signin");
          setNotice("Account created. Check your inbox for the confirmation link, then sign in.");
          setForm((value) => ({ ...value, email }));
          return;
        }
        goToApp();
        return;
      }
      if (mode === "magic") {
        await client.signInWithOtp({ email });
        setNotice("Sign-in link sent. Open it in this browser to enter your workspace.");
        return;
      }
      if (mode === "forgot") {
        await client.sendRecovery(email);
        setNotice("Recovery link sent. Open it in this browser and choose a new password.");
        return;
      }
      if (mode === "recovery") {
        await client.updatePassword(password);
        setNotice("Password updated. Opening your workspace…");
        goToApp();
        return;
      }
    } catch (submitError) {
      setError(friendlyAuthError(submitError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <Brand />
        <div className="auth-aside-copy">
          <span className="kicker">Field instrument</span>
          <h1>
            The map is
            <br />
            the easy part.
            <br />
            <em>Keep the trail.</em>
          </h1>
          <p>
            Saved reports, outreach marks, private notes and call scripts live in your own
            Supabase project. One account, one workspace, no seat fees.
          </p>
          <div className="auth-aside-meta">
            <span>
              <Icon name="shield" size={13} /> Row level security
            </span>
            <span>
              <Icon name="key" size={13} /> Your Apify key
            </span>
            <span>
              <Icon name="download" size={13} /> Export anytime
            </span>
          </div>
        </div>
        <span className="auth-aside-coords">30.2672° N / 97.7431° W</span>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <span className="kicker">{copy.kicker}</span>
          <h2>{copy.title}</h2>
          <p className="auth-sub">{copy.sub}</p>

          {mode === "signin" || mode === "signup" ? (
            <div className="auth-tabs" role="tablist" aria-label="Account mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signin"}
                className={`auth-tab ${mode === "signin" ? "is-active" : ""}`}
                onClick={() => setMode("signin")}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={`auth-tab ${mode === "signup" ? "is-active" : ""}`}
                onClick={() => setMode("signup")}
              >
                Create account
              </button>
            </div>
          ) : null}

          {configured === false ? (
            <div className="auth-note is-error" style={{ marginTop: 20 }}>
              Supabase is not connected. Add <code>SUPABASE_URL</code> and{" "}
              <code>SUPABASE_ANON_KEY</code> to <code>.env</code>, run{" "}
              <code>supabase/schema.sql</code>, then restart.
            </div>
          ) : null}

          <form className="auth-form" onSubmit={handleSubmit}>
            {showName ? (
              <div className="field">
                <label htmlFor="authName">Your name</label>
                <input
                  id="authName"
                  className="input"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Field"
                  value={form.name}
                  onChange={(event) => setField("name", event.target.value)}
                />
              </div>
            ) : null}

            {showEmail ? (
              <div className="field">
                <label htmlFor="authEmail">Email</label>
                <input
                  id="authEmail"
                  ref={emailRef}
                  className="input"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={(event) => setField("email", event.target.value)}
                  required
                />
              </div>
            ) : null}

            {showPasswordField ? (
              <div className="field">
                <label htmlFor="authPassword">{copy.passwordLabel}</label>
                <div className="auth-password">
                  <input
                    id="authPassword"
                    ref={passwordRef}
                    className="input"
                    type={showPassword ? "text" : "password"}
                    autoComplete={copy.autocomplete}
                    placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
                    value={form.password}
                    onChange={(event) => setField("password", event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="auth-show"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <Icon name={showPassword ? "eye-off" : "eye"} size={16} />
                  </button>
                </div>
              </div>
            ) : null}

            {showConfirm ? (
              <div className="field">
                <label htmlFor="authConfirm">Confirm new password</label>
                <input
                  id="authConfirm"
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat the password"
                  value={form.confirm}
                  onChange={(event) => setField("confirm", event.target.value)}
                  required
                />
              </div>
            ) : null}

            {error ? <div className="auth-note is-error">{error}</div> : null}
            {notice ? <div className="auth-note is-ok">{notice}</div> : null}

            <button className="btn btn-primary btn-lg auth-submit" type="submit" disabled={busy || configured === false}>
              {busy ? "Working…" : copy.submit}
              {!busy ? <Icon name="arrow-right" /> : null}
            </button>

            {!recovery && mode !== "forgot" ? (
              <div className="auth-links">
                <button type="button" onClick={() => setMode("forgot")}>
                  Forgot password?
                </button>
                <button type="button" onClick={() => setMode("magic")}>
                  Email me a sign-in link
                </button>
              </div>
            ) : null}
            {mode === "magic" || mode === "forgot" ? (
              <div className="auth-links">
                <button type="button" onClick={() => setMode("signin")}>
                  Back to password sign-in
                </button>
              </div>
            ) : null}
          </form>

          <div className="auth-foot">
            <span>Lead Atlas {version ? `· v${version}` : ""}</span>
            <a href="/">Back to the field notes</a>
          </div>
        </div>
      </main>
    </div>
  );
}
