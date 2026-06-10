"use client";

import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import type { Question } from "@/lib/types";

type Status = "connecting" | "live" | "error";

function formatTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function QuestionFeed({ sessionId }: { sessionId: string }) {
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

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Questions</h2>
          <p className="text-xs text-zinc-400">
            {questions.length} total
          </p>
        </div>
        <StatusBadge status={status} />
      </header>

      <div className="flex-1 overflow-y-auto">
        {loadError && (
          <p className="px-4 py-3 text-sm text-red-600">{loadError}</p>
        )}

        {!loadError && questions.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-zinc-400">
            No questions yet. They’ll appear here the moment someone submits.
          </p>
        )}

        <ul className="divide-y divide-zinc-100">
          {questions.map((q) => (
            <li key={q.id} className="px-4 py-3">
              {/* Plain text only — React escapes these; no dangerouslySetInnerHTML. */}
              <p className="whitespace-pre-wrap break-words text-sm text-zinc-900">
                {q.body}
              </p>
              <p className="mt-1 text-xs text-zinc-400">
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

function StatusBadge({ status }: { status: Status }) {
  const map = {
    connecting: { dot: "bg-amber-400", label: "Connecting", text: "text-amber-600" },
    live: { dot: "bg-green-500", label: "Live", text: "text-green-600" },
    error: { dot: "bg-red-500", label: "Offline", text: "text-red-600" },
  }[status];

  return (
    <span className={`flex items-center gap-1.5 text-xs font-medium ${map.text}`}>
      <span className={`h-2 w-2 rounded-full ${map.dot}`} />
      {map.label}
    </span>
  );
}
