"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "react-toastify";

import { useSession } from "@/app/lib/auth-client";
import { inputClass, labelClass } from "@/components/formStyles";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type BatchStatus = "open" | "dispatched" | "delivered" | "cancelled";

/** Batch shape returned by `GET /api/v1/batch`. */
type OperatorBatch = {
  _id: string;
  title: string;
  cropName: string;
  category: string;
  image?: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: BatchStatus;
  description: string;
  operatorName: string;
  operatorEmail: string;
  farmName: string;
  createdAt: string;
  updatedAt: string;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

/** Paginated list payload of `GET /api/v1/batch`. */
type BatchListResponse = {
  batches: OperatorBatch[];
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

/** Minimal order shape needed for the Delete-eligibility check. */
type BatchOrderStatusOnly = { status: string };

/** Orders past payment count as confirmed and lock a batch against deletion. */
const CONFIRMED_ORDER_STATUSES = ["confirmed", "dispatched", "delivered"];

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

type EditForm = {
  title: string;
  pricePerKg: string;
  totalKg: string;
  minOrderKg: string;
  deliveryCharge: string;
  harvestDate: string;
  description: string;
};

const actionButtonClass =
  "rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-50";

const dangerButtonClass = `${actionButtonClass} hover:border-red-300 hover:text-red-600`;

const backdropClass =
  "fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4";

const statePanelClass =
  "rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center";

export default function OperatorBatchesPage() {
  const { data: session, isPending } = useSession();
  const email = session?.user?.email ?? null;

  const [batches, setBatches] = useState<OperatorBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [pendingRow, setPendingRow] = useState<{ id: string; action: string } | null>(
    null
  );
  // batchId → whether it has confirmed orders; Delete stays hidden until each
  // batch has been checked (undefined = unknown = hidden).
  const [hasConfirmedOrders, setHasConfirmedOrders] = useState<
    Record<string, boolean>
  >({});

  // Edit modal
  const [editBatch, setEditBatch] = useState<OperatorBatch | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Confirmation modal (cancel / delete)
  const [confirm, setConfirm] = useState<{
    kind: "cancel" | "delete";
    batch: OperatorBatch;
  } | null>(null);
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);

  // Fetch the signed-in operator's batches.
  useEffect(() => {
    if (isPending || !email) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await batchRequest<BatchListResponse>(
          `/api/v1/batch?operatorEmail=${encodeURIComponent(email)}&limit=50`
        );
        const list = data.batches;
        if (!cancelled) setBatches(list);

        // Delete is only allowed while a batch has no confirmed orders, and
        // the API exposes no per-batch order count — so check each batch.
        const orderLists = await Promise.all(
          list.map((batch) =>
            batchRequest<BatchOrderStatusOnly[]>(
              `/api/v1/order/batch/${batch._id}`
            ).catch(() => null)
          )
        );
        if (!cancelled) {
          const next: Record<string, boolean> = {};
          list.forEach((batch, index) => {
            const orders = orderLists[index];
            // A failed check counts as confirmed so Delete stays hidden.
            next[batch._id] = orders
              ? orders.some((order) =>
                  CONFIRMED_ORDER_STATUSES.includes(order.status)
                )
              : true;
          });
          setHasConfirmedOrders(next);
        }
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

  // Escape closes any open modal.
  useEffect(() => {
    if (!editBatch && !confirm) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setEditBatch(null);
        setConfirm(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editBatch, confirm]);

  const stats = useMemo(
    () => ({
      total: batches.length,
      open: batches.filter((b) => b.status === "open").length,
      dispatched: batches.filter((b) => b.status === "dispatched").length,
      delivered: batches.filter((b) => b.status === "delivered").length,
    }),
    [batches]
  );

  const filtered =
    filter === "all" ? batches : batches.filter((b) => b.status === filter);

  // Identifies the operator for the API's blocked-account guard (same
  // X-User-* headers the Manage Users page sends).
  const patchHeaders = () => ({
    "Content-Type": "application/json",
    ...(session?.user
      ? { "X-User-Id": session.user.id, "X-User-Email": session.user.email }
      : {}),
  });

  const changeStatus = async (
    batch: OperatorBatch,
    status: BatchStatus,
    message: string
  ) => {
    setPendingRow({ id: batch._id, action: status });
    try {
      const updated = await batchRequest<OperatorBatch>(
        `/api/v1/batch/${batch._id}/status`,
        {
          method: "PATCH",
          headers: patchHeaders(),
          body: JSON.stringify({ status }),
        }
      );
      setBatches((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      toast.success(message);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update batch status."
      );
    } finally {
      setPendingRow(null);
    }
  };

  const runConfirm = async () => {
    if (!confirm) return;
    const { kind, batch } = confirm;
    setConfirmSubmitting(true);
    try {
      if (kind === "cancel") {
        const updated = await batchRequest<OperatorBatch>(
          `/api/v1/batch/${batch._id}/status`,
          {
            method: "PATCH",
            headers: patchHeaders(),
            body: JSON.stringify({ status: "cancelled" }),
          }
        );
        setBatches((prev) =>
          prev.map((item) => (item._id === updated._id ? updated : item))
        );
        toast.success("Batch cancelled.");
      } else {
        await batchRequest<null>(`/api/v1/batch/${batch._id}`, {
          method: "DELETE",
        });
        setBatches((prev) => prev.filter((item) => item._id !== batch._id));
        toast.success("Batch deleted.");
      }
      setConfirm(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setConfirmSubmitting(false);
    }
  };

  const openEdit = (batch: OperatorBatch) => {
    setEditBatch(batch);
    setEditForm({
      title: batch.title,
      pricePerKg: String(batch.pricePerKg),
      totalKg: String(batch.totalKg),
      minOrderKg: String(batch.minOrderKg),
      deliveryCharge: String(batch.deliveryCharge),
      harvestDate: batch.harvestDate.slice(0, 10),
      description: batch.description,
    });
    setEditError(null);
  };

  const updateEdit = (patch: Partial<EditForm>) => {
    setEditForm((prev) => (prev ? { ...prev, ...patch } : prev));
    setEditError(null);
  };

  const submitEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editBatch || !editForm || editSubmitting) return;

    const soldKg = editBatch.totalKg - editBatch.availableKg;

    if (!editForm.title.trim()) return setEditError("Batch title is required.");
    if (!editForm.harvestDate)
      return setEditError("Harvest date is required.");
    if (!editForm.description.trim())
      return setEditError("Description is required.");
    if (!(Number(editForm.pricePerKg) > 0))
      return setEditError("Price per kg must be a positive number.");
    if (!(Number(editForm.minOrderKg) > 0))
      return setEditError("Minimum order must be a positive number.");
    if (!(Number(editForm.deliveryCharge) > 0))
      return setEditError("Delivery charge must be a positive number.");
    if (!(Number(editForm.totalKg) > 0))
      return setEditError("Total quantity must be a positive number.");
    if (Number(editForm.totalKg) < soldKg)
      return setEditError(
        `Total quantity cannot be below the ${soldKg} kg already sold.`
      );

    setEditSubmitting(true);
    setEditError(null);
    try {
      const updated = await batchRequest<OperatorBatch>(
        `/api/v1/batch/${editBatch._id}`,
        {
          method: "PATCH",
          headers: patchHeaders(),
          body: JSON.stringify({
            title: editForm.title.trim(),
            pricePerKg: Number(editForm.pricePerKg),
            totalKg: Number(editForm.totalKg),
            minOrderKg: Number(editForm.minOrderKg),
            deliveryCharge: Number(editForm.deliveryCharge),
            harvestDate: editForm.harvestDate,
            description: editForm.description.trim(),
          }),
        }
      );
      setBatches((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      toast.success("Batch updated.");
      setEditBatch(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to update batch."
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  const statCards: { label: string; value: number; tone: string }[] = [
    { label: "Total Batches", value: stats.total, tone: "text-zinc-900" },
    { label: "Open", value: stats.open, tone: "text-green-700" },
    { label: "Dispatched", value: stats.dispatched, tone: "text-amber-700" },
    { label: "Delivered", value: stats.delivered, tone: "text-sky-700" },
  ];

  // Signed out after the session resolved — the layout normally prevents this.
  if (!isPending && !email) {
    return (
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            My Batches
          </h1>
        </header>
        <div className={statePanelClass}>
          <p className="text-sm text-zinc-600">Please log in to view your batches.</p>
          <Link
            href="/login"
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            My Batches
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Manage your harvest batches, track stock, and update fulfilment
            status.
          </p>
        </div>
        <Link
          href="/dashboard/operator/add-batch"
          className="inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
        >
          + Add Batch
        </Link>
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

      {/* Status filter pills */}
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

      {/* Batches table / states */}
      {loading ? (
        <div className={statePanelClass}>
          <p className="animate-pulse text-sm text-zinc-500">
            Loading your batches…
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
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Batch</th>
                <th className="px-4 py-3 font-medium">Crop</th>
                <th className="px-4 py-3 font-medium">Harvest Date</th>
                <th className="px-4 py-3 font-medium">Sold / Total</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-sm text-zinc-500"
                  >
                    No batches with this status.
                  </td>
                </tr>
              )}
              {filtered.map((batch) => {
                const busy = pendingRow?.id === batch._id;
                const soldKg = batch.totalKg - batch.availableKg;
                return (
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
                    <td className="px-4 py-3 text-zinc-700">
                      {batch.cropName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                      {formatDate(batch.harvestDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                      {soldKg} / {batch.totalKg} kg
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
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {batch.status === "open" && (
                          <button
                            type="button"
                            onClick={() => openEdit(batch)}
                            disabled={busy}
                            className={actionButtonClass}
                          >
                            Edit
                          </button>
                        )}
                        {hasConfirmedOrders[batch._id] === false && (
                          <button
                            type="button"
                            onClick={() => setConfirm({ kind: "delete", batch })}
                            disabled={busy}
                            className={dangerButtonClass}
                          >
                            Delete
                          </button>
                        )}
                        {batch.status === "open" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void changeStatus(
                                  batch,
                                  "dispatched",
                                  "Batch marked as dispatched."
                                )
                              }
                              disabled={busy}
                              className={actionButtonClass}
                            >
                              {busy &&
                              pendingRow?.action === "dispatched"
                                ? "Working…"
                                : "Mark Dispatched"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirm({ kind: "cancel", batch })}
                              disabled={busy}
                              className={dangerButtonClass}
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {batch.status === "dispatched" && (
                          <button
                            type="button"
                            onClick={() =>
                              void changeStatus(
                                batch,
                                "delivered",
                                "Batch marked as delivered."
                              )
                            }
                            disabled={busy}
                            className={actionButtonClass}
                          >
                            {busy && pendingRow?.action === "delivered"
                              ? "Working…"
                              : "Mark Delivered"}
                          </button>
                        )}
                        <Link
                          href={`/dashboard/operator/batches/${batch._id}`}
                          className={actionButtonClass}
                        >
                          View Orders
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit modal */}
      {editBatch && editForm && (
        <div
          className={backdropClass}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !editSubmitting) {
              setEditBatch(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-batch-heading"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="edit-batch-heading"
                  className="text-lg font-bold text-zinc-900"
                >
                  Edit Batch
                </h2>
                <p className="mt-0.5 text-sm text-zinc-500">
                  {editBatch.title}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditBatch(null)}
                disabled={editSubmitting}
                className="rounded-md px-2 py-1 text-lg leading-none text-zinc-400 transition-colors hover:text-zinc-700 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={submitEdit} noValidate className="mt-5 space-y-4">
              {editError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {editError}
                </p>
              )}

              <div className="space-y-1.5">
                <label htmlFor="edit-title" className={labelClass}>
                  Batch Title
                </label>
                <input
                  id="edit-title"
                  type="text"
                  value={editForm.title}
                  onChange={(event) => updateEdit({ title: event.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="edit-price" className={labelClass}>
                    Price per kg (৳)
                  </label>
                  <input
                    id="edit-price"
                    type="number"
                    min="1"
                    value={editForm.pricePerKg}
                    onChange={(event) =>
                      updateEdit({ pricePerKg: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="edit-total" className={labelClass}>
                    Total Quantity (kg)
                  </label>
                  <input
                    id="edit-total"
                    type="number"
                    min="1"
                    value={editForm.totalKg}
                    onChange={(event) =>
                      updateEdit({ totalKg: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="edit-min-order" className={labelClass}>
                    Minimum Order (kg)
                  </label>
                  <input
                    id="edit-min-order"
                    type="number"
                    min="1"
                    value={editForm.minOrderKg}
                    onChange={(event) =>
                      updateEdit({ minOrderKg: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="edit-delivery" className={labelClass}>
                    Delivery Charge (৳)
                  </label>
                  <input
                    id="edit-delivery"
                    type="number"
                    min="1"
                    value={editForm.deliveryCharge}
                    onChange={(event) =>
                      updateEdit({ deliveryCharge: event.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <p className="text-xs text-zinc-400">
                Sold to date: {editBatch.totalKg - editBatch.availableKg} kg —
                total quantity cannot go below this.
              </p>

              <div className="space-y-1.5">
                <label htmlFor="edit-harvest" className={labelClass}>
                  Harvest Date
                </label>
                <input
                  id="edit-harvest"
                  type="date"
                  value={editForm.harvestDate}
                  onChange={(event) =>
                    updateEdit({ harvestDate: event.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="edit-description" className={labelClass}>
                  Description
                </label>
                <textarea
                  id="edit-description"
                  rows={4}
                  value={editForm.description}
                  onChange={(event) =>
                    updateEdit({ description: event.target.value })
                  }
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setEditBatch(null)}
                  disabled={editSubmitting}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {editSubmitting ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation modal (cancel / delete) */}
      {confirm && (
        <div
          className={backdropClass}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !confirmSubmitting) {
              setConfirm(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-heading"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2
              id="confirm-heading"
              className="text-lg font-bold text-zinc-900"
            >
              {confirm.kind === "cancel"
                ? "Cancel this batch?"
                : "Delete this batch?"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              {confirm.kind === "cancel"
                ? "Pre-orders will stop immediately. Any paid orders against this batch will become Refund Pending. This cannot be undone."
                : "This will permanently remove the batch and it can no longer be viewed by buyers. This cannot be undone."}
            </p>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirm(null)}
                disabled={confirmSubmitting}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:opacity-50"
              >
                Keep Batch
              </button>
              <button
                type="button"
                onClick={() => void runConfirm()}
                disabled={confirmSubmitting}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  confirm.kind === "cancel"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {confirmSubmitting
                  ? "Working…"
                  : confirm.kind === "cancel"
                    ? "Cancel Batch"
                    : "Delete Batch"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
