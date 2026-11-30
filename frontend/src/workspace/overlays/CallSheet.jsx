import { useEffect, useState } from "react";
import { Icon } from "../../components/Icon.jsx";
import {
  callSheetLead,
  callSheetScript,
  useWorkspace,
  workspace,
} from "../store.js";
import { formatNumber, phoneHref, safeUrl } from "../../lib/format.js";
import {
  fillScriptTemplate,
  scriptContextFor,
} from "../../../../public/scripts-core.js";
import { CopyButton, Modal, OutreachPill, Switch } from "../ui.jsx";

export default function CallSheet() {
  const state = useWorkspace();
  const lead = callSheetLead();
  const script = callSheetScript();
  const [includeBlocked, setIncludeBlocked] = useState(false);

  useEffect(() => {
    if (state.dialogs.callSheet) setIncludeBlocked(false);
  }, [state.dialogs.callSheet]);

  if (!lead) {
    return (
      <Modal
        open={state.dialogs.callSheet}
        onClose={() => workspace.closeCallSheet()}
        kicker="Outreach / Call sheet"
        title="Lead not found"
      >
        <p className="ws-muted">That lead is no longer in the open report.</p>
      </Modal>
    );
  }

  const context = scriptContextFor({ lead, query: state.results?.query });
  const filled = script ? fillScriptTemplate(script.body, context) : "";
  const phones = lead.phones?.length ? lead.phones : lead.phone ? [lead.phone] : [];
  const emails = lead.emails?.length ? lead.emails : lead.email ? [lead.email] : [];
  const website = safeUrl(lead.website);
  const status = lead.outreachStatus || "to-contact";

  return (
    <Modal
      open={state.dialogs.callSheet}
      onClose={() => workspace.closeCallSheet()}
      kicker="Outreach / Call sheet"
      title={lead.name}
      className="ws-call-sheet"
      foot={
        <>
          <span className="mono">Arrow keys and shortcuts work inside call mode.</span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => workspace.startCallMode({ leadId: lead.id, includeBlocked })}
          >
            <Icon name="phone" size={16} />
            Start call mode
          </button>
        </>
      }
    >
      <div className="ws-call-sheet-grid">
        <section className="ws-call-sheet-lead">
          <div className="ws-call-sheet-lead-head">
            <OutreachPill status={status} label={lead.outreachStatusLabel} />
            {typeof lead.rating === "number" ? (
              <span className="ws-call-sheet-rating">
                <Icon name="star" size={12} />
                {lead.rating.toFixed(1)} · {formatNumber(lead.reviewsCount || 0)} reviews
              </span>
            ) : null}
          </div>

          <p className="ws-call-sheet-category">
            {[lead.category, lead.city].filter(Boolean).join(" · ") || "Business"}
          </p>

          {phones.length ? (
            <a
              className="ws-call-sheet-phone"
              href={`tel:${phoneHref(phones[0])}`}
              onClick={() => workspace.markLeadCalled(lead)}
            >
              <Icon name="phone" size={18} />
              {phones[0]}
            </a>
          ) : (
            <span className="ws-call-sheet-no-phone">No phone listed</span>
          )}

          <div className="ws-call-sheet-facts">
            {emails[0] ? (
              <a href={`mailto:${emails[0]}`}>
                <Icon name="mail" size={14} />
                {emails[0]}
              </a>
            ) : null}
            {website ? (
              <a href={website} target="_blank" rel="noopener noreferrer">
                <Icon name="globe" size={14} />
                {lead.domain || "Website"}
              </a>
            ) : (
              <span className="ws-no-site mono">No website</span>
            )}
            {lead.address ? (
              <span>
                <Icon name="map-pin" size={14} />
                {lead.address}
              </span>
            ) : null}
          </div>

          {lead.outreachNote ? (
            <div className="ws-call-sheet-note">
              <span className="mono">Last note</span>
              <p>{lead.outreachNote}</p>
            </div>
          ) : null}
        </section>

        <section className="ws-call-sheet-script">
          <div className="ws-call-sheet-script-head">
            <span className="mono">Script</span>
            {state.scripts.store.scripts.length ? (
              <select
                className="select"
                value={script?.id || ""}
                onChange={(event) => workspace.setCallSheetScript(event.target.value)}
                aria-label="Choose a call script"
              >
                {state.scripts.store.scripts.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.title}
                    {state.scripts.store.activeId === item.id ? " (default)" : ""}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          {script ? (
            <>
              <pre className="ws-call-sheet-script-body">{filled || "This script is empty."}</pre>
              <div className="ws-call-sheet-script-actions">
                <CopyButton value={filled} label="Copy script" className="btn btn-outline btn-sm" />
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    workspace.closeCallSheet();
                    workspace.setView("scripts");
                  }}
                >
                  Edit scripts
                </button>
              </div>
            </>
          ) : (
            <div className="ws-call-sheet-script-empty">
              <p>No call script yet. Write one so the words are ready when the phone is answered.</p>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  workspace.closeCallSheet();
                  workspace.setView("scripts");
                }}
              >
                <Icon name="script" size={14} />
                Write a script
              </button>
            </div>
          )}

          <div className="ws-call-sheet-options">
            <Switch
              id="call-sheet-blocked"
              checked={includeBlocked}
              onChange={setIncludeBlocked}
              label="Include do-not-contact leads in the session"
            />
          </div>
        </section>
      </div>
    </Modal>
  );
}
