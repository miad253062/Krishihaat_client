"use client";

import { useEffect, useState } from "react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type BatchStatus = "open" | "dispatched" | "delivered" | "cancelled";

/** Batch shape returned by `GET /api/v1/batch`. */
type PlatformBatch = {
  _id: string;
  title: string;
  cropName: string;
  image?: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  status: BatchStatus;
  operatorName: string;
  farmName: string;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

/** Paginated list payload of `GET /api/v1/batch`. */
type BatchListResponse = {
  batches: PlatformBatch[];
  total: number;
  page: number;
  totalPages: number;
};

/** Calls the backend API and resolves with `data`, or throws the server message. */
async function batchRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !body?.success) {
    throw new Error(body?.message || `Request failed (${response.status}).`);
  }

  return body.data;
}

const FILTERS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

const STATUS_BADGE: Record<BatchStatus, string> = {
  open: "bg-green-50 text-green-700",
  dispatched: "bg-amber-100 text-amber-700",
  delivered: "bg-sky-100 text-sky-700",
  cancelled: "bg-red-100 text-red-700",
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const statePanelClass =
  "rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center";

export default function AllBatchesPage() {
  const [batches, setBatches] = useState<PlatformBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [filter, setFilter] = useState<FilterKey>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  // Debounce the search before it reaches the API.
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput), 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Fetch from the live batches API with the active status + search.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const params = new URLSearchParams({ limit: "50" });
        if (filter !== "all") params.set("status", filter);
        if (search.trim()) params.set("search", search.trim());

        const data = await batchRequest<BatchListResponse>(
          `/api/v1/batch?${params.toString()}`
        );
        if (!cancelled) setBatches(data.batches);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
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
  }, [filter, search, reloadKey]);

  const stats = {
    total: batches.length,
    open: batches.filter((b) => b.status === "open").length,
    dispatched: batches.filter((b) => b.status === "dispatched").length,
    delivered: batches.filter((b) => b.status === "delivered").length,
  };

  const statCards: { label: string; value: number; tone: string }[] = [
    { label: "Total Batches", value: stats.total, tone: "text-zinc-900" },
    { label: "Open", value: stats.open, tone: "text-green-700" },
    { label: "Dispatched", value: stats.dispatched, tone: "text-amber-700" },
    { label: "Delivered", value: stats.delivered, tone: "text-sky-700" },
  ];

  const hasActiveFilters = filter !== "all" || search.trim() !== "";

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          All Batches
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Monitor all harvest batches across verified operators.
        </p>
      </header>

      {/* Quick summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              {stat.label}
            </p>
            <p className={`mt-1 text-2xl font-bold ${stat.tone}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search + status filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by title, crop, or farm…"
            aria-label="Search batches"
            className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-3.5 pr-3.5 text-sm text-zinc-900 placeholder-zinc-400 transition-colors focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={filter === item.key}
              onClick={() => setFilter(item.key)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                filter === item.key
                  ? "bg-green-600 text-white"
                  : "border border-zinc-200 bg-white text-zinc-600 hover:border-green-600 hover:text-green-700"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Batches table / states */}
      {loading ? (
        <div className={statePanelClass}>
          <p className="animate-pulse text-sm text-zinc-500">
            Loading batches…
          </p>
        </div>
      ) : loadError ? (
        <div className={statePanelClass}>
          <p role="alert" className="text-sm text-red-600">
            {loadError}
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-4 rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700"
          >
            Retry
          </button>
        </div>
      ) : batches.length === 0 ? (
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            {hasActiveFilters ? "No batches found" : "No batches yet"}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            {hasActiveFilters
              ? "No batches match your search or selected status."
              : "Harvest batches from verified operators will appear here."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setSearch("");
                setFilter("all");
              }}
              className="mt-4 rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Batch</th>
                <th className="px-4 py-3 font-medium">Operator</th>
                <th className="px-4 py-3 font-medium">Crop</th>
                <th className="px-4 py-3 font-medium">Harvest Date</th>
                <th className="px-4 py-3 font-medium">Sold / Total</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {batches.map((batch) => (
                <tr key={batch._id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {batch.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={batch.image}
                          alt={batch.cropName}
                          className="h-10 w-10 shrink-0 rounded-md object-cover ring-1 ring-zinc-100"
                        />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-green-50 text-sm font-semibold text-green-700">
                          {batch.cropName.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-zinc-900">
                          {batch.title}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {batch.district}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-800">
                      {batch.operatorName}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {batch.farmName}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-zinc-700">{batch.cropName}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {formatDate(batch.harvestDate)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {batch.totalKg - batch.availableKg} / {batch.totalKg} kg
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-900">
                    ৳{batch.pricePerKg}/kg
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[batch.status]}`}
                    >
                      {batch.status.charAt(0).toUpperCase() +
                        batch.status.slice(1)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
