import { useEffect, useRef, useState } from "react";
import { Brand, BrandMark, Icon } from "../../components/Icon.jsx";
import {
  VIEW_META,
  accountDisplayName,
  accountEmail,
  accountInitials,
  keyLabel,
  savedReportCount,
  useWorkspace,
  workspace,
} from "../store.js";
import { formatNumber } from "../../lib/format.js";

import Dashboard from "../views/Dashboard.jsx";
import Library from "../views/Library.jsx";
import Scan from "../views/Scan.jsx";
import Progress from "../views/Progress.jsx";
import Report from "../views/Report.jsx";
import DataDesk from "../views/DataDesk.jsx";
import Scripts from "../views/Scripts.jsx";

import LeadDrawer from "../overlays/LeadDrawer.jsx";
import KeyDialog from "../overlays/KeyDialog.jsx";
import SaveDialog from "../overlays/SaveDialog.jsx";
import CallSheet from "../overlays/CallSheet.jsx";
import CallMode from "../overlays/CallMode.jsx";
import Toasts from "../overlays/Toasts.jsx";

const NAV = [
  { view: "dashboard", label: "Dashboard", icon: "grid" },
  { view: "library", label: "Library", icon: "library", count: "reports" },
  { view: "setup", label: "New scan", icon: "radar" },
  { view: "data", label: "Data desk", icon: "database" },
  { view: "scripts", label: "Call scripts", icon: "script", count: "scripts" },
];

const VIEW_COMPONENTS = {
  dashboard: Dashboard,
  library: Library,
  setup: Scan,
  progress: Progress,
  report: Report,
  data: DataDesk,
  scripts: Scripts,
};

function navTo(view) {
  workspace.setView(view);
}

