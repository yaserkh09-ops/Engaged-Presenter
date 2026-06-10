# Engaged Presenter

Present slides while your audience sends questions live. Built with Next.js 16
(App Router) + Supabase.

**Status:** all pages built — audience page (`/ask/[sessionId]`), presenter
page (`/present/[sessionId]`, PDF viewer + live question feed + password
gate), and the dashboard (`/`, session creation + QR codes, same password
gate).

## 1. Supabase setup

Create a Supabase project, then run this in the SQL editor:

```sql
-- Tables
create table sessions (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  is_live     boolean default true,
  created_at  timestamptz default now()
);

create table questions (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid references sessions(id) on delete cascade,
  body        text not null,
  author_name text,
  created_at  timestamptz default now()
);

-- Row Level Security
alter table sessions  enable row level security;
alter table questions enable row level security;

-- Anonymous (audience) policies
create policy "anon can read sessions"
  on sessions for select
  to anon
  using (true);

create policy "anon can read questions"
  on questions for select
  to anon
  using (true);

create policy "anon can insert questions"
  on questions for insert
  to anon
  with check (true);

-- Authenticated presenter can do everything
create policy "authenticated full access on sessions"
  on sessions for all
  to authenticated
  using (true) with check (true);

create policy "authenticated full access on questions"
  on questions for all
  to authenticated
  using (true) with check (true);
```

> The presenter page (next milestone) will also need Realtime enabled for the
> `questions` table: Supabase dashboard → Database → Replication → add
> `questions` to the `supabase_realtime` publication.

## 2. Environment variables

```bash
cp .env.local.example .env.local
```

Fill in from Supabase dashboard → Project Settings → API:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Both are public by design (gated by RLS). Never add the `service_role` key.

Also set the server-only vars (**not** `NEXT_PUBLIC`, so they never reach the
browser):

- `PRESENTER_PASSWORD` — the shared password for `/present/[sessionId]` and
  the dashboard at `/`.
- `SUPABASE_SECRET_KEY` — the secret (`sb_secret_...` / service_role) key,
  used only by `/api/sessions` to create/update sessions (RLS restricts those
  writes to the authenticated role). Until it's set, the dashboard's create
  and toggle actions return a clear "not configured" error; reads still work.

> Realtime: the `questions` table must be in the `supabase_realtime`
> publication (Database → Replication) for the live feed to receive inserts.

## 3. Run

```bash
npm run dev
```

Open http://localhost:3000.

## 4. Test the audience page

1. Create a session row and copy its id:
   ```sql
   insert into sessions (title) values ('My Talk') returning id;
   ```
2. Open `http://localhost:3000/ask/<that-id>`.
3. Submit a question — you should see the confirmation screen. Verify the row
   landed:
   ```sql
   select * from questions order by created_at desc;
   ```

If a submitted question never appears in the table, the RLS insert policy is
the first thing to check.

## 5. Test the presenter page

1. Open `http://localhost:3000/present/<session-id>` and enter
   `PRESENTER_PASSWORD`. (The auth cookie is httpOnly and lasts 12 hours.)
2. Click **Load PDF** and choose a local PDF — it renders in-browser (never
   uploaded). Use Prev/Next to page through it.
3. In another tab, open `/ask/<same-session-id>` and submit a question — it
   appears at the top of the presenter's feed instantly, no refresh. The status
   badge shows **Live** when the realtime channel is subscribed.

Question text is always rendered as plain text (no `dangerouslySetInnerHTML`),
so HTML/script in a submission is shown literally, not executed.

## 6. Dashboard

Open `http://localhost:3000/` (same password as the presenter page). From
there you can create sessions, toggle whether each accepts questions, copy the
audience link, project a full-screen QR code, and jump to the presenter view.

Session create/toggle goes through `/api/sessions` (cookie-gated, server-side
secret key) because anon clients can't write to `sessions` under RLS.

## Project layout

- `lib/supabaseClient.ts` — shared browser client (null when env is unset).
- `lib/types.ts` — `Session` / `Question` types.
- `lib/presenterAuth.ts` — server-only password hashing / cookie token.
- `components/PasswordGate.tsx` — login form → `app/api/present-login/route.ts`.
- `components/PasswordNotConfigured.tsx` — shown when no password is set.
- `app/page.tsx` — dashboard (gated): create sessions, QR codes, links.
  - `Dashboard.tsx` — session list, create form, copy link, fullscreen QR.
- `app/api/sessions/route.ts` — POST/PATCH session writes via secret key.
- `app/ask/[sessionId]/page.tsx` — audience question form + submit.
- `app/present/[sessionId]/page.tsx` — server component; password gate.
  - `Presenter.tsx` — two-pane layout (PDF + feed).
  - `PdfViewer.tsx` — local PDF picker, blob URL, page nav.
  - `QuestionFeed.tsx` — initial load + Supabase Realtime INSERT subscription.
- `scripts/copy-pdf-worker.mjs` — copies the PDF.js worker into `public/`
  (runs on `predev`/`prebuild`).

## Deploy (later)

Deploy to Vercel and add the env vars in project settings:
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`PRESENTER_PASSWORD`, and `SUPABASE_SECRET_KEY`. Supabase handles realtime, so
Vercel's lack of long-lived connections is fine.
