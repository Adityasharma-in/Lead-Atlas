import { useRef, useState } from "react";
import { Icon } from "../../components/Icon.jsx";
import {
  SCRIPT_LIMITS,
  selectedScript,
  useWorkspace,
  visibleScripts,
  workspace,
} from "../store.js";
import { formatNumber, formatRelative } from "../../lib/format.js";
import { SCRIPT_PLACEHOLDERS } from "../../../../public/scripts-core.js";
import { EmptyState } from "../ui.jsx";

function cloudLabel(state) {
  if (state === "saving") return "Syncing to account…";
  if (state === "saved") return "Synced to account";
  if (state === "missing") return "Schema missing — saved in browser";
  if (state === "error") return "Browser only — sync retrying";
  return "Saved in this browser";
}

export default function Scripts() {
  const state = useWorkspace();
  const scripts = visibleScripts();
  const script = selectedScript();
  const bodyRef = useRef(null);
  const importRef = useRef(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function insertToken(token) {
    if (!script) return;
    const textarea = bodyRef.current;
    const body = script.body || "";
    const start = textarea?.selectionStart ?? body.length;
    const end = textarea?.selectionEnd ?? body.length;
    const next = `${body.slice(0, start)}${token}${body.slice(end)}`.slice(
      0,
      SCRIPT_LIMITS.bodyLength,
    );
    workspace.updateScript(script.id, { body: next });
    window.setTimeout(() => {
      textarea?.focus?.();
      const caret = Math.min(start + token.length, next.length);
      textarea?.setSelectionRange?.(caret, caret);
    }, 20);
  }

  const isActive = state.scripts.store.activeId === script?.id;

  return (
    <div className="ws-view ws-scripts">
      <header className="ws-view-hero">
        <div>
          <span className="ws-kicker mono">Workspace / Call scripts</span>
          <h1>
            The words before <em>the call.</em>
          </h1>
          <p>
            Plain-text scripts with placeholders that fill from the lead. They sync to your account
            and never touch Apify.
          </p>
        </div>
        <div className="ws-hero-actions">
          <input
            ref={importRef}
            type="file"
            accept=".json,.txt,.md,application/json,text/plain"
            className="sr-only"
            onChange={(event) => {
              workspace.importScriptsFile(event.target.files?.[0]);
              if (importRef.current) importRef.current.value = "";
            }}
          />
          <button type="button" className="btn btn-outline" onClick={() => importRef.current?.click()}>
            <Icon name="upload" size={16} />
            Import
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => workspace.exportScripts()}
            disabled={!state.scripts.store.scripts.length}
          >
            <Icon name="download" size={16} />
            Export
          </button>
          <button type="button" className="btn btn-primary" onClick={() => workspace.createNewScript()}>
            <Icon name="plus" size={16} />
            New script
          </button>
        </div>
      </header>

      <div className="ws-scripts-grid">
        <aside className="ws-panel ws-script-list">
          <div className="ws-script-list-head">
            <span className="mono">Your scripts</span>
            <span className="ws-script-count">
              {formatNumber(state.scripts.store.scripts.length)} /{" "}
              {formatNumber(SCRIPT_LIMITS.maxScripts)}
            </span>
          </div>

          <label className="ws-search ws-script-search">
            <Icon name="search" size={15} />
            <input
              type="search"
              value={state.scripts.search}
              onChange={(event) => workspace.setScriptSearch(event.target.value)}
              placeholder="Find a script."
              aria-label="Search scripts"
            />
            {state.scripts.search ? (
              <button
                type="button"
                className="ws-search-clear"
                onClick={() => workspace.setScriptSearch("")}
                aria-label="Clear script search"
              >
                <Icon name="x" size={13} />
              </button>
            ) : null}
          </label>

          {scripts.length ? (
            <div className="ws-script-items">
              {scripts.map((item) => (
                <button
                  type="button"
                  className={`ws-script-item ${
                    script?.id === item.id ? "is-active" : ""
                  }`.trim()}
                  key={item.id}
                  onClick={() => workspace.selectScript(item.id)}
                >
                  <span className="ws-script-item-title">{item.title}</span>
                  <span className="ws-script-item-preview">
                    {item.body ? item.body.slice(0, 64) : "Empty script"}
                  </span>
                  <span className="ws-script-item-meta mono">
                    {state.scripts.store.activeId === item.id ? "Default · " : ""}
                    {formatRelative(item.updatedAt)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="ws-script-list-empty">
              <p>
                {state.scripts.search
                  ? "No script matches that search."
                  : "No scripts yet. Start blank or borrow the starter."}
              </p>
              {!state.scripts.search ? (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => workspace.createNewScript({ starter: true })}
                >
                  <Icon name="sparkle" size={14} />
                  Add the starter script
                </button>
              ) : null}
            </div>
          )}

          <div className="ws-script-list-foot">
            <button
              type="button"
              className="text-link"
              onClick={() => workspace.createNewScript({ starter: true })}
            >
              <Icon name="sparkle" size={14} />
              Add starter script
            </button>
          </div>
        </aside>

        {script ? (
          <section className="ws-panel ws-script-editor">
            <header className="ws-script-editor-head">
              <div>
                <span className="ws-kicker mono">
                  {isActive ? "Default script" : "Call script"}
                </span>
                <input
                  className="ws-script-title-input"
                  value={script.title}
                  maxLength={SCRIPT_LIMITS.titleLength}
                  onChange={(event) => workspace.updateScript(script.id, { title: event.target.value })}
                  aria-label="Script title"
                />
                <span className="ws-script-editor-meta mono">
                  {state.scripts.saveState === "saving"
                    ? "Saving…"
                    : state.scripts.savedAt
                      ? `Saved ${formatRelative(state.scripts.savedAt)}`
                      : "Saved"}
                  {" · "}
                  {cloudLabel(state.scripts.cloudState)}
                </span>
              </div>
              <div className="ws-script-editor-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => workspace.makeDefaultScript(script.id)}
                  disabled={isActive}
                  title={isActive ? "This is already the default" : "Open this script by default"}
                >
                  <Icon name="check" size={14} />
                  {isActive ? "Default" : "Make default"}
                </button>
                <button
                  type="button"
                  className="ws-icon-btn is-danger"
                  onClick={() => {
                    if (confirmDelete) {
                      workspace.deleteScript(script.id);
                      setConfirmDelete(false);
                    } else {
                      setConfirmDelete(true);
                      window.setTimeout(() => setConfirmDelete(false), 3500);
                    }
                  }}
                  title={confirmDelete ? "Click again to delete" : "Delete script"}
                  aria-label="Delete script"
                >
                  {confirmDelete ? <span className="mono">Sure?</span> : <Icon name="trash" size={15} />}
                </button>
              </div>
            </header>

            <div className="ws-script-placeholders">
              <span className="mono">Insert a field</span>
              <div>
                {SCRIPT_PLACEHOLDERS.map((placeholder) => (
                  <button
                    type="button"
                    key={placeholder.key}
                    className="ws-token"
                    onClick={() => insertToken(placeholder.token)}
                    title={placeholder.hint}
                  >
                    {placeholder.token}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              ref={bodyRef}
              className="ws-script-body"
              value={script.body}
              maxLength={SCRIPT_LIMITS.bodyLength}
              onChange={(event) => workspace.updateScript(script.id, { body: event.target.value })}
              placeholder="Write the opening line, the reason for the call, and the one question you want answered."
              aria-label="Script body"
              spellCheck="true"
            />

            <footer className="ws-script-editor-foot">
              <span className="mono">
                {formatNumber(script.body.length)} / {formatNumber(SCRIPT_LIMITS.bodyLength)} characters
              </span>
              <span className="mono">
                Placeholders fill from the lead in the call sheet and call mode.
              </span>
            </footer>
          </section>
        ) : (
          <section className="ws-panel ws-script-editor is-empty">
            <EmptyState
              icon="script"
              title="Write the first call script."
              actions={
                <>
                  <button type="button" className="btn btn-primary" onClick={() => workspace.createNewScript()}>
                    New blank script
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => workspace.createNewScript({ starter: true })}
                  >
                    Add the starter
                  </button>
                </>
              }
            >
              A good script is short: who you are, why you called, and one question. Placeholders
              like <code>{"{business}"}</code> and <code>{"{city}"}</code> fill in automatically.
            </EmptyState>
          </section>
        )}
      </div>
    </div>
  );
}
