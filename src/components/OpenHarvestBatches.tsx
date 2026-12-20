"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import BatchCard, { type HarvestBatch } from "./BatchCard";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/** Raw batch shape returned by `GET /api/v1/batch`. */
type ApiBatch = {
  _id: string;
  title: string;
  cropName: string;
  image?: string;
  district: string;
  harvestDate: string;
  pricePerKg: number;
  availableKg: number;
  farmName: string;
  status: string;
};

const toCardBatch = (batch: ApiBatch): HarvestBatch => ({
  _id: batch._id,
  title: batch.title,
  cropName: batch.cropName,
  image: batch.image ?? "",
  district: batch.district,
  harvestDate: batch.harvestDate,
  pricePerKg: batch.pricePerKg,
  availableKg: batch.availableKg,
  farmName: batch.farmName,
  // This section only ever requests `status=open`.
  status: batch.status === "dispatched" || batch.status === "delivered"
    ? batch.status
    : "open",
});

export default function OpenHarvestBatches() {
  const [batches, setBatches] = useState<HarvestBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 6 latest open batches; sold-out ones are dropped below.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/v1/batch?status=open&limit=6&page=1`
        );
        const body = (await response.json().catch(() => null)) as
          | {
              success: boolean;
              message: string;
              data: { batches: ApiBatch[] };
            }
          | null;

        if (!response.ok || !body?.success) {
          throw new Error(body?.message || `Request failed (${response.status}).`);
        }
        if (!cancelled) {
          const open = (body.data?.batches ?? [])
            .filter((batch) => batch.availableKg > 0)
            .slice(0, 6)
            .map(toCardBatch);
          setBatches(open);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load batches."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="bg-white px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-green-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-green-700">
            Fresh &amp; Upcoming
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Open Harvest Batches
          </h2>
          <p className="mt-3 text-base text-zinc-600 sm:text-lg">
            Reserve your share from the latest verified harvests available for
            pre-order.
          </p>
          <div className="mt-6">
            <Link
              href="/batches"
              className="inline-flex items-center justify-center rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700"
            >
              View All Harvests
            </Link>
          </div>
        </div>

        {loading ? (
          <p className="mt-12 animate-pulse text-center text-sm text-zinc-500">
            Loading harvest batches…
          </p>
        ) : error ? (
          <p
            role="alert"
            className="mt-12 rounded-xl border border-red-200 bg-red-50 px-4 py-8 text-center text-sm text-red-700"
          >
            {error}
          </p>
        ) : batches.length === 0 ? (
          <p className="mt-12 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-12 text-center text-zinc-600">
            No open harvest batches yet — check back soon.
          </p>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {batches.map((batch, index) => (
              <BatchCard key={batch._id} batch={batch} index={index} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
