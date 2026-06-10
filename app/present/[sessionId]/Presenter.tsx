"use client";

import dynamic from "next/dynamic";
import QuestionFeed from "./QuestionFeed";

// react-pdf relies on browser APIs (DOM, workers) and must not be server-rendered.
const PdfViewer = dynamic(() => import("./PdfViewer"), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center text-sm text-zinc-400">
      Loading viewer…
    </div>
  ),
});

export default function Presenter({ sessionId }: { sessionId: string }) {
  return (
    <div className="flex h-[100dvh] w-full overflow-hidden">
      {/* Left: PDF viewer (most of the screen) */}
      <section className="flex min-w-0 flex-1 flex-col bg-zinc-100">
        <PdfViewer />
      </section>

      {/* Right: live question feed */}
      <aside className="flex w-80 shrink-0 flex-col border-l border-zinc-200 bg-white">
        <QuestionFeed sessionId={sessionId} />
      </aside>
    </div>
  );
}
