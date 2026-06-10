"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { supabase, isSupabaseConfigured } from "@/lib/supabaseClient";
import type { Session } from "@/lib/types";
import FullscreenQR from "@/components/FullscreenQR";
import {
  brandEyebrow,
  btnPrimary,
  btnSecondarySm,
  cardBase,
  inputBase,
} from "@/components/ui";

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
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
      <p className={brandEyebrow}>Engaged Presenter</p>
      <h1 className="mt-1.5 text-3xl font-bold text-stone-900">
        Your sessions
      </h1>
      <p className="mt-1.5 text-[15px] text-stone-500">
        Create a session, project its QR code, and open the presenter view.
      </p>

      <form onSubmit={createSession} className="mt-7 flex gap-2.5">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          placeholder="Session title (e.g. Friday All-Hands)"
          className={inputBase}
        />
        <button
          type="submit"
          disabled={busy === "create" || title.trim().length === 0}
          className={`${btnPrimary} shrink-0 px-5`}
        >
          {busy === "create" ? "Creating…" : "Create session"}
        </button>
      </form>

      {actionError && (
        <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 shadow-[0_6px_16px_-8px_rgba(185,28,28,0.3)]">
          {actionError}
        </p>
      )}

      <div className="mt-9">
        {loading && (
          <p className="text-[15px] text-stone-400">Loading sessions…</p>
        )}
        {loadError && <p className="text-sm text-red-600">{loadError}</p>}
        {!loading && !loadError && sessions.length === 0 && (
          <p className="text-[15px] text-stone-400">
            No sessions yet — create your first one above.
          </p>
        )}

        <ul className="flex flex-col gap-5">
          {sessions.map((s) => (
            <li
              key={s.id}
              className={`${cardBase} flex flex-wrap items-start gap-5 p-5`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5">
                  <h2 className="truncate text-lg font-bold text-stone-900">
                    {s.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => toggleLive(s)}
                    disabled={busy === s.id}
                    title="Click to toggle whether the session accepts questions"
                    className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-40 ${
                      s.is_live
                        ? "bg-accent-soft text-accent-deep hover:bg-accent-soft/70"
                        : "bg-stone-100 text-stone-500 hover:bg-stone-200/70"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        s.is_live ? "bg-accent" : "bg-stone-400"
                      }`}
                    />
                    {s.is_live ? "Live" : "Closed"}
                  </button>
                </div>
                <p className="mt-1 text-xs text-stone-400">
                  Created {formatCreated(s.created_at)}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <code className="max-w-full truncate rounded-lg bg-stone-100 px-2.5 py-1.5 font-mono text-xs text-stone-600">
                    {origin ? `${origin}/ask/${s.id}` : `/ask/${s.id}`}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyLink(s)}
                    className={btnSecondarySm}
                  >
                    {copiedId === s.id ? "Copied ✓" : "Copy link"}
                  </button>
                  <a
                    href={`/present/${s.id}`}
                    target="_blank"
                    rel="noopener"
                    className={btnSecondarySm}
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
                  className="group flex shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-xl bg-white p-2.5 shadow-[0_1px_2px_rgba(28,25,23,0.06),0_8px_20px_-8px_rgba(28,25,23,0.18)] transition-all hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgba(28,25,23,0.06),0_14px_28px_-10px_rgba(28,25,23,0.24)]"
                >
                  <QRCodeSVG
                    value={`${origin}/ask/${s.id}`}
                    size={104}
                    fgColor="#000000"
                    bgColor="#ffffff"
                  />
                  <span className="text-[11px] font-medium text-stone-400 group-hover:text-accent-deep">
                    Show full screen
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>

      {fullscreenQr && origin && (
        <FullscreenQR
          url={`${origin}/ask/${fullscreenQr.id}`}
          title={fullscreenQr.title}
          onClose={() => setFullscreenQr(null)}
        />
      )}
    </main>
  );
}
