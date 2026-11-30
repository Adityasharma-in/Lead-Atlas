import { Icon } from "../components/Icon.jsx";
import { CtaBand, MarketingLayout, Reveal } from "./SiteChrome.jsx";

function MapGraphic() {
  return (
    <svg viewBox="0 0 640 520" role="img" aria-label="A stylised street map with lead pins">
      <defs>
        <pattern id="mapGrid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0v40" fill="none" stroke="rgba(231,243,232,.07)" strokeWidth="1" />
        </pattern>
        <linearGradient id="mapGlow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c9f65b" stopOpacity=".12" />
          <stop offset="1" stopColor="#c9f65b" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="640" height="520" fill="#080d09" />
      <rect width="640" height="520" fill="url(#mapGrid)" />
      <path d="M-20 380 C120 330 180 360 260 300 S420 210 660 250" fill="none" stroke="rgba(201,246,91,.16)" strokeWidth="46" />
      <path d="M-20 380 C120 330 180 360 260 300 S420 210 660 250" fill="none" stroke="rgba(201,246,91,.34)" strokeWidth="1.4" strokeDasharray="5 8" />
      <path d="M120 -20 C150 120 90 220 170 340 S250 470 300 540" fill="none" stroke="rgba(231,243,232,.1)" strokeWidth="26" />
      <path d="M470 -20 C440 100 520 180 500 320 S430 460 470 540" fill="none" stroke="rgba(231,243,232,.08)" strokeWidth="20" />
      <path d="M-20 120 C120 90 260 150 380 100 S560 60 660 110" fill="none" stroke="rgba(231,243,232,.07)" strokeWidth="14" />
      <path d="M40 470 C180 430 320 470 440 430 S580 400 660 430" fill="none" stroke="rgba(231,243,232,.06)" strokeWidth="18" />
      <path d="M-40 300 C80 270 200 290 280 250 S400 200 520 230 S620 280 680 260" fill="none" stroke="rgba(231,243,232,.05)" strokeWidth="2" />
      <path d="M200 520 C230 400 300 340 360 260 S450 120 520 -20" fill="none" stroke="rgba(231,243,232,.05)" strokeWidth="2" />
      <circle cx="392" cy="286" r="128" fill="url(#mapGlow)" />
      <g fill="rgba(231,243,232,.28)">
        <circle cx="162" cy="180" r="2" />
        <circle cx="222" cy="238" r="2" />
        <circle cx="312" cy="162" r="2" />
        <circle cx="450" cy="320" r="2" />
        <circle cx="528" cy="368" r="2" />
        <circle cx="356" cy="410" r="2" />
        <circle cx="250" cy="382" r="2" />
        <circle cx="560" cy="190" r="2" />
      </g>
      <g>
        <circle cx="320" cy="256" r="6" fill="#c9f65b" stroke="#060907" strokeWidth="2" />
        <circle cx="320" cy="256" r="17" fill="none" stroke="rgba(201,246,91,.3)" strokeWidth="1" />
        <circle cx="320" cy="256" r="32" fill="none" stroke="rgba(201,246,91,.13)" strokeWidth="1" />
      </g>
      <g fill="#c9f65b" stroke="#060907" strokeWidth="2">
        <circle cx="192" cy="208" r="4.5" />
        <circle cx="430" cy="196" r="4.5" />
        <circle cx="262" cy="344" r="4.5" />
        <circle cx="472" cy="362" r="4.5" />
        <circle cx="372" cy="132" r="4.5" />
        <circle cx="540" cy="290" r="4.5" />
      </g>
    </svg>
  );
}

