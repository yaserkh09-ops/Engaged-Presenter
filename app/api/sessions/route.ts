import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { PRESENTER_COOKIE, tokenMatches } from "@/lib/presenterAuth";

// Session writes bypass the anon client on purpose: RLS only lets the
// authenticated role write to `sessions`, and this app has no Supabase Auth
// users — so the dashboard goes through this presenter-cookie-gated handler,
// which uses the server-only secret key.

const SESSION_COLUMNS = "id, title, is_live, created_at";

async function requirePresenter(): Promise<Response | null> {
  const cookieStore = await cookies();
  if (!tokenMatches(cookieStore.get(PRESENTER_COOKIE)?.value)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  return null;
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) return null;
  return createClient(url, secret, { auth: { persistSession: false } });
}

function notConfigured() {
  return Response.json(
    {
      error:
        "SUPABASE_SECRET_KEY is not configured on the server. Add it to .env.local and restart.",
    },
    { status: 500 },
  );
}

export async function POST(request: Request) {
  const denied = await requirePresenter();
  if (denied) return denied;

  const admin = adminClient();
  if (!admin) return notConfigured();

  let title = "";
  try {
    const body = await request.json();
    title = typeof body?.title === "string" ? body.title.trim() : "";
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!title) {
    return Response.json({ error: "Title is required." }, { status: 400 });
  }
  if (title.length > 200) {
    return Response.json(
      { error: "Title is too long (max 200 characters)." },
      { status: 400 },
    );
  }

  const { data, error } = await admin
    .from("sessions")
    .insert({ title })
    .select(SESSION_COLUMNS)
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ session: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const denied = await requirePresenter();
  if (denied) return denied;

  const admin = adminClient();
  if (!admin) return notConfigured();

  let id = "";
  let isLive: boolean | null = null;
  try {
    const body = await request.json();
    id = typeof body?.id === "string" ? body.id : "";
    isLive = typeof body?.is_live === "boolean" ? body.is_live : null;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!id || isLive === null) {
    return Response.json(
      { error: "id and is_live are required." },
      { status: 400 },
    );
  }

  const { data, error } = await admin
    .from("sessions")
    .update({ is_live: isLive })
    .eq("id", id)
    .select(SESSION_COLUMNS)
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ session: data });
}
