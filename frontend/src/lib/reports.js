import {
  OUTREACH,
  applyOutreachEntry,
  normalizeOutreachDate,
  normalizeOutreachNote,
  normalizeOutreachStatus,
  outreachCounts,
  outreachKeyForLead,
} from "../../../public/outreach-core.js";
import {
  isOutreachConstraintError,
  isUuid,
  outreachEntryFromSavedRow,
  outreachPayloadFromLead,
  outreachStatusForStorage,
} from "../../../public/outreach-sync-core.js";

export function summarize(leads) {
  const summary = {
    total: leads.length,
    withWebsite: 0,
    withoutWebsite: 0,
    withEmail: 0,
    withPhone: 0,
    withContact: 0,
    withSocial: 0,
    closed: 0,
    avgRating: null,
    totalReviews: 0,
    contactRate: 0,
  };
  let ratingSum = 0;
  let rated = 0;
  for (const lead of leads) {
    if (lead.hasWebsite || lead.website) summary.withWebsite += 1;
    else summary.withoutWebsite += 1;
    if (lead.emails?.length) summary.withEmail += 1;
    if (lead.phones?.length || lead.phone) summary.withPhone += 1;
    if (lead.emails?.length || lead.phones?.length || lead.phone) summary.withContact += 1;
    if (lead.socials?.length) summary.withSocial += 1;
    if (lead.permanentlyClosed || lead.temporarilyClosed) summary.closed += 1;
    if (typeof lead.rating === "number") {
      ratingSum += lead.rating;
      rated += 1;
    }
    summary.totalReviews += lead.reviewsCount || 0;
  }
  if (rated) summary.avgRating = Math.round((ratingSum / rated) * 10) / 10;
  if (leads.length) summary.contactRate = Math.round((summary.withContact / leads.length) * 100);
  summary.outreach = outreachCounts(leads);
  return summary;
}

export function reportLeadCount(report) {
  const direct = Number(report?.lead_count);
  if (Number.isFinite(direct) && direct > 0) return direct;
  return Number(report?.summary?.total) || 0;
}

export function reportOutreach(report) {
  const outreach = report?.summary?.outreach || {};
  const reached =
    Number(outreach.contacted || 0) + Number(outreach.followUp || 0);
  return {
    reached,
    toContact: Number(outreach.toContact || 0),
    doNotContact: Number(outreach.doNotContact || 0),
  };
}

export function reportSourceLabel(source) {
  if (source === "import") return "Imported file";
  if (source === "scan") return "Google Maps scan";
  return "Field report";
}

export function mapSavedLeadRow(row) {
  const payload = row?.payload && typeof row.payload === "object" ? row.payload : {};
  const lead = {
    ...payload,
    id: payload.id || row.lead_key || row.id,
    name: payload.name || row.business_name || "Unnamed business",
    category: payload.category || row.category || "",
    address: payload.address || row.address || "",
    city: payload.city || row.city || "",
    phone: payload.phone || row.phone || "",
    website: payload.website || row.website || "",
    outreachKey: row.lead_key || payload.outreachKey || outreachKeyForLead(payload),
  };
  applyOutreachEntry(lead, outreachEntryFromSavedRow(row));
  lead.outreachSource = "saved";
  lead.savedRowId = row.id || null;
  lead.outreachSyncedAt = row.updated_at || null;
  lead.outreachSyncState = "saved";
  if (!lead.emails?.length && row.email) lead.emails = [row.email];
  if (!lead.phones?.length && row.phone) lead.phones = [row.phone];
  return lead;
}

export async function fetchSavedReportLeads(sb, reportId) {
  const rows = await sb.select("leads", {
    report_id: `eq.${reportId}`,
    select: "*",
    order: "created_at.asc",
    limit: 5000,
  });
  return (Array.isArray(rows) ? rows : []).map(mapSavedLeadRow);
}

