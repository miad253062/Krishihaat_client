"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { useSession } from "@/app/lib/auth-client";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type BatchStatus = "open" | "dispatched" | "delivered" | "cancelled";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "failed"
  | "cancelled";

type PaymentStatus = "unpaid" | "paid" | "refund_pending";

/** Batch shape returned by `GET /api/v1/batch/:id`. */
type BatchSummary = {
  _id: string;
  title: string;
  cropName: string;
  district: string;
  status: BatchStatus;
  totalKg: number;
  availableKg: number;
  operatorEmail: string;
};

/** Buyer order row returned by `GET /api/v1/order/batch/:id`. */
type BatchOrder = {
  _id: string;
  buyerName: string;
  buyerPhone: string;
  deliveryDistrict: string;
  deliveryAddress: string;
  quantityKg: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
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

const ORDER_FILTERS = [
  { key: "all", label: "All" },
  { key: "confirmed", label: "Confirmed" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "pending", label: "Pending" },
  { key: "failed", label: "Failed" },
] as const;

type OrderFilterKey = (typeof ORDER_FILTERS)[number]["key"];

const BATCH_STATUS_BADGE: Record<BatchStatus, string> = {
  open: "bg-green-100 text-green-700",
  dispatched: "bg-amber-100 text-amber-700",
  delivered: "bg-sky-100 text-sky-700",
  cancelled: "bg-red-100 text-red-700",
};

const ORDER_STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "bg-zinc-100 text-zinc-600",
  confirmed: "bg-sky-100 text-sky-700",
  dispatched: "bg-amber-100 text-amber-700",
  delivered: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
  cancelled: "bg-orange-100 text-orange-700",
};

const PAYMENT_BADGE: Record<PaymentStatus, string> = {
  unpaid: "bg-zinc-100 text-zinc-600",
  paid: "bg-green-100 text-green-700",
  refund_pending: "bg-amber-100 text-amber-700",
};

const badgeClass = (tone: string) =>
  `inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`;

const statePanelClass =
  "rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center";

const titleCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");

