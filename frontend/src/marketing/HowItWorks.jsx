import { Icon } from "../components/Icon.jsx";
import { CtaBand, MarketingLayout, PageHero, Reveal } from "./SiteChrome.jsx";

const STAGES = [
  {
    index: "01",
    kicker: "Brief",
    title: "Describe the territory.",
    copy:
      "A niche and a place are the only required fields. The brief remembers your last rating floor, review floor and website preference, so the second scan takes ten seconds.",
    points: [
      "1 to 500 places per run",
      "Rating floor and review floor enforced after the scrape",
      "Skip closed businesses, or keep them visible",
      "Filter to businesses without a website",
    ],
    visual: (
      <div className="how-form">
        <div className="how-field">
          <span>Niche</span>
          <strong>Boutique fitness studios</strong>
        </div>
        <div className="how-field">
          <span>Location</span>
          <strong>Brooklyn, NY</strong>
        </div>
        <div className="how-inline">
          <span className="pill">25+ reviews</span>
          <span className="pill">4+ stars</span>
          <span className="pill is-lime">Skip closed</span>
        </div>
      </div>
    ),
  },
  {
    index: "02",
    kicker: "Scan",
    title: "Watch the plot fill in.",
    copy:
      "The run happens on Apify. Lead Atlas polls its own server for progress, so the token never reaches a third-party script and the tab can close without losing the run.",
    points: [
      "A live count of places found",
      "An abort that signals Apify immediately",
      "A saved pointer to the run after a refresh",
      "A cost cap shown before the first dollar",
    ],
    visual: (
      <div className="how-progress">
        <div className="how-progress-top">
          <span>Reading Google Maps</span>
          <span>27 found</span>
        </div>
        <span className="how-track">
          <i style={{ width: "62%" }} />
        </span>
        <div className="how-steps">
          <span className="is-done">Queued</span>
          <span className="is-active">Reading</span>
          <span>Collect</span>
          <span>Report</span>
        </div>
      </div>
    ),
  },
  {
    index: "03",
    kicker: "Report",
    title: "Read it like a field report.",
    copy:
      "Leads arrive de-duplicated, numbered and normalized. The summary tells you how many are reachable, how many have a website, and what the average rating looks like.",
    points: [
      "Search across names, phones, notes and categories",
      "Filter by contact channel, website, rating and outreach state",
      "Sort by rating, reviews, name or last contacted",
      "A lead drawer for the full record and private note",
    ],
    visual: (
      <div className="how-table">
        {[
          ["01", "Greenpoint Strength", "4.9", "Phone + email"],
          ["02", "North 6th Pilates", "4.7", "Phone"],
          ["03", "Williamsburg Row", "4.5", "No website"],
        ].map(([rank, name, rating, contact]) => (
          <div className="how-table-row" key={name}>
            <span>{rank}</span>
            <strong>{name}</strong>
            <span>{rating} ★</span>
            <span>{contact}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    index: "04",
    kicker: "Work",
    title: "Keep the trail warm.",
    copy:
      "Outreach is the point. Tap a phone number to mark it reached, or open call mode and work the queue with single keys. Every mark lands in the saved report.",
    points: [
      "Four states: to contact, reached, follow up, do not contact",
      "Private notes up to 280 characters",
      "Durable sync queue for offline or interrupted writes",
      "Call mode with J/K navigation and C/F/X/U shortcuts",
    ],
    visual: (
      <div className="how-keys">
        {[
          ["C", "Reached"],
          ["F", "Follow up"],
          ["X", "Do not contact"],
          ["U", "To contact"],
          ["N", "Note"],
          ["J / K", "Next / previous"],
        ].map(([key, label]) => (
          <div key={key}>
            <kbd>{key}</kbd>
            <span>{label}</span>
          </div>
        ))}
      </div>
    ),
  },
];

export default function HowItWorks() {
  return (
    <MarketingLayout current="how">
      <PageHero
        kicker="How it works / Field manual"
        title={
          <>
            From a brief
            <br />
            to a <em>worked territory.</em>
          </>
        }
        lede="Lead Atlas is one loop with four stages. Nothing is hidden behind a second product, a credits wallet or a sales call. You bring the Apify key; the workspace keeps the trail."
        meta={[
          { value: "4", label: "stages" },
          { value: "2.6s", label: "progress poll" },
          { value: "4", label: "outreach states" },
          { value: "CSV/JSON", label: "export" },
        ]}
      />

      <section className="section">
        <div className="shell how-stack">
          {STAGES.map((stage, index) => (
            <Reveal key={stage.index} className="how-stage" delay={index * 40}>
              <div className="how-stage-copy">
                <span className="how-index">
                  {stage.index} / {stage.kicker}
                </span>
                <h2>{stage.title}</h2>
                <p>{stage.copy}</p>
                <ul className="check-list">
                  {stage.points.map((point) => (
                    <li key={point}>
                      <Icon name="check" /> {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="how-stage-visual">{stage.visual}</div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section-tight">
        <div className="shell">
          <Reveal className="section-head">
            <div>
              <span className="kicker">The edges / 05</span>
              <h2>
                What happens when
                <br />
                the day goes sideways.
              </h2>
            </div>
            <p>
              Real workspaces have closed laptops, flaky Wi-Fi and lists that arrive from
              somewhere else. These paths are built, not bolted on.
            </p>
          </Reveal>
          <div className="edge-grid">
            {[
              {
                icon: "refresh",
                title: "A closed tab",
                copy: "The active run pointer survives in this browser. Reopen the workspace and it reattaches to the same progress view or opens the finished report.",
              },
              {
                icon: "upload",
                title: "A list from somewhere else",
                copy: "Drop CSV, TSV, JSON or JSONL into the data desk. Columns are mapped by name, duplicates are merged, and the import becomes a normal report you can save.",
              },
              {
                icon: "wifi",
                title: "A flaky connection",
                copy: "Outreach marks write locally first, then enter a durable account-scoped queue. The queue retries with backoff and never overwrites a newer database mark.",
              },
              {
                icon: "script",
                title: "A script you keep rewriting",
                copy: "The script library saves to your account. Placeholders fill in the current lead, and the same script is available in the drawer, call sheet and call mode.",
              },
              {
                icon: "shield",
                title: "A schema that lags",
                copy: "If a project still rejects the follow-up state, the precise value is kept in the lead payload and a native fallback is written until the schema is upgraded.",
              },
              {
                icon: "download",
                title: "A need to leave",
                copy: "Export any report to CSV or JSON. Outreach status, contact date and notes travel with the file, so a round trip does not lose the work.",
              },
            ].map((edge, index) => (
              <Reveal key={edge.title} className="edge-card" delay={index * 40}>
                <span className="edge-icon">
                  <Icon name={edge.icon} />
                </span>
                <h3>{edge.title}</h3>
                <p>{edge.copy}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="shell">
          <Reveal>
            <div className="data-band">
              <div>
                <span className="kicker">Privacy / by architecture</span>
                <h2>Your rows. Your key. Your call.</h2>
                <p>
                  The local server holds no secrets. The Apify token is stored on your Supabase
                  profile behind owner-only row level security and cached in this browser for
                  boot. Saved reports, leads and scripts are scoped to your account. The browser
                  talks to Supabase directly; that is the one deliberate third-party path.
                </p>
              </div>
              <div className="data-list">
                {[
                  ["Token", "profiles.apify_token · owner-only"],
                  ["Reports", "lead_reports · RLS"],
                  ["Leads", "leads · RLS"],
                  ["Scripts", "script_libraries · RLS"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <CtaBand
        title={
          <>
            Bring a niche.
            <br />
            Leave with a call sheet.
          </>
        }
        secondary={{ label: "Check the pricing", href: "/pricing.html" }}
      />
    </MarketingLayout>
  );
}
