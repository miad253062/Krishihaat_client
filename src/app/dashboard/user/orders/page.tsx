"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { useSession } from "@/app/lib/auth-client";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "failed"
  | "cancelled";

type PaymentStatus = "unpaid" | "paid" | "refund_pending";

/** Buyer pre-order returned by `GET /api/v1/order/my`. */
type MyOrder = {
  _id: string;
  tranId: string;
  batchId: string;
  batchTitle: string;
  cropName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryDistrict: string;
  deliveryAddress: string;
  quantityKg: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

/** Calls the backend API and resolves with `data`, or throws the server message. */
async function orderRequest<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`);
  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !body?.success) {
    throw new Error(body?.message || `Request failed (${response.status}).`);
  }

  return body.data;
}

const ORDER_FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "failed", label: "Failed" },
] as const;

type OrderFilterKey = (typeof ORDER_FILTERS)[number]["key"];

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

const formatDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function MyOrdersPage() {
  const { data: session, isPending } = useSession();
  const email = session?.user?.email ?? null;

  const [orders, setOrders] = useState<MyOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<OrderFilterKey>("all");

  // Fetch the signed-in buyer's pre-orders.
  useEffect(() => {
    if (isPending || !email) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await orderRequest<MyOrder[]>(
          `/api/v1/order/my?email=${encodeURIComponent(email)}`
        );
        if (!cancelled) setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load your orders."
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

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (filter !== "all" && order.status !== filter) return false;
      if (!term) return true;
      return (
        order.tranId.toLowerCase().includes(term) ||
        order.batchTitle.toLowerCase().includes(term) ||
        order.cropName.toLowerCase().includes(term) ||
        order.deliveryDistrict.toLowerCase().includes(term)
      );
    });
  }, [orders, search, filter]);

  const stats = useMemo(() => {
    const active = orders.filter((order) =>
      ["confirmed", "dispatched"].includes(order.status)
    ).length;
    const delivered = orders.filter(
      (order) => order.status === "delivered"
    ).length;
    const totalSpent = orders
      .filter((order) => order.paymentStatus === "paid")
      .reduce((sum, order) => sum + order.totalAmount, 0);
    return { total: orders.length, active, delivered, totalSpent };
  }, [orders]);

  const statCards: { label: string; value: string; hint: string; tone: string }[] =
    [
      {
        label: "Total Orders",
        value: String(stats.total),
        hint: "all pre-orders placed",
        tone: "text-zinc-900",
      },
      {
        label: "Active Orders",
        value: String(stats.active),
        hint: "confirmed · dispatched",
        tone: "text-amber-700",
      },
      {
        label: "Delivered Orders",
        value: String(stats.delivered),
        hint: "completed fulfilment",
        tone: "text-green-700",
      },
      {
        label: "Total Spent (BDT)",
        value: `৳${stats.totalSpent.toLocaleString("en-US")}`,
        hint: "from paid orders",
        tone: "text-green-700",
      },
    ];

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            Track all your harvest batch pre-orders and delivery status.
          </p>
        </div>
        <Link
          href="/batches"
          className="inline-flex items-center justify-center self-start rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
        >
          Browse Batches
        </Link>
      </header>

      {isPending || loading ? (
        <div className={statePanelClass}>
          <p className="animate-pulse text-sm text-zinc-500">
            Loading your orders…
          </p>
        </div>
      ) : !email ? (
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            Please sign in to view your orders.
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Your pre-orders are tied to your KrishiHaat account.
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
      ) : orders.length === 0 ? (
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            You haven&apos;t placed any pre-orders yet.
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Browse open harvest batches and pre-order fresh produce straight
            from the farm.
          </p>
          <Link
            href="/batches"
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Browse Harvest Batches
          </Link>
        </div>
      ) : (
        <>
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
                <p className="mt-0.5 truncate text-xs text-zinc-400">
                  {stat.hint}
                </p>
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
                placeholder="Search by transaction, batch, crop, or district…"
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

          {/* Orders table */}
          {visibleOrders.length === 0 ? (
            <div className={statePanelClass}>
              <h2 className="text-base font-semibold text-zinc-900">
                No orders found
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                No orders match your search or selected status.
              </p>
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
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
              <table className="w-full min-w-[1080px] text-left text-sm">
                <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Transaction / Date</th>
                    <th className="px-4 py-3 font-medium">Batch / Crop</th>
                    <th className="px-4 py-3 font-medium">Delivery</th>
                    <th className="px-4 py-3 font-medium">Quantity</th>
                    <th className="px-4 py-3 font-medium">Total Amount</th>
                    <th className="px-4 py-3 font-medium">Order Status</th>
                    <th className="px-4 py-3 font-medium">Payment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {visibleOrders.map((order) => (
                    <tr key={order._id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-zinc-900">
                          {order.tranId}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {formatDate(order.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/batches/${order.batchId}`}
                          className="font-medium text-zinc-900 transition-colors hover:text-green-700"
                        >
                          {order.batchTitle}
                        </Link>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {order.cropName}
                        </p>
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
                        <span
                          className={badgeClass(ORDER_STATUS_BADGE[order.status])}
                        >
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
