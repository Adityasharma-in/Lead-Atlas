import { Icon } from "../../components/Icon.jsx";
import {
  OUTREACH,
  REPORT_SORTS,
  filtersActive,
  outreachSummary,
  useWorkspace,
  workspace,
} from "../store.js";
import { formatDate, formatNumber, formatRelative, phoneHref } from "../../lib/format.js";
import {
  REPORT_CONTACT_FILTERS,
  REPORT_REVIEW_FILTERS,
  paginateReportLeads,
} from "../../../../public/report-core.js";
import {
  reportLeadCount,
  reportSourceLabel,
  suggestedReportName,
} from "../../lib/reports.js";
import { EmptyState, OutreachPill, ProgressBar } from "../ui.jsx";

const WEBSITE_OPTIONS = [
  { value: "all", label: "Any website" },
  { value: "with", label: "Has website" },
  { value: "without", label: "No website" },
];

const OUTREACH_OPTIONS = [
  { value: "all", label: "Any status" },
  { value: "to-contact", label: "To contact" },
  { value: "contacted", label: "Reached out" },
  { value: "follow-up", label: "Follow up" },
  { value: "do-not-contact", label: "Do not contact" },
];

const RATING_OPTIONS = [
  { value: "all", label: "Any rating" },
  { value: "4.5", label: "4.5+" },
  { value: "4", label: "4+" },
  { value: "3", label: "3+" },
];

function LeadRow({ lead, onOpen }) {
  const phones = lead.phones?.length ? lead.phones : lead.phone ? [lead.phone] : [];
  const emails = lead.emails || [];
  const status = lead.outreachStatus || OUTREACH.TODO;

  return (
    <tr className="ws-lead-row" onClick={() => onOpen(lead.id)}>
      <td className="ws-lead-index mono" data-label="#">{lead.index ?? "—"}</td>
      <td className="ws-lead-business" data-label="Business">
        <button
          type="button"
          className="ws-lead-name"
          onClick={(event) => {
            event.stopPropagation();
            onOpen(lead.id);
          }}
        >
          {lead.name}
        </button>
        <span className="ws-lead-category">
          {lead.category || "Business"}
          {lead.city ? ` · ${lead.city}` : ""}
        </span>
        {lead.outreachNote ? (
          <span className="ws-lead-note">
            <Icon name="note" size={11} />
            {lead.outreachNote}
          </span>
        ) : null}
      </td>
      <td className="ws-lead-rating" data-label="Rating">
        {typeof lead.rating === "number" ? (
          <>
            <span className="ws-lead-star">
              <Icon name="star" size={12} />
              {lead.rating.toFixed(1)}
            </span>
            <span className="mono">{formatNumber(lead.reviewsCount || 0)}</span>
          </>
        ) : (
          <span className="ws-muted">—</span>
        )}
      </td>
      <td className="ws-lead-contact" data-label="Contact">
        {phones.length ? (
          <a
            className="ws-contact-link"
            href={`tel:${phoneHref(phones[0])}`}
            onClick={(event) => {
              event.stopPropagation();
              workspace.markLeadCalled(lead);
            }}
            title="Call this number and mark the lead reached out"
          >
            <Icon name="phone" size={13} />
            {phones[0]}
          </a>
        ) : null}
        {emails.length ? (
          <a
            className="ws-contact-link"
            href={`mailto:${emails[0]}`}
            onClick={(event) => event.stopPropagation()}
          >
            <Icon name="mail" size={13} />
            {emails[0]}
          </a>
        ) : null}
        {!phones.length && !emails.length ? <span className="ws-muted">No contact</span> : null}
      </td>
      <td className="ws-lead-web" data-label="Website">
        {lead.website ? (
          <a
            className="ws-contact-link"
            href={lead.website}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => event.stopPropagation()}
          >
            <Icon name="globe" size={13} />
            {lead.domain || "Website"}
          </a>
        ) : (
          <span className="ws-no-site mono">No site</span>
        )}
      </td>
      <td className="ws-lead-status" data-label="Outreach">
        <OutreachPill status={status} label={lead.outreachStatusLabel} />
        {lead.outreachSyncState === "pending" ? (
          <span className="ws-sync-dot" title="Waiting to sync to the library" />
        ) : null}
        {lead.outreachSyncState === "error" ? (
          <span className="ws-sync-dot is-error" title="Saved in this browser; sync will retry" />
        ) : null}
      </td>
      <td className="ws-lead-actions">
        <button
          type="button"
          className="ws-icon-btn"
          title="Call sheet"
          aria-label={`Open call sheet for ${lead.name}`}
          onClick={(event) => {
            event.stopPropagation();
            workspace.openCallSheet(lead.id);
          }}
        >
          <Icon name="phone" size={15} />
        </button>
        <button
          type="button"
          className="ws-icon-btn"
          title="Open lead"
          aria-label={`Open ${lead.name}`}
          onClick={(event) => {
            event.stopPropagation();
            onOpen(lead.id);
          }}
        >
          <Icon name="chevron-right" size={15} />
        </button>
      </td>
    </tr>
  );
}