export default function BatchOrdersPage(props: PageProps<
  "/dashboard/operator/batches/[id]"
>) {
  const { id } = use(props.params);

  const { data: session, isPending: sessionPending } = useSession();
  const email = session?.user?.email ?? null;

  const [batch, setBatch] = useState<BatchSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<OrderFilterKey>("all");

  // Buyer rows from the orders API, updated in place by markOrderStatus.
  const [orders, setOrders] = useState<BatchOrder[]>([]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<{ id: string; message: string } | null>(
    null
  );

  // Fetch the batch header and this batch's buyer orders together.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [batchData, orderData] = await Promise.all([
          batchRequest<BatchSummary>(`/api/v1/batch/${id}`),
          batchRequest<BatchOrder[]>(`/api/v1/order/batch/${id}`),
        ]);
        if (!cancelled) {
          setBatch(batchData);
          setOrders(Array.isArray(orderData) ? orderData : []);
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : "Failed to load batch.";
          // Invalid id (400) or unknown batch (404) → Next's not-found page.
          if (message.includes("Invalid batch id") || message.includes("Batch not found")) {
            setMissing(true);
          } else {
            setError(message);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  if (missing) notFound();

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (filter !== "all" && order.status !== filter) return false;
      if (!term) return true;
      return (
        order.buyerName.toLowerCase().includes(term) ||
        order.buyerPhone.toLowerCase().includes(term) ||
        order.deliveryDistrict.toLowerCase().includes(term)
      );
    });
  }, [orders, search, filter]);

  const stats = useMemo(() => {
    const soldKg = orders.filter((order) =>
      ["confirmed", "dispatched", "delivered"].includes(order.status)
    ).reduce((sum, order) => sum + order.quantityKg, 0);
    const revenue = orders
      .filter((order) => order.paymentStatus === "paid")
      .reduce((sum, order) => sum + order.totalAmount, 0);
    return { totalOrders: orders.length, soldKg, revenue };
  }, [orders]);

  // One step at a time: confirmed → dispatched → delivered (PATCH status).
  const markOrderStatus = async (
    order: BatchOrder,
    nextStatus: Extract<OrderStatus, "dispatched" | "delivered">
  ) => {
    if (updatingId) return;
    setUpdatingId(order._id);
    setRowError(null);

    try {
      await batchRequest<BatchOrder>(`/api/v1/order/${order._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      // Flip the badge locally so the table updates without a reload.
      setOrders((prev) =>
        prev.map((item) =>
          item._id === order._id ? { ...item, status: nextStatus } : item
        )
      );
    } catch (err) {
      setRowError({
        id: order._id,
        message:
          err instanceof Error ? err.message : "Could not update order status.",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/operator/batches"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-green-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Batches
        </Link>
        <div className={statePanelClass}>
          <p className="animate-pulse text-sm text-zinc-500">
            Loading batch orders…
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/operator/batches"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-green-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Batches
        </Link>
        <div className={statePanelClass}>
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-4 rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!batch) return null;

  // This page is the owner's buyer list — deny other operators.
  if (!sessionPending && email && batch.operatorEmail !== email) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/operator/batches"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-green-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Batches
        </Link>
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            This batch belongs to another operator.
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            You can only view orders for batches you own.
          </p>
          <Link
            href="/dashboard/operator/batches"
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Go to My Batches
          </Link>
        </div>
      </div>
    );
  }

  const statCards: { label: string; value: string; hint: string; tone: string }[] =
    [
      {
        label: "Total Orders",
        value: String(stats.totalOrders),
        hint: "for this batch",
        tone: "text-zinc-900",
      },
      {
        label: "Total Kg Sold",
        value: `${stats.soldKg} kg`,
        hint: "confirmed · dispatched · delivered",
        tone: "text-green-700",
      },
      {
        label: "Kg Left",
        value: `${batch.availableKg} kg`,
        hint: `of ${batch.totalKg} kg total`,
        tone: "text-amber-700",
      },
      {
        label: "Revenue for this Batch",
        value: `৳${stats.revenue.toLocaleString("en-US")}`,
        hint: "from paid orders",
        tone: "text-green-700",
      },
    ];

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/operator/batches"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-green-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Batches
      </Link>

      {/* Batch header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            {batch.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            <span className="font-medium text-green-700">{batch.cropName}</span>
            <span className="mx-1.5 text-zinc-300">•</span>
            {batch.district}
          </p>
        </div>
        <span
          className={`inline-block self-start whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide sm:self-auto ${BATCH_STATUS_BADGE[batch.status]}`}
        >
          {batch.status}
        </span>
      </header>

      {/* Summary stat cards */}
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
            <p className="mt-0.5 truncate text-xs text-zinc-400">{stat.hint}</p>
          </div>
        ))}
      </div>

      {/* Search + status filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, phone, or district…"
            aria-label="Search orders"
            className="w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-3.5 pr-3.5 text-sm text-zinc-900 placeholder-zinc-400 transition-colors focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {ORDER_FILTERS.map((item) => (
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

      {/* Buyer orders table */}
      {visibleOrders.length === 0 ? (
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            No orders found
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            No buyers match your search or selected status.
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
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Buyer Name</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">
                  Delivery District &amp; Address
                </th>
                <th className="px-4 py-3 font-medium">Kg</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Order Status</th>
                <th className="px-4 py-3 font-medium">Payment Status</th>
                <th className="px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {visibleOrders.map((order) => (
                <tr key={order._id}>
                  <td className="px-4 py-3 font-medium text-zinc-900">
                    {order.buyerName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {order.buyerPhone}
                  </td>
                  <td className="px-4 py-3 text-zinc-700">
                    <span className="block font-medium text-zinc-800">
                      {order.deliveryDistrict}
                    </span>
                    <span className="mt-0.5 block text-xs text-zinc-500">
                      {order.deliveryAddress}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {order.quantityKg} kg
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-900">
                    ৳{order.totalAmount.toLocaleString("en-US")}
                  </td>
                  <td className="px-4 py-3">
                    <span className={badgeClass(ORDER_STATUS_BADGE[order.status])}>
                      {titleCase(order.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={badgeClass(PAYMENT_BADGE[order.paymentStatus])}
                    >
                      {titleCase(order.paymentStatus)}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top">
                    {order.status === "confirmed" ? (
                      <button
                        type="button"
                        disabled={updatingId !== null}
                        onClick={() => void markOrderStatus(order, "dispatched")}
                        aria-label={`Mark order of ${order.buyerName} as dispatched`}
                        className="inline-flex items-center whitespace-nowrap rounded-md bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {updatingId === order._id
                          ? "Updating…"
                          : "Mark Dispatched"}
                      </button>
                    ) : order.status === "dispatched" ? (
                      <button
                        type="button"
                        disabled={updatingId !== null}
                        onClick={() => void markOrderStatus(order, "delivered")}
                        aria-label={`Mark order of ${order.buyerName} as delivered`}
                        className="inline-flex items-center whitespace-nowrap rounded-md bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {updatingId === order._id
                          ? "Updating…"
                          : "Mark Delivered"}
                      </button>
                    ) : (
                      <span className="text-zinc-400" aria-hidden="true">
                        —
                      </span>
                    )}
                    {rowError?.id === order._id && (
                      <p
                        role="alert"
                        className="mt-1.5 max-w-[13rem] text-xs font-medium text-red-600"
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
    </div>
  );
}
