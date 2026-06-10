import { createHash, timingSafeEqual } from "node:crypto";

// SERVER-ONLY. Never import this from a Client Component — it reads the
// non-public PRESENTER_PASSWORD env var.

export const PRESENTER_COOKIE = "present_auth";

/**
 * The cookie token clients must present: a hash of the shared password.
 * Returns null when no password is configured. The raw password never leaves
 * the server and is never sent to the browser.
 */
export function expectedToken(): string | null {
  const password = process.env.PRESENTER_PASSWORD;
  if (!password) return null;
  return createHash("sha256").update(password).digest("hex");
}

/** Constant-time comparison of a candidate cookie value against the token. */
export function tokenMatches(candidate: string | undefined): boolean {
  const token = expectedToken();
  if (!token || !candidate) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(token);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** True only when a shared password is configured at all. */
export function isPresenterPasswordConfigured(): boolean {
  return Boolean(process.env.PRESENTER_PASSWORD);
}