const FEATURES = [
  {
    span: "is-wide",
    index: "01 / Scan",
    title: "A brief, not a form marathon.",
    copy:
      "Name the trade and the territory. Set a rating floor, a review floor and whether you want businesses without a website. The actor reads the map; the report lands already de-duplicated and numbered.",
    visual: (
      <div className="mini-code">
        niche: <b>dentists</b>
        <br />
        location: <b>Austin, TX</b>
        <br />
        min reviews: <b>25+</b> · no website: <b>off</b>
        <br />
        estimate: <b>$0.31</b> · cap: <b>$0.50</b>
      </div>
    ),
  },
  {
    span: "is-narrow",
    index: "02 / Work",
    title: "One call sheet. Four honest states.",
    copy:
      "To contact, reached out, follow up, do not contact. Tap a number to mark it called. The trail survives refreshes, other tabs and a closed laptop.",
    visual: (
      <div className="mini-tags">
        <span className="mini-tag is-active">To contact 34</span>
        <span className="mini-tag">Reached 12</span>
        <span className="mini-tag">Follow up 6</span>
        <span className="mini-tag">Do not contact 2</span>
      </div>
    ),
  },
  {
    span: "is-third",
    index: "03 / Save",
    title: "Your library, not ours.",
    copy:
      "Saved reports and every lead row live in your Supabase project behind row level security. Export CSV or JSON whenever you want the file.",
    visual: (
      <div className="mini-list">
        <div className="mini-list-row">
          <strong>Austin dentists</strong>
          <span>40 leads</span>
        </div>
        <div className="mini-list-row">
          <strong>Roofers · Dallas</strong>
          <span>68 leads</span>
        </div>
      </div>
    ),
  },
  {
    span: "is-third",
    index: "04 / Talk",
    title: "Scripts that know the lead.",
    copy:
      "Write a script once. Placeholders fill in the business, city, phone and category for whichever row is open — in the drawer or in call mode.",
    visual: (
      <div className="mini-code">
        Hi, this is [you] — is now a bad time?
        <br />
        I was looking at <b>{"{business}"}</b> in <b>{"{city}"}</b>…
      </div>
    ),
  },
  {
    span: "is-third",
    index: "05 / Import",
    title: "Bring the list you already have.",
    copy:
      "CSV, TSV, JSON or JSONL. Column names are mapped automatically, duplicates are merged, and outreach marks survive the round trip.",
    visual: (
      <div className="mini-tags">
        <span className="mini-tag is-active">CSV</span>
        <span className="mini-tag">TSV</span>
        <span className="mini-tag">JSON</span>
        <span className="mini-tag">JSONL</span>
      </div>
    ),
  },
];

const STEPS = [
  {
    title: "Brief the scan",
    copy: "Pick a niche and a place. Add a rating floor and a review floor. The cost estimate updates before you spend anything.",
    visual: (
      <div className="mini-list">
        <div className="mini-list-row">
          <span>niche</span>
          <strong>med spas</strong>
        </div>
        <div className="mini-list-row">
          <span>place</span>
          <strong>Scottsdale, AZ</strong>
        </div>
      </div>
    ),
  },
  {
    title: "Read the field report",
    copy: "Every lead gets a stable number, contact channels, rating, review count and a Google Maps link. Filter, sort and page without renumbering.",
    visual: (
      <div className="mini-list">
        <div className="mini-list-row">
          <strong>01 · Desert Bloom</strong>
          <span>4.8 ★ · 212</span>
        </div>
        <div className="mini-list-row">
          <strong>02 · Camelback Care</strong>
          <span>4.6 ★ · 98</span>
        </div>
      </div>
    ),
  },
  {
    title: "Work the call sheet",
    copy: "Save the report, open call mode, and move lead to lead with J / K. Mark reached, follow up or do not contact without leaving the keyboard.",
    visual: (
      <div className="mini-tags">
        <span className="mini-tag is-active">C reached</span>
        <span className="mini-tag">F follow up</span>
        <span className="mini-tag">X block</span>
        <span className="mini-tag">N note</span>
      </div>
    ),
  },
];

