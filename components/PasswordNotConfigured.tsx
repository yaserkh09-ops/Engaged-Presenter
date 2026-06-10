import { brandEyebrow, cardBase } from "@/components/ui";

export default function PasswordNotConfigured() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <div className={`${cardBase} p-6 text-center sm:p-8`}>
        <p className={brandEyebrow}>Engaged Presenter</p>
        <h1 className="mt-1.5 text-xl font-bold text-stone-900">
          Presenter password not set
        </h1>
        <p className="mt-2 text-[15px] text-stone-500">
          Add{" "}
          <code className="rounded-md bg-stone-100 px-1.5 py-0.5 font-mono text-sm text-stone-700">
            PRESENTER_PASSWORD
          </code>{" "}
          to{" "}
          <code className="rounded-md bg-stone-100 px-1.5 py-0.5 font-mono text-sm text-stone-700">
            .env.local
          </code>{" "}
          and restart the dev server.
        </p>
      </div>
    </main>
  );
}
