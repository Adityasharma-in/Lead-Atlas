import { Icon } from "../../components/Icon.jsx";
import {
  accountDisplayName,
  greeting,
  keyLabel,
  libraryStat,
  savedReportCount,
  useWorkspace,
  workspace,
} from "../store.js";
import { formatNumber, formatRelative, pluralize } from "../../lib/format.js";
import { reportLeadCount, reportOutreach, reportSourceLabel } from "../../lib/reports.js";
import { ProgressBar, SectionHead, Stat } from "../ui.jsx";

function firstName() {
  return String(accountDisplayName() || "there").split(/\s+/)[0];
}

function Chart({ analytics }) {
  if (!analytics?.days?.length) {
    return <div className="ws-chart-empty">Activity appears here after your first saved report.</div>;
  }
  const max = Math.max(1, analytics.maxReached || 1);
  return (
    <div className="ws-chart" role="img" aria-label="Leads reached over the last 14 days">
      <div className="ws-chart-bars">
        {analytics.days.map((day) => {
          const height = day.reached ? Math.max(8, Math.round((day.reached / max) * 100)) : 4;
          return (
            <div
              className={`ws-chart-day ${day.isToday ? "is-today" : ""} ${
                day.reached ? "has-value" : ""
              }`.trim()}
              key={day.key}
              title={`${day.label}: ${pluralize(day.reached, "lead")} reached · ${pluralize(
                day.leads,
                "lead",
              )} added`}
            >
              <span className="ws-chart-value">{day.reached || ""}</span>
              <span className="ws-chart-track">
                <i style={{ height: `${height}%` }} />
              </span>
              <span className="ws-chart-label mono">{day.isToday ? "Today" : day.weekday}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SourceTable({ month }) {
  const rows = [
    { key: "scan", label: "Google Maps scans", icon: "radar" },
    { key: "import", label: "Imported files", icon: "file" },
    { key: "unknown", label: "Unattributed", icon: "circle" },
  ];
  return (
    <div className="ws-source-table">
      <div className="ws-source-row is-head">
        <span className="mono">Source</span>
        <span className="mono">Leads</span>
        <span className="mono">Reached</span>
        <span className="mono">To contact</span>
        <span className="mono">Blocked</span>
      </div>
      {rows.map((row) => {
        const data = month?.bySource?.[row.key] || {};
        return (
          <div className="ws-source-row" key={row.key}>
            <span className="ws-source-name">
              <Icon name={row.icon} size={14} />
              {row.label}
            </span>
            <span>{formatNumber(data.leads)}</span>
            <span>{formatNumber(data.reached)}</span>
            <span>{formatNumber(data.toContact)}</span>
            <span>{formatNumber(data.doNotContact)}</span>
          </div>
        );
      })}
    </div>
  );
}

function ReportRow({ report }) {
  const outreach = reportOutreach(report);
  const total = reportLeadCount(report);
  const pct = total ? Math.round((outreach.reached / total) * 100) : 0;
  return (
    <button
      type="button"
      className="ws-report-row"
      onClick={() => workspace.openSavedReport(report.id)}
    >
      <span className="ws-report-row-main">
        <span className="ws-report-row-title">{report.name}</span>
        <span className="ws-report-row-sub">
          {[report.niche, report.location].filter(Boolean).join(" · ") || "Field report"}
        </span>
      </span>
      <span className="ws-report-row-meta">
        <span className="ws-report-row-count mono">{formatNumber(total)} leads</span>
        <span className="ws-report-row-date">{formatRelative(report.updated_at || report.created_at)}</span>
      </span>
      <span className="ws-report-row-bar">
        <ProgressBar value={pct} label={`${report.name} outreach`} tone={pct >= 100 ? "done" : ""} />
        <span className="mono">{pct}%</span>
      </span>
      <Icon name="chevron-right" size={16} />
    </button>
  );
}

export default function Dashboard() {
  const state = useWorkspace();
  const analytics = state.library.analytics;
  const stats = state.library.stats || {};
  const reports = state.library.reports || [];
  const lifetime = analytics?.lifetime || {};
  const month = analytics?.month || {};
  const totalLeads = Number(stats.leads) || Number(lifetime.leads) || 0;
  const contacted = Number(stats.contacted) || Number(lifetime.reached) || 0;
  const dnc = Number(stats.doNotContact) || Number(lifetime.doNotContact) || 0;
  const rate = totalLeads ? Math.round((contacted / totalLeads) * 100) : 0;
  const today = analytics?.today || {};
  const delta = Number(analytics?.delta) || 0;
  const best = analytics?.best || {};
  const scriptCount = state.scripts.store.scripts.length;
  const keyTone = state.key.status === "connected" ? "is-lime" : "is-amber";

  return (
    <div className="ws-view ws-dashboard">
      <header className="ws-view-hero">
        <div>
          <span className="ws-kicker mono">Workspace / Overview</span>
          <h1>
            Good {greeting()}, <em>{firstName()}</em>.
          </h1>
          <p>
            Your saved territories, the calls you have made, and the next patch of map worth
            reading.
          </p>
        </div>
        <div className="ws-hero-actions">
          <button type="button" className="btn btn-primary" onClick={() => workspace.setView("setup")}>
            <Icon name="radar" size={16} />
            Start a scan
          </button>
          <button type="button" className="btn btn-outline" onClick={() => workspace.setView("data")}>
            <Icon name="upload" size={16} />
            Import leads
          </button>
        </div>
      </header>

      <section className="ws-stat-row" aria-label="Library totals">
        <Stat
          label="Saved reports"
          value={state.library.loaded ? formatNumber(savedReportCount()) : "—"}
          note={`${formatNumber(month.scans || 0)} scans · ${formatNumber(
            month.imports || 0,
          )} imports this month`}
          icon="library"
        />
        <Stat
          label="Leads on file"
          value={state.library.loaded ? formatNumber(totalLeads) : "—"}
          note={`${formatNumber(month.leads || 0)} added this month`}
          icon="database"
        />
        <Stat
          label="Reached out"
          value={state.library.loaded ? formatNumber(contacted) : "—"}
          note={`${rate}% of the library`}
          tone="mint"
          icon="phone"
        />
        <Stat
          label="Do not contact"
          value={state.library.loaded ? formatNumber(dnc) : "—"}
          note="Kept out of call sessions"
          tone="red"
          icon="ban"
        />
      </section>

      <div className="ws-dash-grid">
        <section className="ws-panel ws-chart-panel">
          <SectionHead
            kicker="Last 14 days"
            title="The desk, day by day"
            action={
              <span className={`pill ${today.reached ? "is-lime" : ""}`.trim()}>
                {formatNumber(today.reached || 0)} reached today
              </span>
            }
          >
            {delta > 0
              ? `Up ${formatNumber(delta)} on yesterday.`
              : delta < 0
                ? `Down ${formatNumber(Math.abs(delta))} on yesterday.`
                : "Matching yesterday's pace."}
          </SectionHead>
          <Chart analytics={analytics} />
          <div className="ws-chart-foot">
            <div>
              <span className="mono">Best day</span>
              <strong>{best.label || "—"}</strong>
              <small>{best.reached ? pluralize(best.reached, "lead") + " reached" : "No calls logged yet"}</small>
            </div>
            <div>
              <span className="mono">This month</span>
              <strong>{formatNumber(month.reached || 0)}</strong>
              <small>leads reached</small>
            </div>
            <div>
              <span className="mono">Library progress</span>
              <strong>{rate}%</strong>
              <small>of leads touched</small>
            </div>
          </div>
        </section>

        <section className="ws-panel ws-desk-panel">
          <SectionHead kicker="Desk state" title="Readiness">
            What the workspace needs before the next run.
          </SectionHead>
          <div className="ws-desk-list">
            <button
              type="button"
              className="ws-desk-item"
              onClick={() => workspace.openKeyDialog()}
            >
              <span className={`ws-desk-icon ${keyTone}`.trim()}>
                <Icon name="key" size={17} />
              </span>
              <span className="ws-desk-copy">
                <strong>Apify key</strong>
                <small>
                  {state.key.status === "connected"
                    ? `Connected${state.key.account?.username ? ` as @${state.key.account.username}` : ""}`
                    : "Connect a key to run Google Maps scans"}
                </small>
              </span>
              <span className={`ws-desk-state ${keyTone}`.trim()}>{keyLabel()}</span>
            </button>

            <button
              type="button"
              className="ws-desk-item"
              onClick={() => workspace.setView("scripts")}
            >
              <span className="ws-desk-icon">
                <Icon name="script" size={17} />
              </span>
              <span className="ws-desk-copy">
                <strong>Call scripts</strong>
                <small>
                  {scriptCount
                    ? `${pluralize(scriptCount, "script")} ready, synced to your account`
                    : "Write the first script before a call session"}
                </small>
              </span>
              <span className={`ws-desk-state ${scriptCount ? "is-mint" : "is-amber"}`.trim()}>
                {scriptCount ? "Ready" : "Empty"}
              </span>
            </button>

            <div className="ws-desk-item is-static">
              <span className="ws-desk-icon">
                <Icon name="cloud-check" size={17} />
              </span>
              <span className="ws-desk-copy">
                <strong>Library sync</strong>
                <small>
                  {state.outreach.queue.length
                    ? `${pluralize(state.outreach.queue.length, "outreach mark")} waiting to sync`
                    : "Outreach marks follow you across devices"}
                </small>
              </span>
              <span
                className={`ws-desk-state ${
                  state.outreach.queue.length ? "is-amber" : "is-mint"
                }`.trim()}
              >
                {state.outreach.queue.length ? "Pending" : "Synced"}
              </span>
            </div>
          </div>

          <div className="ws-outreach-card">
            <div className="ws-outreach-card-head">
              <span className="mono">Outreach</span>
              <strong>{rate}%</strong>
            </div>
            <ProgressBar value={rate} label="Overall outreach progress" />
            <p>
              <strong>{formatNumber(contacted)}</strong> reached ·{" "}
              <span>{formatNumber(lifetime.toContact || 0)}</span> to contact
            </p>
          </div>
        </section>

        <section className="ws-panel ws-recent-panel">
          <SectionHead
            kicker="Library"
            title="Recent reports"
            action={
              <button type="button" className="text-link" onClick={() => workspace.setView("library")}>
                All reports <Icon name="arrow-right" size={14} />
              </button>
            }
          >
            {reports.length
              ? "Open a saved territory and pick up where the calls left off."
              : "Your first scan or import will land here."}
          </SectionHead>

          {state.library.loading && !reports.length ? (
            <div className="ws-skeleton-list" aria-busy="true" aria-label="Loading reports">
              <span />
              <span />
              <span />
            </div>
          ) : reports.length ? (
            <div className="ws-report-list">
              {reports.slice(0, 5).map((report) => (
                <ReportRow report={report} key={report.id} />
              ))}
            </div>
          ) : (
            <div className="ws-inline-empty">
              <p>
                Nothing saved yet. Run a scan, then choose <strong>Save to library</strong> in the
                field report.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => workspace.setView("setup")}>
                Chart the first scan
              </button>
            </div>
          )}

          {state.library.error ? (
            <p className="ws-panel-error" role="alert">
              {state.library.error}{" "}
              <button type="button" className="text-link" onClick={() => workspace.loadLibrary({ force: true })}>
                Try again
              </button>
            </p>
          ) : null}
        </section>

        <section className="ws-panel ws-source-panel">
          <SectionHead
            kicker="This month"
            title="Where the leads came from"
            action={
              <button type="button" className="text-link" onClick={() => workspace.setView("data")}>
                Data desk <Icon name="arrow-right" size={14} />
              </button>
            }
          >
            {formatNumber(month.leads || 0)} leads added across{" "}
            {pluralize((month.scans || 0) + (month.imports || 0), "report")}.
          </SectionHead>
          <SourceTable month={month} />
          <div className="ws-source-foot">
            <Icon name="shield" size={14} />
            Saved rows live in your own Supabase project, owner-only.
          </div>
        </section>
      </div>
    </div>
  );
}
