"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { districtsByDivision } from "@/app/lib/districts";
import BatchCard, { type HarvestBatch } from "@/components/BatchCard";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const CATEGORIES = [
  "All",
  "Fruit",
  "Vegetable",
  "Rice & Grain",
  "Fish",
  "Honey & Dairy",
  "Spice",
];

/** Label → `sort` query value (`null` = API default, newest first). */
const SORTS: { label: string; value: string | null }[] = [
  { label: "Newest First", value: null },
  { label: "Price: Low to High", value: "price-asc" },
  { label: "Price: High to Low", value: "price-desc" },
  { label: "Harvest Date: Soonest", value: "harvest-asc" },
];

const DISTRICTS = [
  "All Districts",
  ...districtsByDivision.flatMap((group) => group.districts),
];

type ListedBatch = HarvestBatch & { category: string };

/** Raw batch shape returned by `GET /api/v1/batch`. */
type ApiBatch = {
  _id: string;
  title: string;
  cropName: string;
  category: string;
  image?: string;
  district: string;
  harvestDate: string;
  pricePerKg: number;
  availableKg: number;
  farmName: string;
  status: string;
};

type BatchPageResult = {
  batches: ApiBatch[];
  total: number;
  page: number;
  totalPages: number;
};

const categoryFrom = (param: string | null) =>
  param && CATEGORIES.includes(param) ? param : "All";

const districtFrom = (param: string | null) =>
  param && DISTRICTS.includes(param) ? param : "All Districts";

const sortValueFrom = (param: string | null) =>
  SORTS.find((s) => s.value === param)?.value ?? null;

const toListedBatch = (batch: ApiBatch): ListedBatch => ({
  _id: batch._id,
  title: batch.title,
  cropName: batch.cropName,
  category: batch.category,
  image: batch.image ?? "",
  district: batch.district,
  harvestDate: batch.harvestDate,
  pricePerKg: batch.pricePerKg,
  availableKg: batch.availableKg,
  farmName: batch.farmName,
  // This page only ever requests `status=open`.
  status: batch.status === "dispatched" || batch.status === "delivered"
    ? batch.status
    : "open",
});

function BatchExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL search params are the source of truth for every filter.
  const search = searchParams.get("search") ?? "";
  const category = categoryFrom(searchParams.get("category"));
  const district = districtFrom(searchParams.get("district"));
  const sortValue = sortValueFrom(searchParams.get("sort"));
  const sortLabel =
    SORTS.find((s) => s.value === sortValue)?.label ?? SORTS[0].label;
  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(pageParam) && pageParam > 1 ? pageParam : 1;

  const [searchInput, setSearchInput] = useState(search);
  const [result, setResult] = useState<BatchPageResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Keep a ref so the debounced search push can't clobber filters that
  // changed after the timeout was scheduled.
  const paramsRef = useRef(searchParams);
  useEffect(() => {
    paramsRef.current = searchParams;
  }, [searchParams]);

  const applyParams = (
    patch: Record<string, string | null>,
    resetPage = true
  ) => {
    const params = new URLSearchParams(paramsRef.current.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    // Any filter change sends the user back to page 1.
    if (resetPage && !("page" in patch)) params.delete("page");
    const qs = params.toString();
    router.push(qs ? `/batches?${qs}` : "/batches");
  };

  // Follow back/forward navigation (and our own pushes) in the search box,
  // otherwise the debounce below would push stale text back to the URL.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearchInput(search);
  }, [search]);

  // Debounce the search box before pushing it to the URL.
  useEffect(() => {
    if (searchInput === search) return;
    const timer = setTimeout(() => {
      applyParams({ search: searchInput.trim() || null });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput, search]);

  // Fetch whenever any synced param changes.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          status: "open",
          limit: "9",
          page: String(page),
        });
        if (search) params.set("search", search);
        if (category !== "All") params.set("category", category);
        if (district !== "All Districts") params.set("district", district);
        if (sortValue) params.set("sort", sortValue);

        const response = await fetch(
          `${API_BASE_URL}/api/v1/batch?${params.toString()}`
        );
        const body = (await response.json().catch(() => null)) as
          | { success: boolean; message: string; data: BatchPageResult }
          | null;

        if (!response.ok || !body?.success) {
          throw new Error(body?.message || `Request failed (${response.status}).`);
        }
        if (!cancelled) setResult(body.data);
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
  }, [search, category, district, sortValue, page, reloadKey]);

  const clearFilters = () => {
    setSearchInput("");
    router.push("/batches");
  };

  const goToPage = (nextPage: number) =>
    applyParams({ page: String(nextPage) }, false);

  const total = result?.total ?? 0;
  const selectClasses =
    "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-700 focus:border-green-600 focus:outline-none";
  const pageButtonClasses =
    "rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <>
      <div className="mt-8 flex flex-col gap-3 md:flex-row">
        <div className="relative md:flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title, crop, or farm…"
            aria-label="Search harvest batches"
            className="w-full rounded-md border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-700 placeholder:text-zinc-400 focus:border-green-600 focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) =>
            applyParams({
              category: e.target.value === "All" ? null : e.target.value,
            })
          }
          aria-label="Filter by category"
          className={selectClasses}
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <select
          value={district}
          onChange={(e) =>
            applyParams({
              district:
                e.target.value === "All Districts" ? null : e.target.value,
            })
          }
          aria-label="Filter by district"
          className={selectClasses}
        >
          {DISTRICTS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>

        <select
          value={sortLabel}
          onChange={(e) =>
            applyParams({
              sort:
                SORTS.find((s) => s.label === e.target.value)?.value ?? null,
            })
          }
          aria-label="Sort batches"
          className={selectClasses}
        >
          {SORTS.map((s) => (
            <option key={s.label}>{s.label}</option>
          ))}
        </select>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-10 text-center"
        >
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="rounded-md bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Try Again
          </button>
        </div>
      ) : loading && !result ? (
        <p className="mt-6 animate-pulse text-sm text-zinc-500">
          Loading batches…
        </p>
      ) : (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <p className="mt-6 text-sm text-zinc-500">
            Showing {total} {total === 1 ? "batch" : "batches"}
          </p>

          {total === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-4 rounded-xl border border-dashed border-zinc-300 bg-white py-16 text-center">
              <p className="text-zinc-600">No harvest batches match your filters.</p>
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-md bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {(result?.batches ?? []).map((batch, index) => (
                <BatchCard
                  key={batch._id}
                  batch={toListedBatch(batch)}
                  index={index}
                />
              ))}
            </div>
          )}

          {result && result.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
                className={pageButtonClasses}
              >
                Previous
              </button>
              <span className="text-sm text-zinc-600">
                Page {result.page} of {result.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= result.totalPages}
                onClick={() => goToPage(page + 1)}
                className={pageButtonClasses}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default function BatchesPage() {
  return (
    <section className="bg-zinc-50 px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            All Harvest Batches
          </h1>
          <p className="mt-3 text-base text-zinc-600 sm:text-lg">
            Browse upcoming and seasonal harvests directly from verified farmer
            groups across Bangladesh.
          </p>
        </div>

        <Suspense fallback={null}>
          <BatchExplorer />
        </Suspense>
      </div>
    </section>
  );
}
