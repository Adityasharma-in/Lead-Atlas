import { useEffect, useState } from "react";
import { Icon } from "../../components/Icon.jsx";
import { useWorkspace, workspace } from "../store.js";
import { formatNumber, pluralize } from "../../lib/format.js";
import { suggestedReportName } from "../../lib/reports.js";
import { Field, Modal } from "../ui.jsx";

export default function SaveDialog() {
  const state = useWorkspace();
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const results = state.results;
  const saved = state.savedReport;

  useEffect(() => {
    if (!state.dialogs.save) return;
    setName(saved?.name || suggestedReportName(results));
    setNotes(saved?.notes || results?.summary?.notes || "");
    setError("");
    setBusy(false);
  }, [state.dialogs.save, saved?.id, results]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const outcome = await workspace.saveReport({ name, notes });
    setBusy(false);
    if (!outcome?.ok) setError(outcome?.error || "The report could not be saved.");
  }

  return (
    <Modal
      open={state.dialogs.save}
      onClose={() => workspace.closeSaveDialog()}
      kicker="Library / Save"
      title={saved?.id ? "Update this report" : "Save this report"}
      className="ws-save-dialog"
      foot={
        <span className="mono">
          {formatNumber(results?.leads?.length || 0)} leads · Supabase library · owner-only
        </span>
      }
    >
      <form className="ws-save-form" onSubmit={submit}>
        <Field
          label="Report name"
          htmlFor="save-report-name"
          hint="Use the niche and the place so the library stays scannable."
          error={error}
        >
          <input
            id="save-report-name"
            className={`input ${error ? "is-invalid" : ""}`.trim()}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={120}
            placeholder="Dentists — Austin, TX"
            autoComplete="off"
          />
        </Field>

        <Field
          label="Desk notes (optional)"
          htmlFor="save-report-notes"
          hint="Context for future you: the offer, the angle, or who to avoid."
        >
          <textarea
            id="save-report-notes"
            className="textarea"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="The no-website listings are the warmest here. Ask for the owner, not the front desk."
          />
        </Field>

        <div className="ws-save-summary">
          <div>
            <Icon name="database" size={16} />
            <span>
              <strong>{pluralize(results?.leads?.length || 0, "lead")}</strong> with phones, emails,
              websites, and outreach marks.
            </span>
          </div>
          <div>
            <Icon name="cloud-check" size={16} />
            <span>
              {saved?.id
                ? "This replaces the saved copy and keeps the same report id."
                : "Saving creates one report row plus one row per lead."}
            </span>
          </div>
        </div>

        <div className="ws-save-actions">
          <button type="button" className="btn btn-ghost" onClick={() => workspace.closeSaveDialog()}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>
            <Icon name="save" size={16} />
            {busy ? "Saving…" : saved?.id ? "Update report" : "Save to library"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
