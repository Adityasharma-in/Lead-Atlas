import { useRef, useState } from "react";
import { Icon } from "../../components/Icon.jsx";
import { useWorkspace, workspace } from "../store.js";
import { formatNumber, pluralize } from "../../lib/format.js";
import { IMPORT_LIMITS } from "../../../../public/import-core.js";
import { reportLeadCount, reportOutreach, reportSourceLabel } from "../../lib/reports.js";
import { EmptyState, SectionHead } from "../ui.jsx";

const FIELDS = [
  ["Business name", "name, business_name, title, company"],
  ["Category", "category, type, industry"],
  ["Address", "address, full_address, street"],
  ["Phone", "phone, phone_number, telephone"],
  ["Email", "email, e-mail, contact_email"],
  ["Website", "website, url, domain"],
  ["Rating", "rating, stars, score"],
  ["Reviews", "reviews, review_count, user_ratings_total"],
  ["Outreach", "outreach_status, contacted_at, outreach_note"],
];

export default function DataDesk() {
  const state = useWorkspace();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const results = state.results;
  const importDesk = state.importDesk;
  const leads = results?.leads || [];
  const saved = Boolean(state.savedReport?.id || results?.savedReportId);

  function pickFile(file) {
    if (!file) return;
    workspace.importFile(file);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="ws-view ws-data">
      <header className="ws-view-hero">
        <div>
          <span className="ws-kicker mono">Workspace / Data desk</span>
          <h1>
            Move leads <em>in and out.</em>
          </h1>
          <p>
            Bring a CSV or JSON export from anywhere, or take the current report with its outreach
            marks back out.
          </p>
        </div>
        <div className="ws-hero-actions">
          <button type="button" className="btn btn-primary" onClick={() => inputRef.current?.click()}>
            <Icon name="upload" size={16} />
            Choose a file
          </button>
        </div>
      </header>

      <div className="ws-data-grid">
        <section className="ws-panel ws-import-panel">
          <SectionHead kicker="Import" title="Drop a lead file">
            CSV and JSON are both read in the browser. Nothing is uploaded to a server.
          </SectionHead>

          <div
            className={`ws-dropzone ${dragging ? "is-dragging" : ""} ${
              importDesk?.status === "reading" ? "is-reading" : ""
            }`.trim()}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              pickFile(event.dataTransfer.files?.[0]);
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.json,.txt,text/csv,application/json"
              className="sr-only"
              onChange={(event) => pickFile(event.target.files?.[0])}
            />
            <span className="ws-dropzone-icon">
              <Icon name="upload" size={24} />
            </span>
            <strong>
              {importDesk?.status === "reading" ? "Reading the file…" : "Drop a file here"}
            </strong>
            <p>
              or{" "}
              <button type="button" className="text-link" onClick={() => inputRef.current?.click()}>
                browse your computer
              </button>
            </p>
            <span className="ws-dropzone-limit mono">
              Up to {Math.round(IMPORT_LIMITS.maxBytes / (1024 * 1024))} MB ·{" "}
              {formatNumber(IMPORT_LIMITS.maxLeads)} leads
            </span>
          </div>

          {importDesk?.status === "error" ? (
            <div className="ws-banner is-error" role="alert">
              <Icon name="alert" size={17} />
              <div>
                <strong>{importDesk.fileName || "That file"} could not be imported.</strong>
                <p>{importDesk.error}</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => workspace.clearImportDesk()}>
                Dismiss
              </button>
            </div>
          ) : null}

          {importDesk?.status === "loaded" ? (
            <div className="ws-banner is-ok" role="status">
              <Icon name="check" size={17} />
              <div>
                <strong>{importDesk.fileName} is open in the field report.</strong>
                <p>
                  {pluralize(results?.rowsRead || leads.length, "row")} read
                  {results?.duplicateCount
                    ? ` · ${pluralize(results.duplicateCount, "duplicate")} merged`
                    : ""}
                  {results?.skippedRows ? ` · ${pluralize(results.skippedRows, "row")} skipped` : ""}
                  .
                </p>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => workspace.setView("report")}>
                Open report
              </button>
            </div>
          ) : null}

          <div className="ws-import-notes">
            <h3 className="mono">What the importer reads</h3>
            <div className="ws-field-map">
              {FIELDS.map(([label, aliases]) => (
                <div key={label}>
                  <strong>{label}</strong>
                  <span className="mono">{aliases}</span>
                </div>
              ))}
            </div>
            <p className="ws-import-note">
              Extra columns are kept with each lead. Duplicate businesses merge their contacts and
              the newest outreach mark wins.
            </p>
          </div>
        </section>

        <aside className="ws-data-aside">
          <section className="ws-panel ws-export-panel">
            <SectionHead kicker="Export" title="The open report">
              {results ? (
                <>
                  {formatNumber(leads.length)} leads ·{" "}
                  {saved ? "saved to the library" : "not saved yet"}
                </>
              ) : (
                "Open a scan or import to export it."
              )}
            </SectionHead>

            {results?.leads?.length ? (
              <>
                <div className="ws-export-summary">
                  <div>
                    <span className="mono">Source</span>
                    <strong>{reportSourceLabel(results.mode === "import" ? "import" : "scan")}</strong>
                  </div>
                  <div>
                    <span className="mono">Leads</span>
                    <strong>{formatNumber(leads.length)}</strong>
                  </div>
                  <div>
                    <span className="mono">Reached</span>
                    <strong>{formatNumber(reportOutreach(results.summary).reached)}</strong>
                  </div>
                </div>
                <div className="ws-export-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => workspace.exportCurrent("csv")}
                  >
                    <Icon name="download" size={16} />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => workspace.exportCurrent("json")}
                  >
                    <Icon name="code" size={16} />
                    Export JSON
                  </button>
                </div>
                <p className="ws-export-note">
                  Exports include phone, email, website, rating, outreach status, contacted date,
                  notes, and a Google Maps link for every lead.
                </p>
              </>
            ) : (
              <div className="ws-inline-empty">
                <p>No report is open. Run a scan or import a file first.</p>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => workspace.setView("setup")}>
                  New scan
                </button>
              </div>
            )}
          </section>

          <section className="ws-panel ws-library-export">
            <SectionHead kicker="Library" title="Saved reports">
              Pull a CSV or JSON straight from the library.
            </SectionHead>
            {state.library.reports.length ? (
              <div className="ws-library-export-list">
                {state.library.reports.slice(0, 6).map((report) => (
                  <div className="ws-library-export-row" key={report.id}>
                    <div>
                      <strong>{report.name}</strong>
                      <span className="mono">
                        {formatNumber(reportLeadCount(report))} leads ·{" "}
                        {reportSourceLabel(report.source)}
                      </span>
                    </div>
                    <div>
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
                    </div>
                  </div>
                ))}
                {state.library.reports.length > 6 ? (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => workspace.setView("library")}
                  >
                    All {formatNumber(state.library.reports.length)} reports
                    <Icon name="arrow-right" size={14} />
                  </button>
                ) : null}
              </div>
            ) : (
              <EmptyState icon="library" title="Nothing in the library yet.">
                Save a report and it appears here for export.
              </EmptyState>
            )}
          </section>

          <section className="ws-panel ws-data-note">
            <Icon name="shield" size={18} />
            <div>
              <strong>Private by default.</strong>
              <p>
                Imports stay in this browser tab until you save them. Saved reports and leads live
                in your own Supabase project under owner-only row level security.
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
