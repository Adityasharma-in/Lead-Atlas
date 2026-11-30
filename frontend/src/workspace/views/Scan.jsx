import { useState } from "react";
import { Icon } from "../../components/Icon.jsx";
import {
  estimateForBrief,
  keyLabel,
  useWorkspace,
  workspace,
} from "../store.js";
import { formatNumber, money } from "../../lib/format.js";
import { Field, SectionHead, Segmented, Switch } from "../ui.jsx";

const WEBSITE_OPTIONS = [
  { value: "allPlaces", label: "Any listing" },
  { value: "withWebsite", label: "Has website" },
  { value: "withoutWebsite", label: "No website" },
];

export default function Scan() {
  const state = useWorkspace();
  const [errors, setErrors] = useState({});
  const brief = state.brief;
  const estimate = estimateForBrief(brief, state.config);
  const limits = state.config.limits || { minResults: 1, maxResults: 500 };
  const keyReady = Boolean(state.key.token) && state.key.status !== "invalid";
  const hasDraft = Boolean(brief.niche.trim() || brief.location.trim());

  function patch(value) {
    workspace.setBrief(value);
    if (errors.niche || errors.location) {
      setErrors((current) => ({ ...current, ...value, niche: "", location: "" }));
    }
  }

  function submit(event) {
    event.preventDefault();
    const niche = brief.niche.replace(/\s+/g, " ").trim();
    const location = brief.location.replace(/\s+/g, " ").trim();
    const next = {};
    if (niche.length < 2) {
      next.niche = "Enter a business type, niche, or business name (at least 2 characters).";
    }
    if (location.length < 2) {
      next.location = "Enter a city, region, country, or full address (at least 2 characters).";
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    workspace.startScan();
  }

  return (
    <div className="ws-view ws-scan">
      <header className="ws-view-hero">
        <div>
          <span className="ws-kicker mono">Scanner / Field brief</span>
          <h1>
            Chart a <em>territory.</em>
          </h1>
          <p>
            Name the trade and the ground. Apify reads Google Maps; the report lands here with
            phones, emails, and websites already sorted.
          </p>
        </div>
        <div className="ws-brief-stamp">
          <span className={`ws-brief-stamp-dot ${hasDraft ? "is-live" : ""}`.trim()} />
          <span className="mono">{hasDraft ? "Draft brief" : "Blank brief"}</span>
        </div>
      </header>

      <div className="ws-scan-grid">
        <form className="ws-panel ws-scan-form" onSubmit={submit} noValidate>
          <div className="ws-scan-form-head">
            <SectionHead kicker="Step 01" title="The brief">
              Two facts are enough to start: what to look for and where.
            </SectionHead>
          </div>

          <div className="ws-form-grid">
            <Field
              label="Business type, niche, or name"
              htmlFor="scan-niche"
              error={errors.niche}
              hint="A trade, category, or a specific business name to find."
            >
              <input
                id="scan-niche"
                className={`input ${errors.niche ? "is-invalid" : ""}`.trim()}
                value={brief.niche}
                onChange={(event) => patch({ niche: event.target.value })}
                placeholder="Coffee shops, plumbers, Acme Plumbing"
                autoComplete="off"
                maxLength={120}
              />
            </Field>

            <Field
              label="City, region, or address"
              htmlFor="scan-location"
              error={errors.location}
              hint="City, region, country, or a full street address."
            >
              <input
                id="scan-location"
                className={`input ${errors.location ? "is-invalid" : ""}`.trim()}
                value={brief.location}
                onChange={(event) => patch({ location: event.target.value })}
                placeholder="Austin, TX"
                autoComplete="off"
                maxLength={160}
              />
            </Field>
          </div>

          <Field
            label="Website filter"
            hint={
              brief.websiteFilter === "withoutWebsite"
                ? "Contact enrichment is skipped for no-website listings."
                : "Filter listings before Apify spends a place credit."
            }
          >
            <Segmented
              label="Website filter"
              value={brief.websiteFilter}
              onChange={(value) => patch({ websiteFilter: value })}
              options={WEBSITE_OPTIONS}
            />
          </Field>

          <div className="ws-form-row">
            <Field label="Maximum places" htmlFor="scan-results">
              <div className="ws-range-row">
                <input
                  id="scan-results"
                  type="range"
                  min={limits.minResults || 1}
                  max={limits.maxResults || 500}
                  step="1"
                  value={brief.maxResults}
                  onChange={(event) => patch({ maxResults: Number(event.target.value) })}
                />
                <output className="ws-range-output mono" htmlFor="scan-results">
                  {formatNumber(brief.maxResults)}
                </output>
              </div>
              <p className="ws-field-hint">
                Apify may return fewer if the area has fewer matches. Cap is{" "}
                {formatNumber(limits.maxResults || 500)}.
              </p>
            </Field>
          </div>

          <div className="ws-form-grid">
            <Field label="Minimum rating" htmlFor="scan-stars">
              <select
                id="scan-stars"
                className="select"
                value={brief.minStars}
                onChange={(event) => patch({ minStars: event.target.value })}
              >
                {(state.config.minStars || []).map((option) => (
                  <option value={option.value} key={option.value || "any"}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Minimum reviews" htmlFor="scan-reviews">
              <select
                id="scan-reviews"
                className="select"
                value={brief.minReviews}
                onChange={(event) => patch({ minReviews: event.target.value })}
              >
                {(state.config.minReviews || []).map((option) => (
                  <option value={option.value} key={option.value || "any"}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="ws-switch-stack">
            <Switch
              id="scan-contacts"
              checked={brief.includeContacts && brief.websiteFilter !== "withoutWebsite"}
              disabled={brief.websiteFilter === "withoutWebsite"}
              onChange={(checked) => patch({ includeContacts: checked })}
              label="Include email and phone enrichment"
            />
            <Switch
              id="scan-closed"
              checked={brief.skipClosed}
              onChange={(checked) => patch({ skipClosed: checked })}
              label="Skip permanently and temporarily closed places"
            />
          </div>

          <div className="ws-scan-submit">
            <div className={`ws-scan-key ${state.key.status}`.trim()}>
              <span className={`ws-key-dot ${state.key.status}`.trim()} aria-hidden="true" />
              <span>
                {keyReady ? (
                  <>
                    Apify connected{state.key.account?.username ? ` as @${state.key.account.username}` : ""}
                  </>
                ) : (
                  <>
                    {state.key.status === "invalid"
                      ? "Apify rejected the saved key"
                      : "No Apify key connected yet"}
                  </>
                )}
              </span>
              <button type="button" className="text-link" onClick={() => workspace.openKeyDialog()}>
                {keyReady ? "Replace" : "Connect key"}
              </button>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg ws-run-btn"
              disabled={Boolean(state.running)}
            >
              <Icon name="radar" size={18} />
              {state.running
                ? "A scan is already running"
                : keyReady
                  ? "Start the scan"
                  : "Connect key and scan"}
              <span className="ws-run-btn-cost mono">{money(estimate.estimate)}</span>
            </button>
          </div>
        </form>

        <aside className="ws-scan-aside">
          <section className="ws-panel ws-estimate">
            <span className="ws-kicker mono">Step 02 / Estimate</span>
            <div className="ws-estimate-main">
              <span className="mono">Estimated cost</span>
              <strong>{money(estimate.estimate)}</strong>
              <small>
                {formatNumber(estimate.maxResults)} places × ${estimate.perPlace.toFixed(3)} +{" "}
                ${estimate.start.toFixed(3)} start
              </small>
            </div>
            <dl className="ws-estimate-list">
              <div>
                <dt>Places</dt>
                <dd>{formatNumber(estimate.maxResults)}</dd>
              </div>
              <div>
                <dt>Per place</dt>
                <dd>${estimate.perPlace.toFixed(3)}</dd>
              </div>
              <div>
                <dt>Start fee</dt>
                <dd>${estimate.start.toFixed(3)}</dd>
              </div>
              <div>
                <dt>Safety cap</dt>
                <dd>{money(estimate.cap)}</dd>
              </div>
            </dl>
            <p className="ws-estimate-note">
              The cap is the most this run can charge. Apify bills your own account; Lead Atlas
              never holds the token server-side.
            </p>
          </section>

          <section className="ws-panel ws-scan-tips">
            <SectionHead kicker="Field notes" title="Before you run">
              A tighter brief makes a cleaner call list.
            </SectionHead>
            <ul className="ws-tip-list">
              <li>
                <Icon name="target" size={15} />
                <span>
                  <strong>Start with one trade.</strong> “Dentists” beats “health businesses.”
                </span>
              </li>
              <li>
                <Icon name="map-pin" size={15} />
                <span>
                  <strong>Use a city, not a country.</strong> A smaller map returns fewer duplicates.
                </span>
              </li>
              <li>
                <Icon name="phone" size={15} />
                <span>
                  <strong>No website is the signal.</strong> Filter those listings when the offer is a
                  site or a listing cleanup.
                </span>
              </li>
              <li>
                <Icon name="shield" size={15} />
                <span>
                  <strong>Keep the tab open.</strong> Progress is polled right here, not on the server.
                </span>
              </li>
            </ul>
          </section>

          <section className="ws-panel ws-import-teaser">
            <span className="ws-desk-icon">
              <Icon name="upload" size={18} />
            </span>
            <div>
              <strong>Already have a lead file?</strong>
              <p>Bring a CSV or JSON export into the same desk and keep its outreach marks.</p>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => workspace.setView("data")}>
                Open the data desk
                <Icon name="arrow-right" size={14} />
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
