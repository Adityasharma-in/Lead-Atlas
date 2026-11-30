import {
  normalizeOutreachEntry,
  outreachEntryFromLead,
  outreachEntryMarkSignature,
  outreachEntryStrictlyNewer,
} from "../../../public/outreach-core.js";
import {
  coalesceOutreachQueueEntry,
  isUuid,
  legacyOutreachPatch,
  outreachEntryFromPatch,
  outreachEntryFromSavedRow,
  outreachSyncEntryFromLead,
  promoteLegacyOutreachPatch,
  sameOutreachVersion,
} from "../../../public/outreach-sync-core.js";

export function queueEntryForLead(lead, { reportId, userId, legacy = false } = {}) {
  return outreachSyncEntryFromLead(lead, { reportId, userId, legacy });
}

export function mergeQueue(queue, entry) {
  if (!entry) return queue;
  return coalesceOutreachQueueEntry(queue, entry);
}

export function patchForSchema(patch, legacy) {
  return legacy ? legacyOutreachPatch(patch) : promoteLegacyOutreachPatch(patch);
}

export function queueEntryMatches(entry, patch) {
  const left = outreachEntryFromPatch(entry?.patch);
  const right = outreachEntryFromPatch(patch);
  return outreachEntryMarkSignature(left) === outreachEntryMarkSignature(right);
}

export async function findLeadRow(sb, entry) {
  const filters = isUuid(entry.rowId)
    ? { id: `eq.${entry.rowId}` }
    : entry.leadKey
      ? { report_id: `eq.${entry.reportId}`, lead_key: `eq.${entry.leadKey}` }
      : null;
  if (!filters) return null;
  return sb.select("leads", { ...filters, select: "*", limit: 1 }, { single: true });
}

/**
 * Apply one queued outreach write.
 *
 * Reads the current row first so a change from another device is never
 * silently overwritten. Returns:
 *   { status: "applied", row, legacy? }
 *   { status: "remote", row }        another device's mark won
 *   { status: "missing" }            the saved row no longer exists
 * Throws only when the write itself fails (so the caller can retry).
 */
export async function applyQueueEntry(sb, entry, { legacy = false } = {}) {
  const row = await findLeadRow(sb, entry);
  if (!row) return { status: "missing" };

  let patch = patchForSchema(entry.patch, legacy);
  const localEntry = outreachEntryFromPatch(patch);
  const remoteEntry = outreachEntryFromSavedRow(row);
  if (
    outreachEntryMarkSignature(localEntry) === outreachEntryMarkSignature(remoteEntry)
  ) {
    return { status: "applied", row, legacy };
  }

  // The row moved since this mark was queued. A strictly newer local mark may
  // still land; anything else loses to the database.
  if (
    entry.baseUpdatedAt &&
    row.updated_at &&
    !sameOutreachVersion(entry.baseUpdatedAt, row.updated_at) &&
    !outreachEntryStrictlyNewer(localEntry, remoteEntry)
  ) {
    return { status: "remote", row };
  }

  const filters = isUuid(row.id) ? { id: `eq.${row.id}` } : { report_id: `eq.${entry.reportId}`, lead_key: `eq.${entry.leadKey}` };
  try {
    const updated = await sb.update("leads", filters, patch, { returning: true });
    const saved = Array.isArray(updated) ? updated[0] : updated;
    return { status: "applied", row: saved || row, legacy };
  } catch (error) {
    if (!legacy && /outreach_status/i.test(`${error?.message || ""}`)) {
      const fallbackPatch = legacyOutreachPatch(patch);
      const updated = await sb.update("leads", filters, fallbackPatch, { returning: true });
      const saved = Array.isArray(updated) ? updated[0] : updated;
      return { status: "applied", row: saved || row, legacy: true };
    }
    throw error;
  }
}

export function entrySignature(entry) {
  return JSON.stringify(entry?.patch || {});
}

export function normalizeLedgerEntry(value) {
  return normalizeOutreachEntry(value);
}

export function leadEntry(lead) {
  return outreachEntryFromLead(lead);
}