export default function Report() {
  const state = useWorkspace();
  const results = state.results;

  if (!results?.leads?.length) {
    return (
      <div className="ws-view ws-report">
        <EmptyState
          icon="table"
          title="No field report is open."
          actions={
            <>
              <button type="button" className="btn btn-primary" onClick={() => workspace.setView("setup")}>
                Run a scan
              </button>
              <button type="button" className="btn btn-outline" onClick={() => workspace.setView("library")}>
                Open the library
              </button>
            </>
          }
        >
          A finished scan or an imported file opens here with filters, outreach marks, and exports.
        </EmptyState>
      </div>
    );
  }

  const leads = results.leads;
  const summary = results.summary || {};
  const outreach = outreachSummary();
  const page = paginateReportLeads(leads, state.filters, 14);
  const active = filtersActive();
  const saved = Boolean(state.savedReport?.id || results.savedReportId);
  const sourceLabel = reportSourceLabel(results.mode === "import" ? "import" : "scan");
  const titleName = state.savedReport?.name || suggestedReportName(results);
  const query = results.query || {};
  const niche = query.niche || results.niche || "Field report";
  const location = query.location || results.location || "";
  const total = reportLeadCount({ lead_count: leads.length, summary });
  const rate = outreach.total ? Math.round((outreach.contacted + outreach.followUp) / outreach.total * 100) : 0;

  return (
    <div className="ws-view ws-report">
      <div className="ws-report-top">
        <button
          type="button"
          className="text-link"
          onClick={() => workspace.setView(saved ? "library" : "setup")}
        >
          <Icon name="arrow-left" size={15} />
          {saved ? "Back to library" : "Back to the brief"}
        </button>
        <div className="ws-report-badges">
          <span className={`ws-source-pill ${results.mode === "import" ? "is-import" : "is-scan"}`.trim()}>
            <Icon name={results.mode === "import" ? "file" : "radar"} size={12} />
            {sourceLabel}
          </span>
          {saved ? (
            <span className="pill is-mint">
              <Icon name="cloud-check" size={11} />
              Saved to library
            </span>
          ) : (
            <span className="pill is-amber">
              <Icon name="info" size={11} />
              Not saved yet
            </span>
          )}
          <span className="ws-report-timestamp mono">
            {formatDate(results.fetchedAt || results.importedAt, true)}
          </span>
        </div>
      </div>

      <header className="ws-report-hero">
        <div className="ws-report-title">
          <span className="ws-kicker mono">
            Field report / {results.runId ? String(results.runId).slice(-8).toUpperCase() : "Local file"}
          </span>
          <h1>
            {niche}
            {location ? (
              <>
                <br />
                <em>in {location}</em>
              </>
            ) : null}
          </h1>
          <p>
            {saved ? (
              <>
                <strong>{titleName}</strong> · updated {formatRelative(state.savedReport?.updatedAt)}
              </>
            ) : (
              <>
                {formatNumber(total)} leads · {results.mode === "import" ? results.sourceName : "Google Maps scan"}
                {results.duplicateCount
                  ? ` · ${formatNumber(results.duplicateCount)} duplicates merged`
                  : ""}
              </>
            )}
          </p>
        </div>

        <div className="ws-report-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => workspace.startCallMode()}
          >
            <Icon name="phone" size={16} />
            Call mode
          </button>
          <button
            type="button"
            className={`btn ${saved ? "btn-outline" : "btn-primary"}`.trim()}
            onClick={() => workspace.openSaveDialog()}
          >
            <Icon name="save" size={16} />
            {saved ? "Update saved report" : "Save to library"}
          </button>
          <div className="ws-export-group">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => workspace.exportCurrent("csv")}
            >
              <Icon name="download" size={15} />
              CSV
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => workspace.exportCurrent("json")}
            >
              <Icon name="code" size={15} />
              JSON
            </button>
          </div>
        </div>
      </header>

      {results.warnings?.length ? (
        <div className="ws-banner is-warn" role="status">
          <Icon name="alert" size={17} />
          <div>
            <strong>{results.warnings.length} import notes</strong>
            <ul>
              {results.warnings.slice(0, 4).map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      <section className="ws-stats-strip" aria-label="Report summary">
        <div>
          <span className="mono">Leads</span>
          <strong>{formatNumber(total)}</strong>
          <small>{formatNumber(summary.withContact || 0)} with contact</small>
        </div>
        <div>
          <span className="mono">No website</span>
          <strong>{formatNumber(summary.withoutWebsite || 0)}</strong>
          <small>{formatNumber(summary.withWebsite || 0)} have a site</small>
        </div>
        <div>
          <span className="mono">Avg rating</span>
          <strong>{summary.avgRating ?? "—"}</strong>
          <small>{formatNumber(summary.totalReviews || 0)} reviews read</small>
        </div>
        <div>
          <span className="mono">Contact rate</span>
          <strong>{summary.contactRate ?? 0}%</strong>
          <small>phone or email found</small>
        </div>
        <div>
          <span className="mono">Closed</span>
          <strong>{formatNumber(summary.closed || 0)}</strong>
          <small>permanently or temporary</small>
        </div>
      </section>

      <section className="ws-outreach-strip" aria-label="Outreach ledger">
        <div className="ws-outreach-strip-top">
          <div>
            <span className="ws-kicker mono">Outreach ledger</span>
            <h2>{rate}% reached</h2>
            <p>
              <strong>{formatNumber(outreach.contacted)}</strong> reached out ·{" "}
              <strong>{formatNumber(outreach.followUp)}</strong> follow up ·{" "}
              <span>{formatNumber(outreach.toContact)}</span> to contact ·{" "}
              <span>{formatNumber(outreach.doNotContact)}</span> blocked
            </p>
          </div>
          <div className="ws-outreach-strip-actions">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => workspace.setFilter({ outreach: "to-contact", page: 1 })}
            >
              Work the contact list
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => workspace.startCallMode()}
            >
              <Icon name="phone" size={14} />
              Start calling
            </button>
          </div>
        </div>
        <ProgressBar value={rate} label="Report outreach progress" tone={rate >= 100 ? "done" : ""} />
      </section>

      <section className="ws-filters" aria-label="Report filters">
        <label className="ws-search ws-filter-search">
          <Icon name="search" size={16} />
          <input
            type="search"
            value={state.filters.q}
            onChange={(event) => workspace.setFilter({ q: event.target.value })}
            placeholder="Search names, notes, addresses, phones."
            aria-label="Search leads"
            autoComplete="off"
          />
          {state.filters.q ? (
            <button
              type="button"
              className="ws-search-clear"
              onClick={() => workspace.setFilter({ q: "" })}
              aria-label="Clear lead search"
            >
              <Icon name="x" size={14} />
            </button>
          ) : null}
        </label>

        <select
          className="select ws-filter-select"
          value={state.filters.website}
          onChange={(event) => workspace.setFilter({ website: event.target.value })}
          aria-label="Website filter"
        >
          {WEBSITE_OPTIONS.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          className="select ws-filter-select"
          value={state.filters.contact}
          onChange={(event) => workspace.setFilter({ contact: event.target.value })}
          aria-label="Contact filter"
        >
          {REPORT_CONTACT_FILTERS.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          className="select ws-filter-select"
          value={state.filters.outreach}
          onChange={(event) => workspace.setFilter({ outreach: event.target.value })}
          aria-label="Outreach filter"
        >
          {OUTREACH_OPTIONS.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          className="select ws-filter-select"
          value={state.filters.rating}
          onChange={(event) => workspace.setFilter({ rating: event.target.value })}
          aria-label="Rating filter"
        >
          {RATING_OPTIONS.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          className="select ws-filter-select"
          value={state.filters.reviews}
          onChange={(event) => workspace.setFilter({ reviews: event.target.value })}
          aria-label="Review count filter"
        >
          {REPORT_REVIEW_FILTERS.map((option) => (
            <option value={option.value} key={option.value}>
              {option.value === "all" ? "Any reviews" : `${option.label} reviews`}
            </option>
          ))}
        </select>

        <select
          className="select ws-filter-select"
          value={state.filters.sort}
          onChange={(event) => workspace.setFilter({ sort: event.target.value })}
          aria-label="Sort leads"
        >
          {REPORT_SORTS.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {active ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => workspace.resetFilters()}>
            Reset filters
          </button>
        ) : null}
      </section>

      <section className="ws-table-wrap">
        <div className="ws-table-scroll">
          <table className="ws-table">
            <thead>
              <tr>
                <th scope="col" className="ws-th-index">#</th>
                <th scope="col">Business</th>
                <th scope="col">Rating</th>
                <th scope="col">Contact</th>
                <th scope="col">Website</th>
                <th scope="col">Outreach</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {page.pageLeads.map((lead) => (
                <LeadRow key={lead.id} lead={lead} onOpen={workspace.openLead} />
              ))}
            </tbody>
          </table>
        </div>

        {!page.filtered.length ? (
          <div className="ws-table-empty">
            <Icon name="filter" size={22} />
            <strong>No leads match those filters.</strong>
            <p>Clear the search or widen the website, contact, and outreach filters.</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => workspace.resetFilters()}>
              Reset filters
            </button>
          </div>
        ) : (
          <footer className="ws-table-foot">
            <span className="mono">
              Showing {page.filtered.length ? page.start + 1 : 0}–{page.end} of{" "}
              {formatNumber(page.filtered.length)}
              {page.filtered.length !== leads.length
                ? ` · ${formatNumber(leads.length)} total`
                : ""}
            </span>
            <div className="ws-pagination">
              <button
                type="button"
                className="ws-icon-btn"
                onClick={() => workspace.setFilter({ page: page.page - 1 })}
                disabled={page.page <= 1}
                aria-label="Previous page"
              >
                <Icon name="chevron-left" size={16} />
              </button>
              <span className="mono">
                Page {page.page} / {page.totalPages}
              </span>
              <button
                type="button"
                className="ws-icon-btn"
                onClick={() => workspace.setFilter({ page: page.page + 1 })}
                disabled={page.page >= page.totalPages}
                aria-label="Next page"
              >
                <Icon name="chevron-right" size={16} />
              </button>
            </div>
          </footer>
        )}
      </section>

      {!saved ? (
        <div className="ws-save-banner">
          <div>
            <Icon name="cloud-check" size={18} />
            <div>
              <strong>Keep this report.</strong>
              <p>
                Saving writes the leads and their outreach marks to your Supabase library so they
                follow you to every device.
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => workspace.openSaveDialog()}>
            Save to library
          </button>
        </div>
      ) : null}
    </div>
  );
}
