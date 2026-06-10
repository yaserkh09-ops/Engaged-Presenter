"use client";

import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import type { Question } from "@/lib/types";
import type { PresenterMode } from "@/components/ui";

type Status = "connecting" | "live" | "error";

function formatTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function QuestionFeed({
  sessionId,
  mode,
}: {
  sessionId: string;
  mode: PresenterMode;
}) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [status, setStatus] = useState<Status>("connecting");
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setStatus("error");
      setLoadError("Supabase environment variables are missing.");
      return;
    }

    const client = supabase;
    let cancelled = false;

    // 1. Load existing questions (newest first).
    (async () => {
      const { data, error } = await client
        .from("questions")
        .select("id, session_id, body, author_name, created_at")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false });

      if (cancelled) return;
      if (error) {
        setLoadError(error.message);
        setStatus("error");
      } else {
        setQuestions((data as Question[]) ?? []);
      }
    })();

    // 2. Subscribe to new INSERTs for this session and prepend them.
    const channel = client
      .channel(`questions:${sessionId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "questions",
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const q = payload.new as Question;
          setQuestions((prev) =>
            prev.some((existing) => existing.id === q.id)
              ? prev
              : [q, ...prev],
          );
        },
      )
      .subscribe((channelStatus) => {
        if (cancelled) return;
        if (channelStatus === "SUBSCRIBED") setStatus("live");
        else if (
          channelStatus === "CHANNEL_ERROR" ||
          channelStatus === "TIMED_OUT"
        )
          setStatus("error");
      });

    return () => {
      cancelled = true;
      client.removeChannel(channel);
    };
  }, [sessionId]);

  const focus = mode === "focus";

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center justify-between px-4 pb-1.5 pt-3">
        <div>
          <h2
            className={`text-sm font-bold ${
              focus ? "text-stone-100" : "text-stone-900"
            }`}
          >
            Questions
          </h2>
          <p
            className={`text-xs ${focus ? "text-stone-500" : "text-stone-400"}`}
          >
            {questions.length} total
          </p>
        </div>
        <StatusBadge status={status} focus={focus} />
      </header>

      <div className="flex-1 overflow-y-auto p-3">
        {loadError && (
          <p className="px-1 py-2 text-sm text-red-500">{loadError}</p>
        )}

        {!loadError && questions.length === 0 && (
          <p
            className={`px-4 py-12 text-center text-sm leading-relaxed ${
              focus ? "text-stone-500" : "text-stone-400"
            }`}
          >
            No questions yet — they’ll pop in here the moment someone hits
            send.
          </p>
        )}

        <ul className="flex flex-col gap-2.5">
          {questions.map((q) => (
            <li
              key={q.id}
              className={`animate-question-in rounded-xl p-3.5 ${
                focus
                  ? "bg-stone-800 shadow-[0_10px_26px_-10px_rgba(0,0,0,0.65)]"
                  : "bg-white shadow-[0_1px_2px_rgba(28,25,23,0.05),0_10px_26px_-12px_rgba(28,25,23,0.2)]"
              }`}
            >
              {/* Plain text only — React escapes these; no dangerouslySetInnerHTML. */}
              <p
                className={`whitespace-pre-wrap break-words leading-snug ${
                  focus
                    ? "text-lg font-semibold text-stone-50"
                    : "text-[15px] font-medium text-stone-900"
                }`}
              >
                {q.body}
              </p>
              <p
                className={`mt-1.5 text-xs ${
                  focus ? "text-stone-400" : "text-stone-400"
                }`}
              >
                {q.author_name?.trim() ? q.author_name : "Anonymous"}
                {q.created_at ? ` · ${formatTime(q.created_at)}` : ""}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function StatusBadge({ status, focus }: { status: Status; focus: boolean }) {
  const map = {
    connecting: {
      dot: "bg-amber-400",
      label: "Connecting",
      text: focus ? "text-amber-300" : "text-amber-600",
    },
    live: {
      // In focus mode the dot gets a soft glow so "Live" reads from a distance.
      dot: focus
        ? "bg-accent-bright shadow-[0_0_10px_rgba(125,199,154,0.9)]"
        : "bg-accent",
      label: "Live",
      text: focus ? "text-accent-bright" : "text-accent-deep",
    },
    error: {
      dot: "bg-red-500",
      label: "Offline",
      text: focus ? "text-red-400" : "text-red-600",
    },
  }[status];

  return (
    <span
      className={`flex items-center gap-1.5 text-xs font-semibold ${map.text}`}
    >
      <span className={`h-2 w-2 rounded-full ${map.dot}`} />
      {map.label}
    </span>
  );
}
