import { useEffect, useState } from "react";
import { BrandMark } from "../components/Icon.jsx";
import {
  destroyWorkspace,
  initWorkspace,
  useWorkspace,
} from "./store.js";
import AppShell from "./shell/AppShell.jsx";

function BootScreen({ slow }) {
  return (
    <div className="ws-boot" role="status" aria-live="polite">
      <div className="ws-boot-mark">
        <BrandMark size={54} />
      </div>
      <span className="ws-boot-kicker mono">Lead Atlas / Workspace</span>
      <h1>Opening your desk.</h1>
      <p>
        {slow
          ? "Still reading your account — the local server may be starting up."
          : "Reading your account, library, and the latest field notes."}
      </p>
      <div className="ws-boot-line" aria-hidden="true">
        <i />
      </div>
    </div>
  );
}

function BootError({ message }) {
  return (
    <div className="ws-boot ws-boot-error" role="alert">
      <div className="ws-boot-mark is-error">
        <BrandMark size={54} />
      </div>
      <span className="ws-boot-kicker mono">Workspace / Blocked</span>
      <h1>This desk could not open.</h1>
      <p>{message || "Reload the page, or check the server terminal."}</p>
      <div className="ws-boot-actions">
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Reload the page
        </button>
        <a className="btn btn-outline" href="/">
          Back to the site
        </a>
      </div>
      <p className="ws-boot-fine">
        Local server: <code>npm start</code> · Supabase setup: <code>supabase/schema.sql</code>
      </p>
    </div>
  );
}

export default function WorkspaceApp() {
  const state = useWorkspace();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    initWorkspace();
    return () => destroyWorkspace();
  }, []);

  useEffect(() => {
    if (state.status !== "booting") {
      setSlow(false);
      return undefined;
    }
    const timer = window.setTimeout(() => setSlow(true), 4500);
    return () => window.clearTimeout(timer);
  }, [state.status]);

  if (state.status === "error") {
    return <BootError message={state.bootError} />;
  }
  if (state.status !== "ready") {
    return <BootScreen slow={slow} />;
  }
  return <AppShell />;
}