export default function AppShell() {
  const state = useWorkspace();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  const View = VIEW_COMPONENTS[state.view] || Dashboard;
  const meta = VIEW_META[state.view] || VIEW_META.dashboard;
  const scriptsCount = state.scripts.store.scripts.length;

  useEffect(() => {
    setSidebarOpen(false);
    setAccountOpen(false);
  }, [state.view]);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const onDown = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    };
    const onKey = (event) => {
      if (event.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen]);

  const update = state.update;
  const updateVersion =
    update.info?.latest?.short || update.info?.latest?.version || "";

  return (
    <div className={`ws-shell ${sidebarOpen ? "is-sidebar-open" : ""}`.trim()}>
      <a className="skip-link" href="#workspace-main">
        Skip to workspace
      </a>

      <aside className="ws-sidebar" aria-label="Workspace navigation">
        <div className="ws-sidebar-top">
          <Brand href="/" subtitle="Field intelligence" />
          <button
            type="button"
            className="ws-icon-btn ws-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="ws-sidebar-actions">
          <button
            type="button"
            className="ws-sidebar-scan"
            onClick={() => navTo("setup")}
          >
            <span className="ws-sidebar-scan-icon">
              <Icon name="radar" size={18} />
            </span>
            <span>
              <strong>New scan</strong>
              <small>Chart a fresh territory</small>
            </span>
            <Icon name="arrow-right" size={16} />
          </button>
        </div>

        <nav className="ws-nav" aria-label="Workspace">
          <span className="ws-nav-label mono">Workspace</span>
          {NAV.map((item) => {
            const active = state.view === item.view;
            const count =
              item.count === "reports"
                ? savedReportCount()
                : item.count === "scripts"
                  ? scriptsCount
                  : null;
            return (
              <button
                key={item.view}
                type="button"
                className={`ws-nav-link ${active ? "is-active" : ""}`.trim()}
                aria-current={active ? "page" : undefined}
                onClick={() => navTo(item.view)}
              >
                <Icon name={item.icon} size={17} />
                <span>{item.label}</span>
                {count !== null ? (
                  <span className="ws-nav-count">{formatNumber(count)}</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="ws-sidebar-foot">
          <button
            type="button"
            className={`ws-key-row ${state.key.status}`.trim()}
            onClick={() => workspace.openKeyDialog()}
          >
            <span className={`ws-key-dot ${state.key.status}`.trim()} aria-hidden="true" />
            <span className="ws-key-row-copy">
              <strong>{keyLabel()}</strong>
              <small>
                {state.key.status === "connected"
                  ? "Apify account linked"
                  : "Connect your Apify key"}
              </small>
            </span>
            <Icon name="key" size={15} />
          </button>

          <div className="ws-account">
            <span className="ws-avatar">{accountInitials()}</span>
            <span className="ws-account-copy">
              <strong>{accountDisplayName()}</strong>
              <small>{accountEmail() || "Signed in"}</small>
            </span>
            <button
              type="button"
              className="ws-icon-btn"
              onClick={() => workspace.signOutUser()}
              aria-label="Sign out"
              title="Sign out"
            >
              <Icon name="logout" size={16} />
            </button>
          </div>

          <div className="ws-sidebar-meta">
            <span className="mono">
              Version {state.config.appVersion || "2.1.0"}
              {updateVersion && update.available ? ` → ${updateVersion}` : ""}
            </span>
            <span className="ws-sidebar-meta-dot" aria-hidden="true" />
            <span className="mono">Local desk</span>
          </div>
        </div>
      </aside>

      <div className="ws-frame">
        <header className="ws-topbar">
          <div className="ws-topbar-left">
            <button
              type="button"
              className="ws-icon-btn ws-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              aria-expanded={sidebarOpen}
            >
              <Icon name="menu" size={20} />
            </button>
            <div className="ws-topbar-title">
              <span className="ws-topbar-kicker mono">{meta.kicker}</span>
              <strong>{meta.title}</strong>
            </div>
          </div>

          <div className="ws-topbar-right">
            {update.available || update.applying ? (
              <button
                type="button"
                className={`ws-update-chip ${update.applying ? "is-busy" : ""}`.trim()}
                onClick={() => workspace.applyUpdate()}
                disabled={update.applying}
                title={update.applying ? "Applying the update" : "Update this local build"}
              >
                <Icon name="arrow-down" size={14} />
                <strong>
                  {update.mode === "restarting"
                    ? "Restarting"
                    : update.applying
                      ? "Updating"
                      : "Update ready"}
                </strong>
                {updateVersion ? <span>{updateVersion}</span> : null}
              </button>
            ) : null}

            <button
              type="button"
              className={`ws-key-chip ${state.key.status}`.trim()}
              onClick={() => workspace.openKeyDialog()}
            >
              <span className={`ws-key-dot ${state.key.status}`.trim()} aria-hidden="true" />
              <span>{keyLabel()}</span>
            </button>

            <div className="ws-account-anchor" ref={accountRef}>
              <button
                type="button"
                className="ws-topbar-avatar"
                onClick={() => setAccountOpen((value) => !value)}
                aria-label="Account menu"
                aria-expanded={accountOpen}
                aria-haspopup="menu"
              >
                {accountInitials()}
              </button>

              {accountOpen ? (
                <div className="ws-account-menu" role="menu">
                  <div className="ws-account-menu-head">
                    <span className="ws-avatar is-lg">{accountInitials()}</span>
                    <div>
                      <strong>{accountDisplayName()}</strong>
                      <span>{accountEmail()}</span>
                    </div>
                  </div>
                  <div className="ws-account-menu-stats">
                    <div>
                      <span className="mono">Reports</span>
                      <strong>{formatNumber(savedReportCount())}</strong>
                    </div>
                    <div>
                      <span className="mono">Scripts</span>
                      <strong>{formatNumber(scriptsCount)}</strong>
                    </div>
                    <div>
                      <span className="mono">Key</span>
                      <strong className={state.key.status === "connected" ? "is-lime" : ""}>
                        {keyLabel()}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ws-account-menu-item"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      workspace.openKeyDialog();
                    }}
                  >
                    <Icon name="key" size={16} />
                    Apify key
                    <span className="ws-account-menu-hint">{keyLabel()}</span>
                  </button>
                  <button
                    type="button"
                    className="ws-account-menu-item"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      navTo("scripts");
                    }}
                  >
                    <Icon name="script" size={16} />
                    Call scripts
                    <span className="ws-account-menu-hint">{scriptsCount} saved</span>
                  </button>
                  <button
                    type="button"
                    className="ws-account-menu-item is-danger"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      workspace.signOutUser();
                    }}
                  >
                    <Icon name="logout" size={16} />
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="ws-main" id="workspace-main">
          <View />
        </main>

        <footer className="ws-footer">
          <span>
            <BrandMark size={20} /> Lead Atlas
          </span>
          <span className="mono">
            {state.config.appVersion ? `v${state.config.appVersion}` : "local"} · Google Maps
            field reports
          </span>
          <button type="button" className="text-link" onClick={() => navTo("data")}>
            Import &amp; export
          </button>
        </footer>
      </div>

      <button
        type="button"
        className="ws-sidebar-scrim"
        aria-label="Close navigation"
        onClick={() => setSidebarOpen(false)}
      />

      <LeadDrawer />
      <KeyDialog />
      <SaveDialog />
      <CallSheet />
      <CallMode />
      <Toasts />
    </div>
  );
}
