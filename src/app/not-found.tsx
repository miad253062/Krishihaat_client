import Link from "next/link";

const primaryLinkClass =
  "inline-flex items-center justify-center rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700";

const secondaryLinkClass =
  "inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700";

export default function NotFound() {
  return (
    <section className="flex min-h-[60vh] items-center justify-center bg-zinc-50 px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wider text-green-700">
          404
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
          Let&apos;s get you back to fresh harvests.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/" className={primaryLinkClass}>
            Back to Home
          </Link>
          <Link href="/batches" className={secondaryLinkClass}>
            Browse Harvest Batches
          </Link>
        </div>
      </div>
    </section>
  );
}
