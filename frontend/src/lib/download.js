import {
  buildClientJsonExport,
  leadsToCsv,
} from "../../../public/import-core.js";
import { summarize } from "./reports.js";
import { slugify } from "./format.js";

export function downloadBlobFile(text, mime, filename) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function exportFilename(base, format) {
  return `${slugify(base, "lead-atlas-report")}-${new Date().toISOString().slice(0, 10)}.${format}`;
}

export function downloadLeads(leads, format, { name, query, summary, runId, reportName } = {}) {
  const text =
    format === "csv"
      ? leadsToCsv(leads)
      : JSON.stringify(
          buildClientJsonExport(leads, {
            fileName: name || reportName || "lead-atlas-report",
            query: query || null,
            summary: summary || summarize(leads),
            runId: runId || null,
            reportName: reportName || name || null,
          }),
          null,
          2,
        );
  downloadBlobFile(
    text,
    format === "csv" ? "text/csv;charset=utf-8" : "application/json;charset=utf-8",
    exportFilename(reportName || name || "lead-atlas-report", format),
  );
}

export async function copyText(value) {
  const text = String(value || "");
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand("copy");
      area.remove();
      return copied;
    } catch {
      return false;
    }
  }
}
