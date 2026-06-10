"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { brandEyebrow, btnPrimary, cardBase, inputBase } from "@/components/ui";

export default function PasswordGate() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password) return;
    setSubmitting(true);
    setError(null);

    const res = await fetch("/api/present-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    if (res.ok) {
      // Cookie is now set; re-render the server component so it shows the deck.
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data?.error ?? "Login failed.");
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
      <div className={`${cardBase} p-6 sm:p-8`}>
        <p className={brandEyebrow}>Engaged Presenter</p>
        <h1 className="mt-1.5 text-2xl font-bold text-stone-900">
          Presenter access
        </h1>
        <p className="mt-1.5 text-[15px] text-stone-500">
          Enter the shared password to open the presenter view.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            autoComplete="current-password"
            placeholder="Password"
            className={inputBase}
          />

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting || password.length === 0}
            className={`${btnPrimary} w-full py-3 text-base`}
          >
            {submitting ? "Checking…" : "Unlock"}
          </button>
        </form>
      </div>
    </main>
  );
}
