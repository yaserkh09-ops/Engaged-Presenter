"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { QRCodeSVG } from "qrcode.react";
import QuestionFeed from "./QuestionFeed";
import FullscreenQR from "@/components/FullscreenQR";
import type { PresenterMode } from "@/components/ui";

// react-pdf relies on browser APIs (DOM, workers) and must not be server-rendered.
const PdfViewer = dynamic(() => import("./PdfViewer"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center text-sm text-stone-400">
      Loading viewer…
    </div>
  ),
});

const MODE_STORAGE_KEY = "engaged-presenter:mode";

export default function Presenter({ sessionId }: { sessionId: string }) {
  const [mode, setMode] = useState<PresenterMode>("light");
  const [origin, setOrigin] = useState("");
  const [qrFullscreen, setQrFullscreen] = useState(false);

  // window/localStorage are unavailable during prerender; read after mount.
  useEffect(() => {
    setOrigin(window.location.origin);
    if (localStorage.getItem(MODE_STORAGE_KEY) === "focus") setMode("focus");
  }, []);

  function toggleMode() {
    const next: PresenterMode = mode === "light" ? "focus" : "light";
    localStorage.setItem(MODE_STORAGE_KEY, next);
    // Focus mode takes over the whole screen. requestFullscreen must run in
    // the click gesture; embedded contexts may deny it — the dark focus
    // styling still applies either way.
    if (next === "focus") {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    setMode(next);
  }

  // Leaving browser fullscreen (e.g. pressing Esc) also leaves focus mode,
  // so the two stay in sync.
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setMode((prev) => {
          if (prev !== "focus") return prev;
          localStorage.setItem(MODE_STORAGE_KEY, "light");
          return "light";
        });
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const focus = mode === "focus";
  const askUrl = origin ? `${origin}/ask/${sessionId}` : "";

  return (
    <div
      className={`flex h-[100dvh] w-full overflow-hidden ${
        focus ? "bg-stone-900" : "bg-white"
      }`}
    >
      {/* Left: pinned QR card + live question feed — a floating sheet,
          separated from the stage by shadow rather than a border */}
      <aside
        className={`relative z-10 flex w-80 shrink-0 flex-col ${
          focus
            ? "bg-stone-900 shadow-[10px_0_32px_-18px_rgba(0,0,0,0.85)]"
            : "bg-stone-100 shadow-[10px_0_32px_-22px_rgba(28,25,23,0.35)]"
        }`}
      >
        {/* QR card stays WHITE in both modes — QR codes only scan reliably
            as dark modules on a light field. */}
        <div className="shrink-0 p-3.5 pb-1">
          <button
            type="button"
            onClick={() => askUrl && setQrFullscreen(true)}
            title="Show full screen for the “everyone scan now” moment"
            className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-white p-3 text-left transition-all hover:-translate-y-0.5 ${
              focus
                ? "shadow-[0_12px_32px_-10px_rgba(0,0,0,0.8)] hover:shadow-[0_16px_36px_-10px_rgba(0,0,0,0.85)]"
                : "shadow-[0_1px_2px_rgba(28,25,23,0.05),0_12px_28px_-12px_rgba(28,25,23,0.25)] hover:shadow-[0_2px_4px_rgba(28,25,23,0.05),0_16px_34px_-12px_rgba(28,25,23,0.3)]"
            }`}
          >
            {/* QR fills half the card; the caption takes the other half. */}
            <span className="block w-1/2 shrink-0">
              {askUrl ? (
                <QRCodeSVG
                  value={askUrl}
                  size={256}
                  fgColor="#000000"
                  bgColor="#ffffff"
                  style={{ width: "100%", height: "auto" }}
                />
              ) : (
                <span className="block aspect-square w-full animate-pulse rounded-lg bg-stone-100" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold leading-snug text-stone-900">
                Scan to ask a question
              </span>
              <span className="mt-1.5 block text-xs leading-snug text-stone-400">
                Tap to project it full screen
              </span>
            </span>
          </button>
        </div>

        {/* The feed scrolls independently below the pinned QR card. */}
        <div className="min-h-0 flex-1">
          <QuestionFeed sessionId={sessionId} mode={mode} />
        </div>
      </aside>

      {/* Right: PDF stage takes most of the screen */}
      <section className="flex min-w-0 flex-1 flex-col">
        <PdfViewer mode={mode} onToggleMode={toggleMode} />
      </section>

      {qrFullscreen && askUrl && (
        <FullscreenQR url={askUrl} onClose={() => setQrFullscreen(false)} />
      )}
    </div>
  );
}
