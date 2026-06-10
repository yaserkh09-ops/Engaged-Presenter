"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";

// Worker is copied into /public by scripts/copy-pdf-worker.mjs (predev/prebuild).
// Configured here in the SAME module that renders <Document>, as react-pdf requires.
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export default function PdfViewer() {
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pageWidth, setPageWidth] = useState<number>();

  const urlRef = useRef<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Track the rendering area width so the page scales to fit.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      // 48px accounts for the stage padding (p-6 = 24px each side).
      setPageWidth(Math.max(240, Math.floor(entries[0].contentRect.width - 48)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Revoke any outstanding blob URL when the component unmounts.
  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Revoke the previous file's blob URL before creating a new one.
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);

    const url = URL.createObjectURL(file);
    urlRef.current = url;
    setFileUrl(url);
    setFileName(file.name);
    setNumPages(null);
    setPageNumber(1);
    setError(null);
  }

  const canPrev = pageNumber > 1;
  const canNext = numPages !== null && pageNumber < numPages;

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-3 border-b border-zinc-200 bg-white px-4 py-2.5">
        <span className="shrink-0 text-sm font-semibold text-zinc-900">
          Engaged Presenter
        </span>
        <label className="cursor-pointer rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800">
          {fileUrl ? "Load another PDF" : "Load PDF"}
          <input
            type="file"
            accept="application/pdf"
            onChange={handlePick}
            className="hidden"
          />
        </label>

        {fileName && (
          <span className="min-w-0 flex-1 truncate text-sm text-zinc-500">
            {fileName}
          </span>
        )}

        {numPages !== null && (
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              disabled={!canPrev}
              className="rounded-md border border-zinc-300 px-2.5 py-1 text-sm text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Prev
            </button>
            <span className="tabular-nums text-sm text-zinc-600">
              Page {pageNumber} / {numPages}
            </span>
            <button
              type="button"
              onClick={() =>
                setPageNumber((p) => (numPages ? Math.min(numPages, p + 1) : p))
              }
              disabled={!canNext}
              className="rounded-md border border-zinc-300 px-2.5 py-1 text-sm text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* Stage */}
      <div
        ref={stageRef}
        className="flex flex-1 items-start justify-center overflow-auto p-6"
      >
        {!fileUrl && (
          <div className="flex h-full flex-col items-center justify-center text-center text-sm text-zinc-400">
            <p className="text-base font-medium text-zinc-500">No PDF loaded</p>
            <p className="mt-1">
              Choose a local PDF — it stays in your browser and is never uploaded.
            </p>
          </div>
        )}

        {error && <p className="mt-10 text-sm text-red-600">{error}</p>}

        {fileUrl && !error && (
          <Document
            file={fileUrl}
            onLoadSuccess={({ numPages }) => setNumPages(numPages)}
            onLoadError={(e) => setError(`Couldn’t open PDF: ${e.message}`)}
            loading={
              <p className="mt-10 text-sm text-zinc-400">Rendering PDF…</p>
            }
            className="flex justify-center"
          >
            <Page
              pageNumber={pageNumber}
              width={pageWidth}
              className="shadow-lg"
              renderAnnotationLayer
              renderTextLayer
            />
          </Document>
        )}
      </div>
    </div>
  );
}
