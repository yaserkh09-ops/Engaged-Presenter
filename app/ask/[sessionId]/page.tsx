"use client";

import { use, useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import type { Session } from "@/lib/types";
import { brandEyebrow, btnPrimary, cardBase, inputBase } from "@/components/ui";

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
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8">
      {state.kind === "loading" && (
        <p className="text-center text-[15px] text-stone-400">
          Loading session…
        </p>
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
            body="This session isn’t taking questions right now — but thanks for scanning!"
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
      <div className={`${cardBase} p-7 text-center sm:p-8`}>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-2xl font-bold text-accent-deep">
          ✓
        </div>
        <h1 className="mt-5 text-2xl font-bold text-stone-900">
          Got it — your question is in!
        </h1>
        <p className="mt-2 text-[15px] text-stone-500">
          It just popped up on the presenter’s screen.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className={`${btnPrimary} mt-7 w-full py-3.5 text-base`}
        >
          Ask another question
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={`${cardBase} p-6 sm:p-8`}>
      <p className={brandEyebrow}>Engaged Presenter</p>
      <h1 className="mt-1.5 text-2xl font-bold leading-snug text-stone-900">
        {session.title}
      </h1>
      <p className="mt-1.5 text-[15px] text-stone-500">
        Ask the presenter anything — it lands on their screen instantly.
      </p>

      <label className="mt-6 flex flex-col gap-2">
        <span className="text-sm font-semibold text-stone-700">
          Your question
        </span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          rows={4}
          maxLength={1000}
          placeholder="What would you like to ask?"
          className={`${inputBase} resize-none leading-relaxed`}
        />
      </label>

      <label className="mt-4 flex flex-col gap-2">
        <span className="text-sm font-semibold text-stone-700">
          Name{" "}
          <span className="font-normal text-stone-400">(optional)</span>
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder="Anonymous"
          className={inputBase}
        />
      </label>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={status === "sending" || body.trim().length === 0}
        className={`${btnPrimary} mt-6 w-full py-3.5 text-base`}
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
  const bg = tone === "error" ? "bg-red-50" : "bg-white";
  return (
    <div
      className={`rounded-2xl ${bg} p-6 text-center shadow-[0_1px_2px_rgba(28,25,23,0.05),0_16px_40px_-16px_rgba(28,25,23,0.22)]`}
    >
      <h1 className="mb-1.5 text-lg font-bold text-stone-900">{title}</h1>
      <p className="text-[15px] text-stone-500">{body}</p>
    </div>
  );
}
