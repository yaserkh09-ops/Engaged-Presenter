export default function PasswordNotConfigured() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-10">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-center">
        <h1 className="mb-1 text-lg font-semibold text-zinc-900">
          Presenter password not set
        </h1>
        <p className="text-sm text-zinc-600">
          Add <code className="rounded bg-amber-100 px-1">PRESENTER_PASSWORD</code>{" "}
          to <code className="rounded bg-amber-100 px-1">.env.local</code> and
          restart the dev server.
        </p>
      </div>
    </main>
  );
}
