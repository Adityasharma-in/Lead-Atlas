import { useMemo } from "react";
import { Icon } from "../../components/Icon.jsx";
import {
  useWorkspace,
  visibleLibraryReports,
  workspace,
} from "../store.js";
import { formatNumber, formatRelative } from "../../lib/format.js";
import {
  reportLeadCount,
  reportOutreach,
  reportSourceLabel,
} from "../../lib/reports.js";
import { EmptyState, ProgressBar, Segmented } from "../ui.jsx";

function ReportCard({ report, busy }) {
  const total = reportLeadCount(report);
  const outreach = reportOutreach(report);
  const pct = total ? Math.round((outreach.reached / total) * 100) : 0;
  const isImport = report.source === "import";

  return (
    <article className={`ws-report-card ${busy ? "is-busy" : ""}`.trim()}>
      <header className="ws-report-card-head">
        <span className={`ws-source-pill ${isImport ? "is-import" : "is-scan"}`.trim()}>
          <Icon name={isImport ? "file" : "radar"} size={12} />
          {reportSourceLabel(report.source)}
        </span>
        <span className="ws-report-card-date mono">
          {formatRelative(report.updated_at || report.created_at)}
        </span>
      </header>

      <button
        type="button"
        className="ws-report-card-title"
        onClick={() => workspace.openSavedReport(report.id)}
      >
        {report.name}
      </button>
      <p className="ws-report-card-place">
        {[report.niche, report.location].filter(Boolean).join(" · ") || "No niche recorded"}
      </p>

      <div className="ws-report-card-counts">
        <div>
          <strong>{formatNumber(total)}</strong>
          <span className="mono">Leads</span>
        </div>
        <div>
          <strong>{formatNumber(outreach.reached)}</strong>
          <span className="mono">Reached</span>
        </div>
        <div>
          <strong>{formatNumber(outreach.toContact)}</strong>
          <span className="mono">To contact</span>
        </div>
      </div>

      <div className="ws-report-card-progress">
        <ProgressBar value={pct} label={`${report.name} outreach progress`} />
        <span className="mono">{pct}%</span>
      </div>

      <footer className="ws-report-card-actions">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => workspace.openSavedReport(report.id)}
          disabled={busy}
        >
          {busy ? "Opening…" : "Open report"}
          <Icon name="arrow-right" size={14} />
        </button>
        <div className="ws-report-card-tools">
          <button
            type="button"
            className="ws-icon-btn"
            title="Export CSV"
            aria-label={`Export ${report.name} as CSV`}
            onClick={() => workspace.exportSavedReport(report.id, "csv")}
          >
            <Icon name="download" size={15} />
          </button>
          <button
            type="button"
            className="ws-icon-btn"
            title="Export JSON"
            aria-label={`Export ${report.name} as JSON`}
            onClick={() => workspace.exportSavedReport(report.id, "json")}
          >
            <Icon name="code" size={15} />
          </button>
          <button
            type="button"
            className="ws-icon-btn is-danger"
            title="Delete report"
            aria-label={`Delete ${report.name}`}
            onClick={() => workspace.deleteSavedReport(report.id)}
          >
            <Icon name="trash" size={15} />
          </button>
        </div>
      </footer>
    </article>
  );
}

export default function Library() {
  const state = useWorkspace();
  const reports = visibleLibraryReports();
  const allReports = state.library.reports;
  const hasFilters = Boolean(state.library.search.trim()) || state.library.source !== "all";

  const counts = useMemo(() => {
    const scan = allReports.filter((report) => report.source === "scan").length;
    const imported = allReports.filter((report) => report.source === "import").length;
    return { all: allReports.length, scan, import: imported };
  }, [allReports]);

  return (
    <div className="ws-view ws-library">
      <header className="ws-view-hero">
        <div>
          <span className="ws-kicker mono">Workspace / Library</span>
          <h1>Saved reports</h1>
          <p>
            Every scan and imported file you kept, with the outreach marks that travel with it.
          </p>
        </div>
        <div className="ws-hero-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => workspace.loadLibrary({ force: true })}
            disabled={state.library.loading}
          >
            <Icon name="refresh" size={16} />
            {state.library.loading ? "Refreshing…" : "Refresh"}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => workspace.setView("setup")}>
            <Icon name="radar" size={16} />
            New scan
          </button>
        </div>
      </header>

      <div className="ws-library-toolbar">
        <label className="ws-search">
          <Icon name="search" size={16} />
          <input
            type="search"
            value={state.library.search}
            onChange={(event) => workspace.setLibrarySearch(event.target.value)}
            placeholder="Search reports, niches, places."
            autoComplete="off"
            aria-label="Search saved reports"
          />
          {state.library.search ? (
            <button
              type="button"
              className="ws-search-clear"
              onClick={() => workspace.setLibrarySearch("")}
              aria-label="Clear search"
            >
              <Icon name="x" size={14} />
            </button>
          ) : null}
        </label>

        <Segmented
          label="Filter by source"
          value={state.library.source}
          onChange={(value) => workspace.setLibrarySource(value)}
          options={[
            { value: "all", label: "All", count: counts.all },
            { value: "scan", label: "Scans", count: counts.scan },
            { value: "import", label: "Imports", count: counts.import },
          ]}
        />

        <span className="ws-library-count mono">
          {formatNumber(reports.length)} shown
        </span>
      </div>

      {state.library.error ? (
        <div className="ws-banner is-error" role="alert">
          <Icon name="alert" size={17} />
          <div>
            <strong>Your library could not refresh.</strong>
            <p>{state.library.error}</p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => workspace.loadLibrary({ force: true })}
          >
            Try again
          </button>
        </div>
      ) : null}

      {state.library.loading && !allReports.length ? (
        <div className="ws-library-grid" aria-busy="true" aria-label="Loading saved reports">
          {[0, 1, 2, 3].map((index) => (
            <div className="ws-report-card is-skeleton" key={index}>
              <span />
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
      ) : reports.length ? (
        <div className="ws-library-grid">
          {reports.map((report) => (
            <ReportCard
              report={report}
              key={report.id}
              busy={state.library.busyReportId === report.id}
            />
          ))}
        </div>
      ) : hasFilters ? (
        <EmptyState
          icon="search"
          title="No reports match that search."
          actions={
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                workspace.setLibrarySearch("");
                workspace.setLibrarySource("all");
              }}
            >
              Clear filters
            </button>
          }
        >
          Try a broader niche, a place name, or switch the source filter back to all.
        </EmptyState>
      ) : (
        <EmptyState
          icon="library"
          title="Your library is empty."
          actions={
            <>
              <button type="button" className="btn btn-primary" onClick={() => workspace.setView("setup")}>
                Run the first scan
              </button>
              <button type="button" className="btn btn-outline" onClick={() => workspace.setView("data")}>
                Import a lead file
              </button>
            </>
          }
        >
          Run a scan or import a file, then choose <strong>Save to library</strong> in the report.
          Everything you save lands here, with its outreach ledger.
        </EmptyState>
      )}
    </div>
  );
}
