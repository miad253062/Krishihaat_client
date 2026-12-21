"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { useSession } from "@/app/lib/auth-client";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type BatchStatus = "open" | "dispatched" | "delivered" | "cancelled";

/** Batch row returned by `GET /api/v1/batch?operatorEmail=…`. */
type OperatorBatch = {
  _id: string;
  title: string;
  cropName: string;
  district: string;
  totalKg: number;
  availableKg: number;
  status: BatchStatus;
  operatorEmail: string;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

/** Calls the backend API and resolves with `data`, or throws the server message. */
async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !body?.success) {
    throw new Error(body?.message || `Request failed (${response.status}).`);
  }

  return body.data;
}

/** Paginated list payload of `GET /api/v1/batch` (filtered server-side). */
type BatchListResponse = {
  batches: OperatorBatch[];
};

const BATCH_FILTERS = [
  { key: "all", label: "All" },
  { key: "open", label: "Open" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
] as const;

type BatchFilterKey = (typeof BATCH_FILTERS)[number]["key"];

const BATCH_STATUS_BADGE: Record<BatchStatus, string> = {
  open: "bg-green-100 text-green-700",
  dispatched: "bg-amber-100 text-amber-700",
  delivered: "bg-sky-100 text-sky-700",
  cancelled: "bg-red-100 text-red-700",
};

const badgeClass = (tone: string) =>
  `inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`;

const statePanelClass =
  "rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center";

const titleCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");

const primaryActionClass =
  "whitespace-nowrap rounded-md bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60";

const dangerActionClass =
  "whitespace-nowrap rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60";

const secondaryActionClass =
  "whitespace-nowrap rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700";

export default function OperatorOrdersPage() {
  const { data: session, isPending } = useSession();
  const email = session?.user?.email ?? null;

  const [batches, setBatches] = useState<OperatorBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<BatchFilterKey>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(
    null
  );

  // The signed-in operator's own batches.
  useEffect(() => {
    if (isPending || !email) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await apiRequest<BatchListResponse>(
          `/api/v1/batch?operatorEmail=${encodeURIComponent(email)}&limit=200`
        );
        if (!cancelled) setBatches(data.batches ?? []);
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
  }, [email, isPending, reloadKey]);

  const visibleBatches = useMemo(() => {
    const term = search.trim().toLowerCase();
    return batches.filter((batch) => {
      if (filter !== "all" && batch.status !== filter) return false;
      if (!term) return true;
      return (
        batch.title.toLowerCase().includes(term) ||
        batch.cropName.toLowerCase().includes(term) ||
        batch.district.toLowerCase().includes(term)
      );
    });
  }, [batches, search, filter]);

  const stats = useMemo(
    () => ({
      total: batches.length,
      open: batches.filter((batch) => batch.status === "open").length,
      dispatched: batches.filter((batch) => batch.status === "dispatched")
        .length,
      delivered: batches.filter((batch) => batch.status === "delivered")
        .length,
    }),
    [batches]
  );

  // open → dispatched / cancelled, dispatched → delivered (server-enforced).
  const updateBatchStatus = async (
    batch: OperatorBatch,
    nextStatus: BatchStatus
  ) => {
    if (updatingId) return;
    setUpdatingId(batch._id);
    setRowError(null);

    try {
      const updated = await apiRequest<OperatorBatch>(
        `/api/v1/batch/${batch._id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      // Apply the server's batch so the badge changes without a reload.
      setBatches((prev) =>
        prev.map((item) =>
          item._id === batch._id ? { ...item, ...updated } : item
        )
      );
    } catch (err) {
      setRowError({
        id: batch._id,
        message:
          err instanceof Error ? err.message : "Could not update batch status.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Batch Orders
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          View and track buyer pre-orders across all your harvest batches.
        </p>
      </header>

      {/* `loading` only applies once there is an email to fetch for — signed-out
          visitors fall through to the sign-in panel below. */}
      {isPending || (!!email && loading) ? (
        <div className={statePanelClass}>
          <p className="animate-pulse text-sm text-zinc-500">
            Loading your batches…
          </p>
        </div>
      ) : !email ? (
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            Please sign in to view your batches.
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Your harvest batches are tied to your KrishiHaat account.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Log in
          </Link>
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
            You haven&apos;t created any batches yet.
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Publish your first harvest so buyers can start pre-ordering.
          </p>
          <Link
            href="/dashboard/operator/add-batch"
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Add Your First Batch
          </Link>
        </div>
      ) : (
        <>
          {/* Summary stat cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Total Batches
              </p>
              <p className="mt-1 text-2xl font-bold text-zinc-900">
                {stats.total}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Open
              </p>
              <p className="mt-1 text-2xl font-bold text-green-600">
                {stats.open}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Dispatched
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-600">
                {stats.dispatched}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Delivered
              </p>
              <p className="mt-1 text-2xl font-bold text-sky-600">
                {stats.delivered}
              </p>
            </div>
          </div>

          {/* Search + status filter */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-xs">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by title, crop, or district…"
                aria-label="Search batches"
                className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-3.5 pr-3.5 text-sm text-zinc-900 placeholder-zinc-400 transition-colors focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {BATCH_FILTERS.map((item) => (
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

          {/* Batches table */}
          {visibleBatches.length === 0 ? (
            <div className={statePanelClass}>
              <h2 className="text-base font-semibold text-zinc-900">
                No batches found
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                No batches match your search or selected status.
              </p>
              {search || filter !== "all" ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                  className="mt-4 rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Batch Title &amp; Crop</th>
                    <th className="px-4 py-3 font-medium">District</th>
                    <th className="px-4 py-3 font-medium">Quantity</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Batch Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {visibleBatches.map((batch) => (
                    <tr key={batch._id}>
                      <td className="px-4 py-3">
                        <Link
                          href={`/dashboard/operator/batches/${batch._id}`}
                          className="font-medium text-zinc-900 transition-colors hover:text-green-700"
                        >
                          {batch.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {batch.cropName}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                        {batch.district}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                        {batch.availableKg} / {batch.totalKg} kg
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={badgeClass(BATCH_STATUS_BADGE[batch.status])}
                        >
                          {titleCase(batch.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/dashboard/operator/batches/${batch._id}`}
                            className={`${secondaryActionClass} inline-flex items-center`}
                          >
                            View Orders
                          </Link>
                          {batch.status === "open" ? (
                            <>
                              <button
                                type="button"
                                disabled={updatingId !== null}
                                aria-label={`Dispatch batch ${batch.title}`}
                                onClick={() =>
                                  void updateBatchStatus(batch, "dispatched")
                                }
                                className={primaryActionClass}
                              >
                                {updatingId === batch._id
                                  ? "Updating…"
                                  : "Dispatch Batch"}
                              </button>
                              <button
                                type="button"
                                disabled={updatingId !== null}
                                aria-label={`Cancel batch ${batch.title}`}
                                onClick={() =>
                                  void updateBatchStatus(batch, "cancelled")
                                }
                                className={dangerActionClass}
                              >
                                {updatingId === batch._id
                                  ? "Updating…"
                                  : "Cancel Batch"}
                              </button>
                            </>
                          ) : batch.status === "dispatched" ? (
                            <button
                              type="button"
                              disabled={updatingId !== null}
                              aria-label={`Mark batch ${batch.title} as delivered`}
                              onClick={() =>
                                void updateBatchStatus(batch, "delivered")
                              }
                              className={primaryActionClass}
                            >
                              {updatingId === batch._id
                                ? "Updating…"
                                : "Mark Delivered"}
                            </button>
                          ) : (
                            <span
                              className="text-zinc-400"
                              aria-label="No batch actions"
                            >
                              —
                            </span>
                          )}
                        </div>
                        {rowError?.id === batch._id && (
                          <p
                            role="alert"
                            className="mt-1.5 max-w-[16rem] text-xs font-medium text-red-600"
                          >
                            {rowError.message}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
