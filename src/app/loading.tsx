export default function Loading() {
  return (
    <section className="flex min-h-[50vh] items-center justify-center bg-zinc-50 px-4">
      <div className="flex flex-col items-center gap-3">
        <span
          aria-hidden="true"
          className="h-8 w-8 animate-spin rounded-full border-2 border-green-600 border-t-transparent"
        />
        <p className="animate-pulse text-sm text-zinc-500">
          Loading KrishiHaat…
        </p>
      </div>
    </section>
  );
}
