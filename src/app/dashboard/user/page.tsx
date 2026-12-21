"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { useSession } from "@/app/lib/auth-client";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const RECENT_ORDERS_COUNT = 5;

/** Buyer pre-order from `GET /api/v1/order/my?email=…`. */
type OrderRecord = {
  _id: string;
  cropName: string;
  batchTitle: string;
  quantityKg: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
};

/** Payment row from `GET /api/v1/payment/my?email=…` (only the fields stats need). */
type PaymentRecord = {
  amount: number;
  status: string;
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

const ORDER_STATUS_BADGE: Record<string, string> = {
  pending: "bg-zinc-100 text-zinc-600",
  confirmed: "bg-sky-100 text-sky-700",
  dispatched: "bg-amber-100 text-amber-700",
  delivered: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
  cancelled: "bg-orange-100 text-orange-700",
};

const PAYMENT_BADGE: Record<string, string> = {
  unpaid: "bg-zinc-100 text-zinc-600",
  paid: "bg-green-100 text-green-700",
  refund_pending: "bg-amber-100 text-amber-700",
};

const badgeClass = (tone: string) =>
  `inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`;

const statePanelClass =
  "rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center";

const statCardClass = "rounded-xl border border-zinc-200 bg-white p-4 shadow-sm";

const titleCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");

/** Order states that still count as in progress. */
const ACTIVE_STATUSES = ["pending", "confirmed", "dispatched"];

export default function UserDashboardPage() {
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const email = user?.email ?? null;

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [totalSpent, setTotalSpent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // This buyer's orders and payments, fetched together (both newest-first).
  useEffect(() => {
    if (isPending || !email) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const [orderRows, paymentRows] = await Promise.all([
          apiRequest<OrderRecord[]>(
            `/api/v1/order/my?email=${encodeURIComponent(email)}`
          ),
          apiRequest<PaymentRecord[]>(
            `/api/v1/payment/my?email=${encodeURIComponent(email)}`
          ),
        ]);

        if (cancelled) return;

        setOrders(Array.isArray(orderRows) ? orderRows : []);
        // Only settled (VALID) payments count as money spent.
        setTotalSpent(
          (Array.isArray(paymentRows) ? paymentRows : [])
            .filter((payment) => payment.status === "VALID")
            .reduce((sum, payment) => sum + payment.amount, 0)
        );
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load dashboard."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [email, isPending, reloadKey]);

  const stats = useMemo(() => {
    const sorted = [...orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return {
      total: orders.length,
      active: orders.filter((order) => ACTIVE_STATUSES.includes(order.status))
        .length,
      delivered: orders.filter((order) => order.status === "delivered").length,
      recent: sorted.slice(0, RECENT_ORDERS_COUNT),
    };
  }, [orders]);

  const statCards: { label: string; value: string; tone: string }[] = [
    { label: "Total Orders", value: String(stats.total), tone: "text-zinc-900" },
    { label: "Active Orders", value: String(stats.active), tone: "text-amber-600" },
    { label: "Delivered", value: String(stats.delivered), tone: "text-green-600" },
    {
      label: "Total Spent",
      value: `৳${totalSpent.toLocaleString()}`,
      tone: "text-sky-600",
    },
  ];

  const displayName = user?.name?.trim() || "there";

  const quickLinkClass =
    "inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700";

  const quickSecondaryClass =
    "inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700";

  return (
    <div className="space-y-6">
      {/* `loading` only applies once there is an email to fetch for — signed-out
          visitors fall through to the sign-in panel below. */}
      {isPending || (!!email && loading) ? (
        <div className={statePanelClass}>
          <p className="animate-pulse text-sm text-zinc-500">
            Loading your dashboard…
          </p>
        </div>
      ) : !email ? (
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            Please sign in to view your dashboard.
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Your orders and payments are tied to your KrishiHaat account.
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
      ) : (
        <>
          <header>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Dashboard Overview
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Hi {displayName}, here&apos;s a look at your recent orders.
            </p>
          </header>

          {/* Summary stat cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((stat) => (
              <div key={stat.label} className={statCardClass}>
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  {stat.label}
                </p>
                <p className={`mt-1 text-2xl font-bold ${stat.tone}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Recent orders */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Recent Orders
                </h2>
                <p className="mt-0.5 text-sm text-zinc-500">
                  Your latest {RECENT_ORDERS_COUNT} pre-orders.
                </p>
              </div>
              <Link
                href="/dashboard/user/orders"
                className="text-sm font-medium text-green-600 transition-colors hover:text-green-700"
              >
                View All Orders
              </Link>
            </div>

            {stats.recent.length === 0 ? (
              <div className="py-10 text-center">
                <h3 className="text-sm font-semibold text-zinc-900">
                  No orders yet
                </h3>
                <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
                  When you pre-order from a harvest batch, your orders will show
                  up here.
                </p>
                <Link
                  href="/batches"
                  className="mt-4 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
                >
                  Browse Harvests
                </Link>
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Crop / Batch</th>
                      <th className="px-3 py-2.5 font-medium">Kg</th>
                      <th className="px-3 py-2.5 font-medium">Amount</th>
                      <th className="px-3 py-2.5 font-medium">Order Status</th>
                      <th className="px-3 py-2.5 font-medium">Payment Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {stats.recent.map((order) => (
                      <tr key={order._id}>
                        <td className="px-3 py-3">
                          <span className="block font-medium text-zinc-900">
                            {order.cropName || "—"}
                          </span>
                          <span className="mt-0.5 block text-xs text-zinc-500">
                            {order.batchTitle}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-zinc-700">
                          {order.quantityKg} kg
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 font-medium text-zinc-900">
                          ৳{order.totalAmount.toLocaleString()}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={badgeClass(
                              ORDER_STATUS_BADGE[order.status] ??
                                "bg-zinc-100 text-zinc-600"
                            )}
                          >
                            {titleCase(order.status)}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={badgeClass(
                              PAYMENT_BADGE[order.paymentStatus] ??
                                "bg-zinc-100 text-zinc-600"
                            )}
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
          </section>

          {/* Quick links */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Quick Links
            </h2>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/dashboard/user/orders"
                className={quickLinkClass}
              >
                My Orders
              </Link>
              <Link
                href="/dashboard/user/payments"
                className={quickSecondaryClass}
              >
                Payment History
              </Link>
              <Link href="/batches" className={quickSecondaryClass}>
                Browse Harvests
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
