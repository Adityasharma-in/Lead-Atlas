import { useEffect } from "react";
import { Icon } from "../../components/Icon.jsx";
import {
  CALL_NOTE_PRESETS,
  OUTREACH,
  callModeLead,
  callModeScript,
  outreachSummary,
  useWorkspace,
  workspace,
} from "../store.js";
import { formatNumber, phoneHref } from "../../lib/format.js";
import {
  fillScriptTemplate,
  scriptContextFor,
} from "../../../../public/scripts-core.js";
import { OutreachPill, ProgressBar } from "../ui.jsx";

const SHORTCUTS = [
  ["J / →", "Next"],
  ["K / ←", "Back"],
  ["C", "Reached"],
  ["F", "Follow up"],
  ["X", "Do not contact"],
  ["U", "Undo mark"],
  ["N", "Note"],
  ["Esc", "Close"],
];

export default function CallMode() {
  const state = useWorkspace();
  const callMode = state.callMode;
  const lead = callModeLead();
  const script = callModeScript();
  const outreach = outreachSummary();

  useEffect(() => {
    if (!callMode.open) return undefined;
    const handler = (event) => workspace.handleCallModeShortcut(event);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [callMode.open]);

  useEffect(() => {
    if (!callMode.open) return undefined;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [callMode.open]);

  if (!callMode.open) return null;

  const total = callMode.queue.length;
  const position = callMode.complete ? total : callMode.index + 1;
  const progress = total ? (position / total) * 100 : 0;
  const status = lead?.outreachStatus || OUTREACH.TODO;
  const context = scriptContextFor({ lead, query: state.results?.query });
  const filled = script ? fillScriptTemplate(script.body, context) : "";
  const phones = lead?.phones?.length ? lead.phones : lead?.phone ? [lead.phone] : [];

  return (
    <div className="ws-callmode" role="dialog" aria-modal="true" aria-label="Call mode">
      <header className="ws-callmode-head">
        <div className="ws-callmode-brand">
          <span className="ws-callmode-mark">
            <Icon name="phone" size={18} />
          </span>
          <div>
            <span className="mono">Call mode</span>
            <strong>
              {callMode.complete ? "Session summary" : `${position} of ${formatNumber(total)}`}
            </strong>
          </div>
        </div>
        <div className="ws-callmode-head-actions">
          {total ? (
            <span className="ws-callmode-progress mono">
              {formatNumber(outreach.contacted + outreach.followUp)} reached ·{" "}
              {formatNumber(outreach.toContact)} left
            </span>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => workspace.closeCallMode()}
          >
            <Icon name="x" size={16} />
            End session
          </button>
        </div>
      </header>

      <div className="ws-callmode-progress">
        <ProgressBar value={progress} label="Call session progress" />
      </div>

      {callMode.complete ? (
        <div className="ws-callmode-complete">
          <span className="ws-callmode-complete-icon">
            <Icon name="check" size={30} />
          </span>
          <span className="ws-kicker mono">Session complete</span>
          <h1>That is the whole queue.</h1>
          <p>
            Every lead in the current filter has been through the session. Marks are saved to the
            library as you go.
          </p>
          <div className="ws-callmode-complete-stats">
            <div>
              <span className="mono">Reached</span>
              <strong>{formatNumber(outreach.contacted + outreach.followUp)}</strong>
            </div>
            <div>
              <span className="mono">To contact</span>
              <strong>{formatNumber(outreach.toContact)}</strong>
            </div>
            <div>
              <span className="mono">Blocked</span>
              <strong>{formatNumber(outreach.doNotContact)}</strong>
            </div>
          </div>
          <div className="ws-callmode-complete-actions">
            <button type="button" className="btn btn-primary" onClick={() => workspace.restartCallMode()}>
              <Icon name="refresh" size={16} />
              Run the queue again
            </button>
            <button type="button" className="btn btn-outline" onClick={() => workspace.closeCallMode()}>
              Back to the report
            </button>
          </div>
        </div>
      ) : lead ? (
        <div className="ws-callmode-grid">
          <section className="ws-callmode-lead">
            <div className="ws-callmode-lead-top">
              <span className="mono">Lead {position} / {formatNumber(total)}</span>
              <OutreachPill status={status} label={lead.outreachStatusLabel} />
            </div>
            <h1>{lead.name}</h1>
            <p className="ws-callmode-category">
              {[lead.category, lead.city].filter(Boolean).join(" · ") || "Business"}
            </p>

            {phones.length ? (
              <a
                className="ws-callmode-phone"
                href={`tel:${phoneHref(phones[0])}`}
                onClick={() => workspace.markLeadCalled(lead)}
              >
                <Icon name="phone" size={22} />
                <span>{phones[0]}</span>
                <small>Tap to call · marks reached out</small>
              </a>
            ) : (
              <div className="ws-callmode-phone is-empty">
                <Icon name="phone" size={22} />
                <span>No phone listed</span>
                <small>Use the email or website in the report.</small>
              </div>
            )}

            <div className="ws-callmode-facts">
              {lead.emails?.[0] ? (
                <a href={`mailto:${lead.emails[0]}`}>
                  <Icon name="mail" size={14} />
                  {lead.emails[0]}
                </a>
              ) : null}
              {lead.website ? (
                <a href={lead.website} target="_blank" rel="noopener noreferrer">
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
              {typeof lead.rating === "number" ? (
                <span>
                  <Icon name="star" size={14} />
                  {lead.rating.toFixed(1)} · {formatNumber(lead.reviewsCount || 0)} reviews
                </span>
              ) : null}
            </div>

            {lead.outreachNote ? (
              <div className="ws-callmode-prior-note">
                <span className="mono">Prior note</span>
                <p>{lead.outreachNote}</p>
              </div>
            ) : null}

            <div className="ws-callmode-note">
              <div className="ws-callmode-note-head">
                <label className="mono" htmlFor="call-mode-note">
                  Note
                </label>
                <span className="mono">{callMode.noteState}</span>
              </div>
              <textarea
                id="call-mode-note"
                data-call-note
                className="textarea"
                value={callMode.note}
                onChange={(event) => workspace.setCallModeNote(event.target.value)}
                placeholder="What happened on the call?"
                maxLength={280}
                rows={3}
              />
              <div className="ws-callmode-presets">
                {CALL_NOTE_PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset.id}
                    className="ws-token"
                    onClick={() => workspace.addCallModePreset(preset.id)}
                  >
                    + {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  className="text-link"
                  onClick={() => workspace.saveCallModeNote()}
                >
                  Save note
                </button>
              </div>
            </div>
          </section>

          <section className="ws-callmode-script">
            <div className="ws-callmode-script-head">
              <span className="mono">Script</span>
              {state.scripts.store.scripts.length ? (
                <select
                  className="select"
                  value={script?.id || ""}
                  onChange={(event) => workspace.setCallModeScript(event.target.value)}
                  aria-label="Choose a call script"
                >
                  {state.scripts.store.scripts.map((item) => (
                    <option value={item.id} key={item.id}>
                      {item.title}
                      {state.scripts.store.activeId === item.id ? " (default)" : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    workspace.closeCallMode();
                    workspace.setView("scripts");
                  }}
                >
                  Write a script
                </button>
              )}
            </div>
            <pre className="ws-callmode-script-body">
              {filled || "No script selected. Speak from the facts on the left."}
            </pre>

            <div className="ws-callmode-actions">
              <div className="ws-callmode-actions-row">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => workspace.advanceCallMode(-1)}
                  disabled={callMode.index <= 0}
                >
                  <Icon name="arrow-left" size={15} />
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary ws-callmode-primary"
                  onClick={() => workspace.callModePrimary()}
                >
                  <Icon name={status === OUTREACH.TODO ? "check" : "arrow-right"} size={16} />
                  {status === OUTREACH.TODO ? "Mark reached & next" : "Next lead"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => workspace.advanceCallMode(1)}
                >
                  Skip
                  <Icon name="arrow-right" size={15} />
                </button>
              </div>

              <div className="ws-callmode-status-row">
                <button
                  type="button"
                  className={`ws-status-btn is-follow ${status === OUTREACH.FOLLOW_UP ? "is-active" : ""}`.trim()}
                  onClick={() => workspace.applyCallModeStatus(OUTREACH.FOLLOW_UP, { advance: true })}
                >
                  <Icon name="clock" size={14} />
                  Follow up
                </button>
                <button
                  type="button"
                  className={`ws-status-btn is-block ${status === OUTREACH.DO_NOT_CONTACT ? "is-active" : ""}`.trim()}
                  onClick={() => workspace.applyCallModeStatus(OUTREACH.DO_NOT_CONTACT, { advance: true })}
                >
                  <Icon name="ban" size={14} />
                  Do not contact
                </button>
                <button
                  type="button"
                  className={`ws-status-btn ${status === OUTREACH.TODO ? "is-active" : ""}`.trim()}
                  onClick={() => workspace.applyCallModeStatus(OUTREACH.TODO, { advance: false })}
                >
                  <Icon name="circle" size={14} />
                  Undo mark
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div className="ws-callmode-complete">
          <span className="ws-kicker mono">Call mode</span>
          <h1>No lead is selected.</h1>
          <p>The current filter may have no callable leads. Widen the report filters and try again.</p>
          <button type="button" className="btn btn-primary" onClick={() => workspace.closeCallMode()}>
            Back to the report
          </button>
        </div>
      )}

      <footer className="ws-callmode-foot">
        <div className="ws-callmode-shortcuts">
          {SHORTCUTS.map(([key, label]) => (
            <span key={key}>
              <kbd>{key}</kbd>
              {label}
            </span>
          ))}
        </div>
        <span className="mono">
          {state.savedReport?.name || "Unsaved report"} · marks sync to the library
        </span>
      </footer>
    </div>
  );
}
