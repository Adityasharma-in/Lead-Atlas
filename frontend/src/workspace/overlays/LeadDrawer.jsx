import { useEffect } from "react";
import { Icon } from "../../components/Icon.jsx";
import {
  OUTREACH,
  drawerLead,
  useWorkspace,
  workspace,
} from "../store.js";
import {
  formatNumber,
  phoneHref,
  safeUrl,
} from "../../lib/format.js";
import { OutreachPill, useEscape } from "../ui.jsx";

const STATUS_ACTIONS = [
  { status: OUTREACH.TODO, label: "To contact", icon: "circle" },
  { status: OUTREACH.CONTACTED, label: "Reached out", icon: "check" },
  { status: OUTREACH.FOLLOW_UP, label: "Follow up", icon: "clock" },
  { status: OUTREACH.DO_NOT_CONTACT, label: "Do not contact", icon: "ban" },
];

function syncLabel(lead) {
  if (lead.outreachSyncState === "pending") return "Syncing to library…";
  if (lead.outreachSyncState === "error") return "Saved here; library sync retrying";
  if (lead.outreachSource === "saved") return "Synced to your library";
  if (lead.outreachSource === "file") return "Restored from the imported file";
  return "Saved in this browser only";
}

export default function LeadDrawer() {
  const state = useWorkspace();
  const lead = drawerLead();

  useEscape(Boolean(lead), () => workspace.closeLead());

  useEffect(() => {
    if (!lead) return undefined;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [Boolean(lead)]);

  if (!lead) return null;

  const phones = lead.phones?.length ? lead.phones : lead.phone ? [lead.phone] : [];
  const emails = lead.emails?.length ? lead.emails : lead.email ? [lead.email] : [];
  const website = safeUrl(lead.website);
  const maps = safeUrl(lead.mapsUrl);
  const status = lead.outreachStatus || OUTREACH.TODO;
  const note = state.drawerNoteDraft ?? lead.outreachNote ?? "";

  return (
    <div
      className="ws-drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-drawer-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) workspace.closeLead();
      }}
    >
      <aside className="ws-drawer-panel">
        <header className="ws-drawer-head">
          <div>
            <span className="ws-kicker mono">Lead / {lead.index ? `#${lead.index}` : "Field record"}</span>
            <h2 id="lead-drawer-title">{lead.name}</h2>
            <p>
              {[lead.category, lead.city].filter(Boolean).join(" · ") || "Business"}
              {typeof lead.rating === "number" ? (
                <span className="ws-drawer-rating">
                  <Icon name="star" size={12} />
                  {lead.rating.toFixed(1)}
                  <small>({formatNumber(lead.reviewsCount || 0)})</small>
                </span>
              ) : null}
            </p>
          </div>
          <button
            type="button"
            className="ws-icon-btn"
            onClick={() => workspace.closeLead()}
            aria-label="Close lead"
          >
            <Icon name="x" size={18} />
          </button>
        </header>

        <div className="ws-drawer-body">
          <section className="ws-drawer-section">
            <div className="ws-drawer-section-head">
              <span className="mono">Outreach</span>
              <OutreachPill status={status} label={lead.outreachStatusLabel} />
            </div>
            <div className="ws-status-actions" role="group" aria-label="Set outreach status">
              {STATUS_ACTIONS.map((action) => (
                <button
                  type="button"
                  key={action.status}
                  className={status === action.status ? "is-active" : ""}
                  onClick={() => workspace.setLeadStatus(lead.id, action.status)}
                  aria-pressed={status === action.status}
                >
                  <Icon name={action.icon} size={14} />
                  {action.label}
                </button>
              ))}
            </div>
            <p className="ws-drawer-sync">
              <Icon
                name={
                  lead.outreachSyncState === "pending"
                    ? "refresh"
                    : lead.outreachSyncState === "error"
                      ? "alert"
                      : "cloud-check"
                }
                size={13}
              />
              {syncLabel(lead)}
              {lead.contactedAt ? ` · ${new Date(lead.contactedAt).toLocaleDateString()}` : ""}
            </p>
          </section>

          <section className="ws-drawer-section">
            <div className="ws-drawer-section-head">
              <span className="mono">Contact</span>
              {phones.length ? (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => workspace.markLeadCalled(lead)}
                >
                  Mark called
                </button>
              ) : null}
            </div>

            <div className="ws-contact-list">
              {phones.map((phone, index) => (
                <a
                  key={`phone-${index}`}
                  className="ws-contact-row"
                  href={`tel:${phoneHref(phone)}`}
                  onClick={() => workspace.markLeadCalled(lead)}
                >
                  <span className="ws-contact-kind">
                    <Icon name="phone" size={15} />
                    Phone
                  </span>
                  <span className="ws-contact-value">{phone}</span>
                  <Icon name="arrow-up-right" size={14} />
                </a>
              ))}
              {emails.map((email, index) => (
                <a
                  key={`email-${index}`}
                  className="ws-contact-row"
                  href={`mailto:${email}`}
                >
                  <span className="ws-contact-kind">
                    <Icon name="mail" size={15} />
                    Email
                  </span>
                  <span className="ws-contact-value">{email}</span>
                  <Icon name="arrow-up-right" size={14} />
                </a>
              ))}
              {website ? (
                <a
                  className="ws-contact-row"
                  href={website}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="ws-contact-kind">
                    <Icon name="globe" size={15} />
                    Website
                  </span>
                  <span className="ws-contact-value">{lead.domain || website}</span>
                  <Icon name="arrow-up-right" size={14} />
                </a>
              ) : null}
              {lead.address ? (
                <a
                  className="ws-contact-row"
                  href={maps || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lead.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="ws-contact-kind">
                    <Icon name="map-pin" size={15} />
                    Address
                  </span>
                  <span className="ws-contact-value">{lead.address}</span>
                  <Icon name="arrow-up-right" size={14} />
                </a>
              ) : null}
              {!phones.length && !emails.length && !website ? (
                <p className="ws-drawer-none">
                  No phone, email, or website was listed for this business.
                </p>
              ) : null}
            </div>

            {lead.socials?.length ? (
              <div className="ws-socials">
                {lead.socials.map((social, index) => {
                  const href = safeUrl(social.url);
                  return href ? (
                    <a
                      key={`${social.url}-${index}`}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pill"
                    >
                      {social.label || social.network || "Social"}
                      <Icon name="arrow-up-right" size={11} />
                    </a>
                  ) : null;
                })}
              </div>
            ) : null}
          </section>

          <section className="ws-drawer-section">
            <div className="ws-drawer-section-head">
              <span className="mono">Note</span>
              <span className="mono">{note.length} / 280</span>
            </div>
            <textarea
              className="textarea ws-note-input"
              value={note}
              onChange={(event) => workspace.setDrawerNote(event.target.value)}
              placeholder="Who answered, what they said, when to call back."
              maxLength={280}
              rows={4}
            />
            <div className="ws-note-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => workspace.saveDrawerNote()}
                disabled={note === (lead.outreachNote || "")}
              >
                <Icon name="save" size={14} />
                Save note
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => workspace.openCallSheet(lead.id)}
              >
                <Icon name="phone" size={14} />
                Call sheet
              </button>
            </div>
          </section>

          <section className="ws-drawer-section ws-drawer-meta">
            <div>
              <span className="mono">Source</span>
              <strong>
                {lead.outreachSource === "saved"
                  ? "Saved library row"
                  : lead.outreachSource === "file"
                    ? "Imported file"
                    : "Live scan / browser"}
              </strong>
            </div>
            <div>
              <span className="mono">Place id</span>
              <strong className="mono">{lead.placeId || "—"}</strong>
            </div>
            <div>
              <span className="mono">Scraped</span>
              <strong>
                {lead.scrapedAt ? new Date(lead.scrapedAt).toLocaleDateString() : "—"}
              </strong>
            </div>
          </section>
        </div>

        <footer className="ws-drawer-foot">
          {maps ? (
            <a className="btn btn-outline btn-sm" href={maps} target="_blank" rel="noopener noreferrer">
              <Icon name="map-pin" size={14} />
              Google Maps
            </a>
          ) : null}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => workspace.closeLead()}>
            Close
          </button>
        </footer>
      </aside>
    </div>
  );
}