export function leadRowsForReport(reportId, userId, leads, { legacy = false } = {}) {
  const seen = new Set();
  return leads.map((lead, index) => {
    let key = lead.outreachKey || outreachKeyForLead(lead);
    if (!key) key = `lead-${index + 1}`;
    if (seen.has(key)) {
      let suffix = 2;
      let candidate = `${key}-${suffix}`;
      while (seen.has(candidate)) {
        suffix += 1;
        candidate = `${key}-${suffix}`;
      }
      key = candidate;
    }
    seen.add(key);
    lead.outreachKey = key;
    const phone = lead.phone || lead.phones?.[0] || null;
    const email = lead.email || lead.emails?.[0] || null;
    const rating = Number(lead.rating);
    const reviews = Number(lead.reviewsCount ?? lead.reviewCount);
    const status = normalizeOutreachStatus(lead.outreachStatus) || OUTREACH.TODO;
    return {
      report_id: reportId,
      user_id: userId,
      lead_key: key,
      business_name: lead.name || null,
      category: lead.category || null,
      address: lead.address || null,
      city: lead.city || null,
      phone: phone ? String(phone) : null,
      email: email ? String(email) : null,
      website: lead.website || null,
      rating: Number.isFinite(rating) ? Math.max(0, Math.min(5, rating)) : null,
      review_count: Number.isFinite(reviews) ? Math.round(reviews) : null,
      outreach_status: outreachStatusForStorage(status, { legacy }),
      outreach_note: normalizeOutreachNote(lead.outreachNote) || null,
      contacted_at: normalizeOutreachDate(lead.contactedAt),
      payload: outreachPayloadFromLead(lead),
    };
  });
}

export function applySavedLeadRowIds(leads, rows) {
  const byKey = new Map();
  for (const row of rows) {
    if (row?.lead_key) byKey.set(row.lead_key, row);
  }
  for (const lead of leads) {
    const row = byKey.get(lead.outreachKey);
    if (!row) continue;
    if (row.id && isUuid(row.id)) lead.savedRowId = row.id;
    lead.outreachSource = "saved";
    lead.outreachSyncState = "saved";
    lead.outreachSyncedAt = row.updated_at || null;
  }
}

export async function insertReportLeads(sb, reportId, userId, leads, { onLegacySchema } = {}) {
  let rows = leadRowsForReport(reportId, userId, leads);
  const savedRows = [];
  for (let index = 0; index < rows.length; index += 250) {
    let batch = rows.slice(index, index + 250);
    let inserted;
    try {
      inserted = await sb.insert("leads", batch, { select: "id,lead_key,updated_at" });
      if (onLegacySchema) onLegacySchema(false);
    } catch (error) {
      if (!isOutreachConstraintError(error)) throw error;
      if (onLegacySchema) onLegacySchema(true);
      rows = leadRowsForReport(reportId, userId, leads, { legacy: true });
      batch = rows.slice(index, index + 250);
      inserted = await sb.insert("leads", batch, { select: "id,lead_key,updated_at" });
    }
    if (Array.isArray(inserted)) savedRows.push(...inserted);
  }

  if (savedRows.length < rows.length) {
    const fetched = await sb.select("leads", {
      report_id: `eq.${reportId}`,
      select: "id,lead_key,updated_at",
      limit: 5000,
    });
    if (Array.isArray(fetched)) savedRows.push(...fetched);
  }
  applySavedLeadRowIds(leads, savedRows);
  return savedRows;
}

export function suggestedReportName(results) {
  if (!results) return "Untitled field report";
  if (results.mode === "import") {
    return String(results.sourceName || "Imported leads").replace(/\.[a-z0-9]+$/i, "").slice(0, 120);
  }
  const niche = results.query?.niche || results.niche || "Field report";
  const location = results.query?.location || results.location || "";
  const name = location ? `${niche} — ${location}` : niche;
  return name.slice(0, 120);
}

export function emptyResults(overrides = {}) {
  return {
    mode: "scan",
    savedReportId: null,
    leads: [],
    summary: {},
    query: null,
    sourceName: null,
    format: null,
    importedAt: null,
    fetchedAt: null,
    rowsRead: 0,
    skippedRows: 0,
    duplicateCount: 0,
    unnamedCount: 0,
    warnings: [],
    mappedFields: [],
    extraFieldNames: [],
    runId: null,
    datasetId: null,
    requested: null,
    runStatus: null,
    ...overrides,
  };
}
