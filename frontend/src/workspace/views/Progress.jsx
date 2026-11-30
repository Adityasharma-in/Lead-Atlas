import { useEffect, useState } from "react";
import { Icon } from "../../components/Icon.jsx";
import {
  progressPercent,
  runStatusLabel,
  useWorkspace,
  workspace,
} from "../store.js";
import { formatElapsed, formatNumber, money, shortRunId } from "../../lib/format.js";
import { EmptyState, ProgressBar } from "../ui.jsx";

function useElapsed(run) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!run || run.finishedAt) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [run, run?.finishedAt]);
  if (!run) return 0;
  return Math.max(0, ((run.finishedAt || now) - run.startedAt) / 1000);
}

const STEPS = [
  { id: "send", label: "Brief sent", note: "Apify accepted the brief" },
  { id: "queue", label: "Run queued", note: "The crawler is warming up" },
  { id: "read", label: "Reading Google Maps", note: "Places, phones, and sites" },
  { id: "pull", label: "Pulling the report", note: "Sorting and de-duplicating leads" },
];

function stepState(run, id) {
  if (!run) return "waiting";
  const status = run.status;
  if (id === "send") return run.runId || status !== "SUBMITTING" ? "done" : "active";
  if (id === "queue") {
    if (status === "SUBMITTING") return "waiting";
    if (status === "READY") return "active";
    return "done";
  }
  if (id === "read") {
    if (status === "RUNNING") return "active";
    if (status === "SUCCEEDED" || status === "ABORTING" || status === "ABORTED") return "done";
    if (status === "FAILED" || status === "TIMED-OUT") return "failed";
    return "waiting";
  }
  if (id === "pull") {
    if (status === "SUCCEEDED" || status === "ABORTING") return "active";
    if (status === "ABORTED") return "done";
    if (status === "FAILED" || status === "TIMED-OUT") return "failed";
    return "waiting";
  }
  return "waiting";
}

export default function Progress() {
  const state = useWorkspace();
  const run = state.running;
  const elapsed = useElapsed(run);
  const pct = progressPercent(run);

  if (!run && state.progressError) {
    return (
      <div className="ws-view ws-progress-view">
        <div className="ws-progress-error ws-panel">
          <span className="ws-progress-error-icon">
            <Icon name="alert" size={26} />
          </span>
          <span className="ws-kicker mono">Scanner / Run stopped</span>
          <h1>{state.progressError.title}</h1>
          <p>{state.progressError.message}</p>
          <div className="ws-progress-error-actions">
            <button type="button" className="btn btn-primary" onClick={() => workspace.retryScan()}>
              Back to the brief
            </button>
            {state.key.status === "invalid" ? (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => workspace.openKeyDialog()}
              >
                Replace the key
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="ws-view ws-progress-view">
        <EmptyState
          icon="radar"
          title="No scan is running."
          actions={
            <button type="button" className="btn btn-primary" onClick={() => workspace.setView("setup")}>
              Write a field brief
            </button>
          }
        >
          Start a scan from the field brief. Progress, the run id, and the abort control live here
          while Apify reads the map.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="ws-view ws-progress-view">
      <header className="ws-progress-head">
        <div>
          <span className="ws-kicker mono">
            Scan in progress / <span>{run.runId ? shortRunId(run.runId) : "PREPARING"}</span>
          </span>
          <h1>
            Reading the <em>territory.</em>
          </h1>
          <p>
            Apify is reading Google Maps for{" "}
            <strong>{run.brief.niche || "this niche"}</strong> in{" "}
            <strong>{run.brief.location || "this place"}</strong>. Keep this tab open — progress is
            polled right here.
          </p>
        </div>
        <div className={`ws-run-status ${run.status}`.trim()}>
          <span className={`ws-key-dot ${run.status === "RUNNING" ? "checking" : "connected"}`.trim()} />
          {runStatusLabel(run.status)}
        </div>
      </header>

      <div className="ws-progress-grid">
        <section className="ws-panel ws-progress-main">
          <div className="ws-progress-top">
            <div>
              <span className="mono">Places read</span>
              <strong className="ws-progress-count">{formatNumber(run.itemCount)}</strong>
              <small>of {formatNumber(run.target)} requested</small>
            </div>
            <div className="ws-progress-percent">
              <strong>{pct}%</strong>
              <span className="mono">Charting</span>
            </div>
          </div>

          <ProgressBar value={pct} label="Scan progress" />

          <ol className="ws-run-steps">
            {STEPS.map((step) => {
              const status = stepState(run, step.id);
              return (
                <li className={`is-${status}`} key={step.id}>
                  <span className="ws-run-step-dot" aria-hidden="true">
                    {status === "done" ? <Icon name="check" size={13} /> : null}
                  </span>
                  <span>
                    <strong>{step.label}</strong>
                    <small>{step.note}</small>
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="ws-run-facts">
            <div>
              <span className="mono">Elapsed</span>
              <strong>{formatElapsed(elapsed)}</strong>
            </div>
            <div>
              <span className="mono">Target</span>
              <strong>{formatNumber(run.target)}</strong>
            </div>
            <div>
              <span className="mono">Safety cap</span>
              <strong>{money(run.cap)}</strong>
            </div>
            <div>
              <span className="mono">Spent</span>
              <strong>{run.cost?.totalUsd ? money(run.cost.totalUsd) : "—"}</strong>
            </div>
          </div>

          <div className="ws-progress-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => workspace.abortRun()}
              disabled={!run.runId || run.status === "ABORTING"}
            >
              <Icon name="x" size={15} />
              {run.status === "ABORTING" ? "Aborting…" : "Abort scan"}
            </button>
            {run.consoleUrl ? (
              <a
                className="btn btn-ghost"
                href={run.consoleUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Apify Console
                <Icon name="external" size={14} />
              </a>
            ) : null}
            <span className="ws-progress-live" aria-live="polite">
              {run.status === "RUNNING"
                ? `${formatNumber(run.itemCount)} places read so far.`
                : runStatusLabel(run.status)}
            </span>
          </div>
        </section>

        <aside className="ws-progress-aside">
          <section className="ws-panel ws-progress-map">
            <div className="ws-progress-map-grid" aria-hidden="true">
              <span className="ws-progress-pin p1" />
              <span className="ws-progress-pin p2" />
              <span className="ws-progress-pin p3" />
              <span className="ws-progress-pin p4" />
              <span className="ws-progress-sweep" />
            </div>
            <div className="ws-progress-map-copy">
              <span className="mono">Live plot</span>
              <strong>{formatNumber(run.itemCount)} places plotted</strong>
              <small>Each pin is a business returned by the crawler.</small>
            </div>
          </section>

          <section className="ws-panel ws-progress-note">
            <Icon name="info" size={17} />
            <div>
              <strong>Closing this tab is safe.</strong>
              <p>
                The run id is kept for 24 hours. Reopen the workspace and the live scan reattaches
                automatically.
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
