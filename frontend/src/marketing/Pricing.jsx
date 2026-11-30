import { Icon } from "../components/Icon.jsx";
import { CtaBand, MarketingLayout, PageHero, Reveal } from "./SiteChrome.jsx";

const FAQ = [
  {
    q: "Is Lead Atlas really free?",
    a: "The workspace is free. You connect your own Apify account, so you pay Apify directly for the Google Maps runs you start. There is no Lead Atlas subscription, seat fee or markup.",
  },
  {
    q: "What does a scan cost?",
    a: "Apify's public free-tier pay-per-event rates are roughly $0.004 per place, $0.002 per place detail, $0.002 per contact enrichment and $0.001 per filter, plus a $0.007 run start. A 40-place scan with contacts is usually a few cents, with a $0.50 minimum run charge. Paid Apify plans are cheaper. The workspace shows an estimate and a safety cap before you run.",
  },
  {
    q: "Where do my leads live?",
    a: "In your own Supabase project. The anon key is public by design; row level security is the boundary. Every report, lead row and script library is scoped to the signed-in account.",
  },
  {
    q: "Do I need to know SQL?",
    a: "Only once, to paste supabase/schema.sql into the Supabase SQL Editor. The file is idempotent and creates the tables, constraints and owner-only policies.",
  },
  {
    q: "Can I export my work?",
    a: "Yes. Any report exports to CSV or JSON, including outreach status, contact date and notes. The data desk can also import those files back in.",
  },
  {
    q: "Does it work on a phone?",
    a: "The workspace is responsive, but call mode is the phone-first surface. It is designed for one hand: large contact targets, a visible script and one-key status changes.",
  },
  {
    q: "What happens if a scan is still running?",
    a: "The workspace saves a pointer to the run. Close the tab, come back within a day, and it reattaches to the live progress view or opens the report if the run finished.",
  },
  {
    q: "Can I use the Vercel deployment?",
    a: "Yes. The same app ships as a stateless Vercel function with the frontend served statically. Self-update is disabled there; deploy by Git push or the Vercel CLI.",
  },
];

export default function Pricing() {
  return (
    <MarketingLayout current="pricing">
      <PageHero
        kicker="Pricing / The honest version"
        title={
          <>
            Free workspace.
            <br />
            <em>Metered map reads.</em>
          </>
        }
        lede="Lead Atlas does not resell Apify capacity. You connect your own key, see the estimate before a run, and pay Apify for what the actor actually does. Everything after the scrape is included."
        meta={[
          { value: "$0", label: "workspace" },
          { value: "$0.50", label: "Apify minimum run" },
          { value: "~$0.31", label: "typical 40-place scan" },
          { value: "500", label: "places per run" },
        ]}
      />

      <section className="section">
        <div className="shell">
          <div className="price-grid">
            <Reveal className="price-card">
              <span className="kicker">Workspace</span>
              <h3>The field instrument</h3>
              <div className="price-number">
                <strong>$0</strong>
                <span>forever</span>
              </div>
              <p>
                Accounts, saved reports, the lead library, outreach marks, notes, call scripts,
                call mode, imports and exports. No per-seat pricing, no report limit.
              </p>
              <ul className="check-list">
                <li>
                  <Icon name="check" /> Unlimited saved reports
                </li>
                <li>
                  <Icon name="check" /> Unlimited lead rows in your Supabase project
                </li>
                <li>
                  <Icon name="check" /> Outreach trail with durable sync
                </li>
                <li>
                  <Icon name="check" /> Script library + call mode
                </li>
                <li>
                  <Icon name="check" /> CSV / JSON import and export
                </li>
                <li>
                  <Icon name="check" /> Self-update on the local install
                </li>
              </ul>
              <a className="btn btn-primary btn-lg" href="/auth.html?mode=signup">
                Create your workspace
                <Icon name="arrow-right" />
              </a>
            </Reveal>

            <Reveal className="price-card is-feature" delay={80}>
              <span className="kicker">Apify usage</span>
              <h3>The map read</h3>
              <div className="price-number">
                <strong>~$0.31</strong>
                <span>typical 40-place scan</span>
              </div>
              <p>
                Billed by Apify to your own account at public pay-per-event rates. The estimate
                in the scan form uses these numbers; your plan may be cheaper.
              </p>
              <table className="rate-table">
                <tbody>
                  <tr>
                    <td>Place scraped</td>
                    <td>$0.004</td>
                  </tr>
                  <tr>
                    <td>Place details</td>
                    <td>$0.002</td>
                  </tr>
                  <tr>
                    <td>Contact enrichment</td>
                    <td>$0.002</td>
                  </tr>
                  <tr>
                    <td>Filter applied</td>
                    <td>$0.001</td>
                  </tr>
                  <tr>
                    <td>Run start</td>
                    <td>$0.007</td>
                  </tr>
                  <tr>
                    <td>Minimum run charge</td>
                    <td>$0.50</td>
                  </tr>
                </tbody>
              </table>
              <p className="price-fine">
                Estimates use public FREE-tier rates. Paid Apify plans are cheaper. The scan
                sets a safety cap before starting.
              </p>
            </Reveal>
          </div>

          <Reveal className="price-note" delay={120}>
            <Icon name="info" />
            <p>
              <strong>No markup, no shared key.</strong> Lead Atlas never proxies your scans
              through someone else's Apify account. Your token is stored on your Supabase
              profile and read only by your own server or function.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section-tight">
        <div className="shell">
          <Reveal className="section-head">
            <div>
              <span className="kicker">Questions / 02</span>
              <h2>
                The things
                <br />
                worth asking.
              </h2>
            </div>
            <p>
              If something here is still unclear, the setup docs cover the Supabase schema, the
              Apify key and the Vercel path end to end.
            </p>
          </Reveal>
          <div className="faq">
            {FAQ.map((item) => (
              <details key={item.q}>
                <summary>
                  {item.q}
                  <Icon name="chevron-down" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title={
          <>
            Start with one
            <br />
            honest scan.
          </>
        }
        copy="Connect your Apify key, run a 40-place brief, and decide from the report. The workspace is free either way."
        secondary={{ label: "Read how it works", href: "/how-it-works.html" }}
      />
    </MarketingLayout>
  );
}
