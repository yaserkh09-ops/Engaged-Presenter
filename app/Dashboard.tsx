"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import type { Session } from "@/lib/types";

export default function Dashboard() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState<string | null>(null); // "create" or a session id
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [fullscreenQr, setFullscreenQr] = useState<Session | null>(null);
  const [origin, setOrigin] = useState("");

  // window is unavailable during prerender; read it after mount.
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoadError("Supabase environment variables are missing.");
      setLoading(false);
      return;
    }
    const client = supabase;
    let cancelled = false;

    (async () => {
      const { data, error } = await client
        .from("sessions")
        .select("id, title, is_live, created_at")
        .order("created_at", { ascending: false });

      if (cancelled) return;
      if (error) setLoadError(error.message);
      else setSessions((data as Session[]) ?? []);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Close the fullscreen QR with Escape.
  useEffect(() => {
    if (!fullscreenQr) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreenQr(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreenQr]);

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setBusy("create");
    setActionError(null);

    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: trimmed }),
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      setSessions((prev) => [data.session as Session, ...prev]);
      setTitle("");
    } else {
      setActionError(data?.error ?? "Couldn’t create the session.");
    }
    setBusy(null);
  }

  async function toggleLive(s: Session) {
    setBusy(s.id);
    setActionError(null);

    const res = await fetch("/api/sessions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: s.id, is_live: !s.is_live }),
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      const updated = data.session as Session;
      setSessions((prev) =>
        prev.map((x) => (x.id === updated.id ? updated : x)),
      );
    } else {
      setActionError(data?.error ?? "Couldn’t update the session.");
    }
    setBusy(null);
  }

  async function copyLink(s: Session) {
    const link = `${origin}/ask/${s.id}`;
    let copied = false;
    try {
      await navigator.clipboard.writeText(link);
      copied = true;
    } catch {
      // Older/locked-down browsers: fall back to a hidden textarea.
      const ta = document.createElement("textarea");
      ta.value = link;
      document.body.appendChild(ta);
      ta.select();
      copied = document.execCommand("copy");
      ta.remove();
    }
    if (!copied) {
      setActionError("Couldn’t copy — select the link text and copy manually.");
      return;
    }
    setCopiedId(s.id);
    setTimeout(() => setCopiedId((cur) => (cur === s.id ? null : cur)), 1500);
  }

  function formatCreated(iso: string): string {
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ""
      : d.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">
      <h1 className="text-2xl font-semibold text-zinc-900">Engaged Presenter</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Create a session, project its QR code, and open the presenter view.
      </p>

      <form onSubmit={createSession} className="mt-6 flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          placeholder="Session title (e.g. Friday All-Hands)"
          className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900"
        />
        <button
          type="submit"
          disabled={busy === "create" || title.trim().length === 0}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy === "create" ? "Creating…" : "Create session"}
        </button>
      </form>

      {actionError && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {actionError}
        </p>
      )}

      <div className="mt-8">
        {loading && <p className="text-sm text-zinc-400">Loading sessions…</p>}
        {loadError && <p className="text-sm text-red-600">{loadError}</p>}
        {!loading && !loadError && sessions.length === 0 && (
          <p className="text-sm text-zinc-400">
            No sessions yet — create your first one above.
          </p>
        )}

        <ul className="flex flex-col gap-4">
          {sessions.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-start gap-4 rounded-xl border border-zinc-200 bg-white p-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-base font-semibold text-zinc-900">
                    {s.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => toggleLive(s)}
                    disabled={busy === s.id}
                    title="Click to toggle whether the session accepts questions"
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium disabled:opacity-40 ${
                      s.is_live
                        ? "border-green-200 bg-green-50 text-green-700"
                        : "border-zinc-200 bg-zinc-50 text-zinc-500"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        s.is_live ? "bg-green-500" : "bg-zinc-400"
                      }`}
                    />
                    {s.is_live ? "Accepting questions" : "Closed"}
                  </button>
                </div>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Created {formatCreated(s.created_at)}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <code className="max-w-full truncate rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-700">
                    {origin ? `${origin}/ask/${s.id}` : `/ask/${s.id}`}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyLink(s)}
                    className="rounded-md border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    {copiedId === s.id ? "Copied ✓" : "Copy link"}
                  </button>
                  <a
                    href={`/present/${s.id}`}
                    target="_blank"
                    rel="noopener"
                    className="rounded-md border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Presenter view ↗
                  </a>
                </div>
              </div>

              {origin && (
                <button
                  type="button"
                  onClick={() => setFullscreenQr(s)}
                  title="Show full screen for projecting"
                  className="group flex shrink-0 flex-col items-center gap-1"
                >
                  <QRCodeSVG value={`${origin}/ask/${s.id}`} size={112} />
                  <span className="text-xs text-zinc-400 group-hover:text-zinc-600">
                    Show full screen
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      {fullscreenQr && origin && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setFullscreenQr(null)}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center gap-8 bg-white"
        >
          <h2 className="max-w-[80vw] truncate text-3xl font-semibold text-zinc-900">
            {fullscreenQr.title}
          </h2>
          <QRCodeSVG
            value={`${origin}/ask/${fullscreenQr.id}`}
            size={1024}
            style={{ width: "min(65vw, 65vh)", height: "auto" }}
          />
          <p className="max-w-[90vw] truncate text-xl text-zinc-600">
            {origin}/ask/{fullscreenQr.id}
          </p>
          <p className="text-sm text-zinc-400">
            Click anywhere or press Esc to close
          </p>
        </div>
      )}
    </main>
  );
}
