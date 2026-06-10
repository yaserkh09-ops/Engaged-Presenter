"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";
import {
  btnPrimary,
  btnSecondarySm,
  focusRing,
  type PresenterMode,
} from "@/components/ui";

// Worker is copied into /public by scripts/copy-pdf-worker.mjs (predev/prebuild).
// Configured here in the SAME module that renders <Document>, as react-pdf requires.
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export default function PdfViewer({
  mode,
  onToggleMode,
}: {
  mode: PresenterMode;
  onToggleMode: () => void;
}) {
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>();
  // width / height of the current page at scale 1 — used to contain-fit the
  // slide inside the stage so the view never scrolls.
  const [pageAspect, setPageAspect] = useState<number>();
  // Focus-mode floating controls fade out after 3s without mouse movement.
  const [controlsVisible, setControlsVisible] = useState(true);

  const urlRef = useRef<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | null>(null);

  // Track the rendering area size so the page scales to fit both dimensions.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setStageSize({ w: width, h: height });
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
    setPageAspect(undefined);
  }

  const goPrev = useCallback(() => {
    setPageNumber((p) => Math.max(1, p - 1));
  }, []);

  const goNext = useCallback(() => {
    setPageNumber((p) => (numPages ? Math.min(numPages, p + 1) : p));
  }, [numPages]);

  // Keyboard navigation: arrow keys, plus PageUp/PageDown so presentation
  // clickers work out of the box.
  useEffect(() => {
    if (numPages === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      )
        return;

      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [numPages, goNext, goPrev]);

  // In focus mode, fade the floating controls out after 3s of mouse
  // inactivity and bring them back on any movement.
  useEffect(() => {
    if (mode !== "focus") {
      setControlsVisible(true);
      return;
    }
    const wake = () => {
      setControlsVisible(true);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = window.setTimeout(
        () => setControlsVisible(false),
        3000,
      );
    };
    wake(); // arm the timer on entering focus
    window.addEventListener("mousemove", wake);
    window.addEventListener("pointerdown", wake);
    return () => {
      window.removeEventListener("mousemove", wake);
      window.removeEventListener("pointerdown", wake);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [mode]);

  // Click navigation on the stage: right half advances, left half goes back.
  function handleStageClick(e: React.MouseEvent<HTMLDivElement>) {
    if (numPages === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const midpoint = rect.left + rect.width / 2;
    if (e.clientX >= midpoint) goNext();
    else goPrev();
  }

  const canPrev = pageNumber > 1;
  const canNext = numPages !== null && pageNumber < numPages;
  const focus = mode === "focus";

  // Contain-fit: scale the page to fit BOTH stage width and height (minus the
  // stage padding) so the presentation view never scrolls.
  const stagePad = focus ? 24 : 48;
  const pageWidth = stageSize
    ? Math.max(
        240,
        Math.floor(
          Math.min(
            stageSize.w - stagePad,
            (stageSize.h - stagePad) * (pageAspect ?? 4 / 3),
          ),
        ),
      )
    : undefined;

  // Round floating controls for focus mode.
  const roundNavBtn = `flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-lg text-stone-200 transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`;

  return (
    <div className="relative flex h-full flex-col">
      {/* Light mode keeps the full toolbar. In focus mode there is no bar at
          all — the stage takes every pixel and controls float over it. */}
      {!focus && (
        <div className="relative z-10 flex items-center gap-3 bg-white px-4 py-2.5 shadow-[0_10px_28px_-18px_rgba(28,25,23,0.28)]">
          <span className="shrink-0 text-sm font-bold text-stone-900">
            Engaged Presenter
          </span>

          <label className={`${btnPrimary} cursor-pointer !px-3.5 !py-1.5 !text-xs`}>
            {fileUrl ? "Load another PDF" : "Load PDF"}
            <input
              type="file"
              accept="application/pdf"
              onChange={handlePick}
              className="hidden"
            />
          </label>

          {fileName && (
            <span className="min-w-0 flex-1 truncate text-sm text-stone-400">
              {fileName}
            </span>
          )}

          <div className="ml-auto flex items-center gap-2">
            {numPages !== null && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={!canPrev}
                  className={btnSecondarySm}
                >
                  ← Prev
                </button>
                <span className="tabular-nums text-sm text-stone-500">
                  {pageNumber} / {numPages}
                </span>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={!canNext}
                  className={btnSecondarySm}
                >
                  Next →
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onToggleMode}
              className={btnSecondarySm}
            >
              ◐ Focus mode
            </button>
          </div>
        </div>
      )}

      {/* Stage — contain-fit, never scrolls; click left/right half to
          navigate. The PDF render itself is untouched. */}
      <div
        ref={stageRef}
        onClick={handleStageClick}
        className={`flex flex-1 items-center justify-center overflow-hidden ${
          focus ? "bg-stone-900 p-3" : "bg-stone-100 p-6"
        }`}
      >
        {!fileUrl && (
          <div
            className={`flex h-full flex-col items-center justify-center text-center text-sm ${
              focus ? "text-stone-500" : "text-stone-400"
            }`}
          >
            <p
              className={`text-base font-semibold ${
                focus ? "text-stone-400" : "text-stone-500"
              }`}
            >
              No PDF loaded
            </p>
            <p className="mt-1">
              Choose a local PDF — it stays in your browser and is never
              uploaded.
            </p>
          </div>
        )}

        {error && <p className="text-sm text-red-500">{error}</p>}

        {fileUrl && !error && (
          <Document
            file={fileUrl}
            onLoadSuccess={({ numPages }) => setNumPages(numPages)}
            onLoadError={(e) => setError(`Couldn’t open PDF: ${e.message}`)}
            loading={
              <p
                className={`text-sm ${
                  focus ? "text-stone-500" : "text-stone-400"
                }`}
              >
                Rendering PDF…
              </p>
            }
            className="flex justify-center"
          >
            <Page
              pageNumber={pageNumber}
              width={pageWidth}
              onLoadSuccess={(page) =>
                setPageAspect(page.originalWidth / page.originalHeight)
              }
              className="shadow-lg"
              renderAnnotationLayer
              renderTextLayer
            />
          </Document>
        )}
      </div>

      {focus && (
        <>
          {/* Exit — the only top control in focus mode */}
          <button
            type="button"
            onClick={onToggleMode}
            className={`absolute right-4 top-4 z-20 inline-flex cursor-pointer items-center rounded-full bg-stone-800/85 px-4 py-2 text-xs font-medium text-stone-200 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.8)] backdrop-blur-md transition-[opacity,background-color] duration-500 hover:bg-stone-700 ${
              controlsVisible ? "opacity-100" : "pointer-events-none opacity-0"
            } ${focusRing}`}
          >
            ✕ Exit focus
          </button>

          {/* Round navigators, floating bottom-center over the stage */}
          {numPages !== null && (
            <div
              className={`absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-stone-800/85 p-1.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.8)] backdrop-blur-md transition-opacity duration-500 ${
                controlsVisible
                  ? "opacity-100"
                  : "pointer-events-none opacity-0"
              }`}
            >
              <button
                type="button"
                onClick={goPrev}
                disabled={!canPrev}
                aria-label="Previous slide"
                className={roundNavBtn}
              >
                ←
              </button>
              <span className="min-w-14 px-1 text-center text-sm tabular-nums text-stone-300">
                {pageNumber} / {numPages}
              </span>
              <button
                type="button"
                onClick={goNext}
                disabled={!canNext}
                aria-label="Next slide"
                className={roundNavBtn}
              >
                →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
