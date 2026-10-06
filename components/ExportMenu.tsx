"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "./LocaleProvider";
import { getExportData, type ExportFilters, type ExportType } from "@/app/admin/export-actions";

const DOWNLOAD_D = "M12 3v11m0 0 4-4m-4 4-4-4M4 21h16";
const SHEET_D = "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM3 9h18M3 15h18M9 3v18";
const DOC_D = "M14 3v5h5M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5zM9 13h6M9 17h4";

function Ico({ d }: { d: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function esc(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
}

/**
 * Admin table export. Excel is a real .xlsx (SheetJS, lazy-loaded). PDF opens a
 * print-optimized window and triggers the browser's print → "Save as PDF", which
 * renders Azerbaijani/Russian text correctly (jsPDF's default font does not).
 */
export function ExportMenu({
  type,
  filters,
  label,
}: {
  type: ExportType;
  /** The screen's active filters, so the file matches what's on screen. */
  filters?: ExportFilters;
  label?: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<null | "excel" | "pdf">(null);
  // Said out loud when the file holds fewer rows than the filters match.
  const [capped, setCapped] = useState<string | null>(null);
  const noteCap = (d: { rows: unknown[]; total: number }) =>
    setCapped(d.total > d.rows.length ? t.admin.table.exportCapped(d.rows.length, d.total) : null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const stamp = () => new Date().toISOString().slice(0, 10);

  async function toExcel() {
    setOpen(false);
    setBusy("excel");
    try {
      const data = await getExportData(type, filters);
      noteCap(data);
      const XLSX = await import("xlsx");
      const ws = XLSX.utils.aoa_to_sheet([data.headers, ...data.rows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, data.filename.slice(0, 31));
      XLSX.writeFile(wb, `fermachi-${data.filename}-${stamp()}.xlsx`);
    } finally {
      setBusy(null);
    }
  }

  async function toPdf() {
    setOpen(false);
    // Open synchronously to keep the user-gesture (avoids popup blocking after await).
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write("<!doctype html><title>…</title><body style='font:14px sans-serif;padding:24px'>…</body>");
    setBusy("pdf");
    try {
      const data = await getExportData(type, filters);
      noteCap(data);
      const head = data.headers.map((h) => `<th>${esc(h)}</th>`).join("");
      const body = data.rows
        .map((r) => `<tr>${r.map((c) => `<td>${esc(String(c))}</td>`).join("")}</tr>`)
        .join("");
      win.document.open();
      win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(data.title)}</title>
        <style>
          *{box-sizing:border-box}
          body{font:13px -apple-system,Segoe UI,Roboto,sans-serif;color:#0f1a14;padding:28px;margin:0}
          h1{font-size:20px;margin:0 0 4px}
          .meta{color:#6b7167;font-size:12px;margin-bottom:16px}
          table{width:100%;border-collapse:collapse}
          th,td{text-align:left;padding:7px 10px;border-bottom:1px solid #e3e6dd;font-size:12px}
          thead th{background:#1f6b3a;color:#fff;border-bottom:none}
          tbody tr:nth-child(even){background:#f4f7f1}
          @media print{thead th{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
        </style></head>
        <body>
          <h1>${esc(data.title)}</h1>
          <div class="meta">Fermachi · ${esc(stamp())} · ${data.rows.length}${data.total > data.rows.length ? ` / ${data.total}` : ""}</div>
          <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
          <script>window.onload=function(){setTimeout(function(){window.print()},150)}</script>
        </body></html>`);
      win.document.close();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div ref={ref} className="relative flex items-center gap-2">
      {capped && (
        <span role="status" className="text-xs font-medium text-[var(--amber)]">
          {capped}
        </span>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={!!busy}
        className="btn btn-outline btn-sm disabled:opacity-50"
      >
        <Ico d={DOWNLOAD_D} />
        {busy ? "…" : (label ?? t.admin.export.export)}
      </button>

      {open && (
        <div className="absolute top-full right-0 mt-2 w-44 card shadow-lg z-50 overflow-hidden animate-pop">
          <button
            type="button"
            onClick={toExcel}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left hover:bg-[var(--border-soft)] transition-colors"
          >
            <Ico d={SHEET_D} />
            {t.admin.export.excel}
          </button>
          <button
            type="button"
            onClick={toPdf}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left hover:bg-[var(--border-soft)] transition-colors border-t"
          >
            <Ico d={DOC_D} />
            {t.admin.export.pdf}
          </button>
        </div>
      )}
    </div>
  );
}