export default function Home() {
  return (
    <MarketingLayout current="home">
      <section className="hero">
        <div className="shell hero-grid">
          <Reveal className="hero-copy">
            <span className="kicker">Field instrument / Google Maps</span>
            <h1>
              Every business
              <br />
              on the map.
              <br />
              <span className="accent">One call sheet.</span>
            </h1>
            <p className="hero-lede">
              Lead Atlas turns a niche and a neighbourhood into a verified field report:
              phone numbers, emails, websites and a working outreach trail. Bring your own
              Apify key and keep every saved lead in your own account.
            </p>
            <div className="hero-actions">
              <a className="btn btn-primary btn-lg" href="/auth.html?mode=signup">
                Open the workspace
                <Icon name="arrow-right" />
              </a>
              <a className="btn btn-outline btn-lg" href="/how-it-works.html">
                See the workflow
              </a>
            </div>
            <div className="hero-proof">
              <span>
                <Icon name="key" size={14} /> Your Apify key
              </span>
              <span>
                <Icon name="shield" size={14} /> Your Supabase rows
              </span>
              <span>
                <Icon name="download" size={14} /> CSV / JSON anytime
              </span>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="console">
              <div className="console-bar">
                <span className="console-lights">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="console-title">Territory plot</span>
                <span className="console-coords">30.2672° N / 97.7431° W</span>
              </div>
              <div className="console-map">
                <MapGraphic />
                <span className="scan-line" />
                <div className="map-card is-lead">
                  <div className="map-card-top">
                    <span className="mono">Lead / 014</span>
                    <span className="pill is-lime">
                      <span className="dot" /> New
                    </span>
                  </div>
                  <h4>Eastside Dental Studio</h4>
                  <p>Dentist · Austin, TX · 4.8 ★</p>
                  <div className="contact-row">
                    <Icon name="phone" size={11} /> (512) 555-0142
                  </div>
                </div>
                <div className="map-card is-library">
                  <div className="map-card-top">
                    <span className="mono">Library</span>
                    <Icon name="library" size={12} />
                  </div>
                  <h4>3 reports saved</h4>
                  <p>142 leads · 38 reached</p>
                  <div className="contact-row">
                    <span className="dot" style={{ color: "var(--lime)" }} /> Sync quiet
                  </div>
                </div>
                <span className="map-pin p1" />
                <span className="map-pin p2" />
                <span className="map-pin p3" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="metric-band">
        <div className="shell metric-band-grid">
          {[
            ["500", "places per scan"],
            ["4", "outreach states"],
            ["0", "seat fees"],
            ["1", "call sheet"],
          ].map(([value, label]) => (
            <div className="metric-cell" key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <Reveal className="section-head">
            <div>
              <span className="kicker">The instrument / 02</span>
              <h2>
                Built for the
                <br />
                <em>unglamorous middle.</em>
              </h2>
            </div>
            <p>
              Scraping is the easy part. The work is everything after the export: knowing who
              you called, what they said, and which lead deserves the next five minutes.
            </p>
          </Reveal>

          <div className="bento">
            {FEATURES.map((feature, index) => (
              <Reveal key={feature.title} className={`feature ${feature.span}`} delay={index * 50}>
                <span className="feature-index">{feature.index}</span>
                <h3>{feature.title}</h3>
                <p>{feature.copy}</p>
                <div className="feature-visual">{feature.visual}</div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="shell split-band">
          <Reveal className="split-copy">
            <span className="kicker">The call sheet / 03</span>
            <h2>
              Stop reading the
              <br />
              same row twice.
            </h2>
            <p>
              Each lead carries one visible state and one private note. Marking a phone number
              called writes through to the saved row, queues offline changes, and survives a
              refresh. Filters can hide everyone you have already reached.
            </p>
            <ul className="check-list">
              <li>
                <Icon name="check" /> Tap-to-call marks the lead reached
              </li>
              <li>
                <Icon name="check" /> Follow up keeps the original call date
              </li>
              <li>
                <Icon name="check" /> Do not contact stays off the call queue
              </li>
              <li>
                <Icon name="check" /> Notes sync with the same durable queue
              </li>
            </ul>
            <a className="text-link" href="/how-it-works.html">
              Read the full workflow <Icon name="arrow-right" />
            </a>
          </Reveal>
          <Reveal className="split-panel" delay={100}>
            <div className="sheet-mock">
              <div className="sheet-mock-head">
                <span>Dentists · Austin</span>
                <span className="pill is-lime">34 open</span>
              </div>
              {[
                ["01", "Eastside Dental Studio", "4.8", "called"],
                ["02", "Cedar Park Smiles", "4.6", "open"],
                ["03", "Barton Creek Dental", "4.9", "follow"],
                ["04", "Mueller Family Dental", "4.4", "blocked"],
                ["05", "South Congress Smiles", "4.7", "open"],
              ].map(([rank, name, rating, state]) => (
                <div className="sheet-mock-row" key={name}>
                  <span className="sheet-rank">{rank}</span>
                  <span className="sheet-name">{name}</span>
                  <span className="sheet-rating">{rating} ★</span>
                  <span className={`sheet-mark is-${state}`}>
                    {state === "called" ? "Reached" : state === "follow" ? "Follow up" : state === "blocked" ? "Blocked" : "To contact"}
                  </span>
                </div>
              ))}
              <div className="sheet-mock-foot">
                <span>12 of 40 reached</span>
                <span className="sheet-progress">
                  <i style={{ width: "30%" }} />
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="shell">
          <Reveal className="section-head">
            <div>
              <span className="kicker">The loop / 04</span>
              <h2>
                Three moves.
                <br />
                Then the next block.
              </h2>
            </div>
            <p>
              The workspace is deliberately narrow. Scan, read, work. Everything else — accounts,
              imports, scripts — exists to keep that loop from breaking.
            </p>
          </Reveal>
          <div className="steps">
            {STEPS.map((step, index) => (
              <Reveal key={step.title} className="step" delay={index * 70}>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
                <div className="step-visual">{step.visual}</div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="shell">
          <Reveal>
            <div className="trust-band">
              <div className="trust-item">
                <Icon name="shield" />
                <div>
                  <strong>Row level security</strong>
                  <span>Every report and lead row is scoped to your account.</span>
                </div>
              </div>
              <div className="trust-item">
                <Icon name="key" />
                <div>
                  <strong>Your Apify key</strong>
                  <span>Stored in your profile, cached for boot, cleared on sign-out.</span>
                </div>
              </div>
              <div className="trust-item">
                <Icon name="download" />
                <div>
                  <strong>No lock-in</strong>
                  <span>CSV and JSON exports include the outreach trail.</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <CtaBand />
    </MarketingLayout>
  );
}
