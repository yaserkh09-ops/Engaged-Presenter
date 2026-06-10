"use client";

import { use, useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import type { Session } from "@/lib/types";

type LoadState =
  | { kind: "loading" }
  | { kind: "unconfigured" }
  | { kind: "error"; message: string }
  | { kind: "not-found" }
  | { kind: "ready"; session: Session };

export default function AskPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = use(params);
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setState({ kind: "unconfigured" });
      return;
    }

    let cancelled = false;

    (async () => {
      const { data, error } = await supabase
        .from("sessions")
        .select("id, title, is_live, created_at")
        .eq("id", sessionId)
        .maybeSingle();

      if (cancelled) return;

      if (error) {
        setState({ kind: "error", message: error.message });
      } else if (!data) {
        setState({ kind: "not-found" });
      } else {
        setState({ kind: "ready", session: data as Session });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-10">
      {state.kind === "loading" && (
        <p className="text-center text-sm text-zinc-500">Loading session…</p>
      )}

      {state.kind === "unconfigured" && (
        <Notice
          title="Not configured"
          body="Supabase environment variables are missing. Copy .env.local.example to .env.local, fill in your project URL and anon key, then restart the dev server."
          tone="warn"
        />
      )}

      {state.kind === "error" && (
        <Notice
          title="Couldn’t load this session"
          body={state.message}
          tone="error"
        />
      )}

      {state.kind === "not-found" && (
        <Notice
          title="Session not found"
          body="Double-check the link — this session doesn’t exist."
          tone="error"
        />
      )}

      {state.kind === "ready" &&
        (state.session.is_live ? (
          <AskForm session={state.session} />
        ) : (
          <Notice
            title={state.session.title}
            body="This session isn’t accepting questions right now."
            tone="warn"
          />
        ))}
    </main>
  );
}

function AskForm({ session }: { session: Session }) {
  const [body, setBody] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || !supabase) return;

    setStatus("sending");
    setError(null);

    const { error } = await supabase.from("questions").insert({
      session_id: session.id,
      body: trimmed,
      author_name: name.trim() || null,
    });

    if (error) {
      setError(error.message);
      setStatus("idle");
    } else {
      setBody("");
      setStatus("sent");
    }
  }

  if (status === "sent") {
    return (
      <div className="text-center">
        <div className="mb-4 text-4xl">✓</div>
        <h1 className="mb-2 text-xl font-semibold text-zinc-900">
          Question sent
        </h1>
        <p className="mb-6 text-sm text-zinc-500">
          The presenter can see it now.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Ask another question
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-zinc-400">
          Engaged Presenter
        </p>
        <h1 className="text-2xl font-semibold text-zinc-900">
          {session.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Ask the presenter a question. It appears on their screen instantly.
        </p>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-zinc-700">Your question</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          rows={4}
          maxLength={1000}
          placeholder="What would you like to ask?"
          className="resize-none rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-zinc-700">
          Name <span className="font-normal text-zinc-400">(optional)</span>
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder="Anonymous"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
        />
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={status === "sending" || body.trim().length === 0}
        className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {status === "sending" ? "Sending…" : "Send question"}
      </button>
    </form>
  );
}

function Notice({
  title,
  body,
  tone,
}: {
  title: string;
  body: string;
  tone: "warn" | "error";
}) {
  const ring = tone === "error" ? "border-red-200" : "border-amber-200";
  const bg = tone === "error" ? "bg-red-50" : "bg-amber-50";
  return (
    <div className={`rounded-xl border ${ring} ${bg} p-5 text-center`}>
      <h1 className="mb-1 text-lg font-semibold text-zinc-900">{title}</h1>
      <p className="text-sm text-zinc-600">{body}</p>
    </div>
  );
}
