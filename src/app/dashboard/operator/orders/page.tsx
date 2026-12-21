"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useSession } from "@/app/lib/auth-client";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const PAGE_SIZE = 10;

type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "failed"
  | "cancelled";

type PaymentStatus = "unpaid" | "paid" | "refund_pending";

/** Buyer order across one of the operator's harvest batches. */
type OperatorOrder = {
  _id: string;
  batchId: string;
  batchTitle: string;
  buyerName: string;
  buyerPhone: string;
  deliveryDistrict: string;
  deliveryAddress: string;
  quantityKg: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  /** Stripe checkout reference — absent on unpaid/failed orders. */
  tranId?: string;
  createdAt: string;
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
  batches: { _id: string; operatorEmail: string }[];
};

const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  paid: "Paid",
  unpaid: "Unpaid",
  refund_pending: "Refund Pending",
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

export default function OperatorOrdersPage() {
  const { data: session, isPending } = useSession();
  const email = session?.user?.email ?? null;

  const [orders, setOrders] = useState<OperatorOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState(1);

  // This operator's batches first, then every buyer order across them.
  useEffect(() => {
    if (isPending || !email) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      setPage(1);
      try {
        const batchList = await apiRequest<BatchListResponse>(
          `/api/v1/batch?operatorEmail=${encodeURIComponent(email)}&limit=200`
        );
        const batches = batchList.batches ?? [];

        const perBatch = await Promise.all(
          batches.map((batch) =>
            apiRequest<OperatorOrder[]>(`/api/v1/order/batch/${batch._id}`)
          )
        );

        // One flat list, newest order first.
        const merged = perBatch
          .flat()
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );

        if (!cancelled) setOrders(merged);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load orders."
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

  const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
  const pageOrders = orders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
            Loading your orders…
          </p>
        </div>
      ) : !email ? (
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            Please sign in to view your orders.
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Your batch orders are tied to your KrishiHaat account.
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
            No orders yet
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            As soon as buyers pre-order from your harvest batches, their orders
            will show up here.
          </p>
          <Link
            href="/dashboard/operator/batches"
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Go to My Batches
          </Link>
        </div>
      ) : (
        <>
          {/* Orders table — page X of the full, newest-first list */}
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Buyer Name</th>
                  <th className="px-4 py-3 font-medium">Buyer Address</th>
                  <th className="px-4 py-3 font-medium">Total Ordered Kg</th>
                  <th className="px-4 py-3 font-medium">Transaction ID</th>
                  <th className="px-4 py-3 font-medium">Payment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {pageOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="px-4 py-3 font-medium text-zinc-900">
                      {order.buyerName}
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
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-zinc-700">
                      {order.tranId || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={badgeClass(PAYMENT_BADGE[order.paymentStatus])}
                      >
                        {PAYMENT_LABEL[order.paymentStatus]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {orders.length > PAGE_SIZE && (
            <nav
              aria-label="Orders pagination"
              className="flex flex-col items-center justify-between gap-3 sm:flex-row"
            >
              <p className="text-sm text-zinc-500">
                Page {page} of {totalPages} ({orders.length} total orders)
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => current - 1)}
                  disabled={page === 1}
                  className="rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-zinc-200 disabled:hover:text-zinc-600"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={page === totalPages}
                  className="rounded-md border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:border-green-600 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-zinc-200 disabled:hover:text-zinc-600"
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
