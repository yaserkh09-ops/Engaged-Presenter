import { cookies } from "next/headers";
import { createHash, timingSafeEqual } from "node:crypto";
import { PRESENTER_COOKIE, expectedToken } from "@/lib/presenterAuth";

export async function POST(request: Request) {
  const token = expectedToken();
  if (!token) {
    return Response.json(
      { error: "Presenter password is not configured on the server." },
      { status: 500 },
    );
  }

  let password = "";
  try {
    const body = await request.json();
    password = typeof body?.password === "string" ? body.password : "";
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const candidate = createHash("sha256").update(password).digest("hex");
  const ok =
    candidate.length === token.length &&
    timingSafeEqual(Buffer.from(candidate), Buffer.from(token));

  if (!ok) {
    return Response.json({ error: "Incorrect password." }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set(PRESENTER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12, // 12 hours
  });

  return Response.json({ ok: true });
}
