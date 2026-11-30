import { useEffect, useState } from "react";
import { Icon } from "../../components/Icon.jsx";
import { useWorkspace, workspace } from "../store.js";
import { Field, Modal } from "../ui.jsx";

function statusCopy(key) {
  if (key.status === "connected") {
    return key.account?.username
      ? `Connected as @${key.account.username}${key.account.plan ? ` · ${key.account.plan}` : ""}`
      : "Connected to Apify";
  }
  if (key.status === "checking") return "Checking the key with Apify…";
  if (key.status === "invalid") return "Apify rejected this key. Paste a fresh token from the console.";
  if (key.status === "unverified") return "The key is saved, but Apify could not be reached to verify it.";
  return "No key connected yet.";
}

export default function KeyDialog() {
  const state = useWorkspace();
  const [token, setToken] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!state.dialogs.key) return;
    setToken("");
    setShow(false);
    setError("");
  }, [state.dialogs.key]);

  const key = state.key;

  async function submit(event) {
    event.preventDefault();
    setError("");
    const ok = await workspace.submitKey(token);
    if (ok) setToken("");
    else setError(key.error || "The key could not be validated.");
  }

  return (
    <Modal
      open={state.dialogs.key}
      onClose={() => workspace.closeKeyDialog()}
      kicker="Account / Apify"
      title="Connect your Apify key"
      className="ws-key-dialog"
      foot={
        <>
          <a
            className="text-link"
            href="https://console.apify.com/account/integrations"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open Apify Console
            <Icon name="external" size={13} />
          </a>
          <span className="mono">Stored in your Supabase profile · owner-only</span>
        </>
      }
    >
      <div className={`ws-key-status ${key.status}`.trim()}>
        <span className={`ws-key-dot ${key.status}`.trim()} aria-hidden="true" />
        <div>
          <strong>{statusCopy(key)}</strong>
          <p>
            The token is saved to your account and cached in this browser for quick boot. It never
            reaches the Lead Atlas server.
          </p>
        </div>
      </div>

      <form className="ws-key-form" onSubmit={submit}>
        <Field
          label={key.token ? "Replace the saved token" : "Apify API token"}
          htmlFor="key-token"
          hint="Find it under Account → Integrations in Apify Console."
          error={error || key.error}
        >
          <div className="ws-password-field">
            <input
              id="key-token"
              className={`input ${error || key.error ? "is-invalid" : ""}`.trim()}
              type={show ? "text" : "password"}
              value={token}
              onChange={(event) => {
                setToken(event.target.value);
                setError("");
              }}
              placeholder={key.token ? "Saved — paste a new token to replace" : "apify_api_…"}
              autoComplete="off"
              spellCheck="false"
            />
            <button
              type="button"
              className="ws-password-toggle"
              onClick={() => setShow((value) => !value)}
              aria-label={show ? "Hide token" : "Show token"}
            >
              <Icon name={show ? "eye-off" : "eye"} size={16} />
            </button>
          </div>
        </Field>

        <div className="ws-key-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={key.busy || !token.trim()}
          >
            <Icon name="key" size={16} />
            {key.busy ? "Checking…" : key.token ? "Replace and verify" : "Verify and save"}
          </button>
          {key.token ? (
            <button
              type="button"
              className="btn btn-ghost is-danger-text"
              onClick={() => {
                const ok = window.confirm(
                  "Remove the Apify key from this browser and your account? Scans will stop until you add another.",
                );
                if (ok) workspace.forgetKey();
              }}
              disabled={key.busy}
            >
              <Icon name="trash" size={15} />
              Forget key
            </button>
          ) : null}
        </div>
      </form>

      <ul className="ws-key-notes">
        <li>
          <Icon name="shield" size={15} />
          <span>
            <strong>Owner-only row.</strong> Supabase RLS means only your signed-in account can read
            or write the token.
          </span>
        </li>
        <li>
          <Icon name="wallet" size={15} />
          <span>
            <strong>Billed by Apify.</strong> Every run charges your own Apify account. The estimate
            and safety cap are shown before you start.
          </span>
        </li>
        <li>
          <Icon name="lock" size={15} />
          <span>
            <strong>Never logged.</strong> The server proxies the token to Apify per request and
            keeps no copy.
          </span>
        </li>
      </ul>
    </Modal>
  );
}
