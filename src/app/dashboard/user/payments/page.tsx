"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useSession } from "@/app/lib/auth-client";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/** Payment row returned by `GET /api/v1/payment/my?email=…`. */
type PaymentRecord = {
  _id?: string;
  cropName: string;
  batchId: string;
  amount: number;
  tranId: string;
  /** `cardType` isn't stored by the backend yet — typed optional so a future
   *  field shows up automatically, with `paymentMethod` as the live fallback. */
  cardType?: string;
  paymentMethod?: string;
  status: string;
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

const STATUS_BADGE: Record<string, string> = {
  VALID: "bg-green-100 text-green-700",
  FAILED: "bg-red-100 text-red-700",
  CANCELLED: "bg-amber-100 text-amber-700",
};

const badgeClass = (tone: string) =>
  `inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`;

const statePanelClass =
  "rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center";

/** "21 Dec 2026" */
const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const titleCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");

export default function PaymentHistoryPage() {
  const { data: session, isPending } = useSession();
  const email = session?.user?.email ?? null;

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // This buyer's payment history, newest first (server already sorts).
  useEffect(() => {
    if (isPending || !email) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await apiRequest<PaymentRecord[]>(
          `/api/v1/payment/my?email=${encodeURIComponent(email)}`
        );
        if (!cancelled) setPayments(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load payments."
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

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Payment History
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          View all your pre-order payment transactions.
        </p>
      </header>

      {/* `loading` only applies once there is an email to fetch for — signed-out
          visitors fall through to the sign-in panel below. */}
      {isPending || (!!email && loading) ? (
        <div className={statePanelClass}>
          <p className="animate-pulse text-sm text-zinc-500">
            Loading your payments…
          </p>
        </div>
      ) : !email ? (
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            Please sign in to view your payment history.
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Your transactions are tied to your KrishiHaat account.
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
      ) : payments.length === 0 ? (
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            No payments yet
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            When you pre-order from a harvest batch, your payment transactions
            will show up here.
          </p>
          <Link
            href="/batches"
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Browse Harvests
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Batch / Crop</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Transaction ID</th>
                <th className="px-4 py-3 font-medium">Method</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {payments.map((payment, index) => (
                <tr key={payment._id ?? payment.tranId ?? index}>
                  <td className="px-4 py-3 font-medium text-zinc-900">
                    {payment.cropName || "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-900">
                    ৳{payment.amount.toLocaleString()}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-zinc-700">
                    {payment.tranId || "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {payment.cardType ||
                      (payment.paymentMethod
                        ? titleCase(payment.paymentMethod)
                        : "—")}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={badgeClass(
                        STATUS_BADGE[payment.status] ?? "bg-zinc-100 text-zinc-600"
                      )}
                    >
                      {payment.status || "—"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-700">
                    {formatDate(payment.createdAt)}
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
