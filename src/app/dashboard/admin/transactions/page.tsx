"use client";

import { useEffect, useMemo, useState } from "react";

// Same-origin: next.config.ts rewrites /api/v1/* to the API server.
const API_BASE_URL = "";

type PaymentStatus = "VALID" | "CANCELLED";

type PlatformPayment = {
  _id: string;
  tranId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod?: string;
  buyerEmail: string;
  operatorEmail: string;
  cropName: string;
  createdAt: string;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

async function paymentRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !body?.success) {
    throw new Error(body?.message || `Request failed (${response.status}).`);
  }

  return body.data;
}

const FILTERS = [
  { key: "all", label: "All" },
  { key: "VALID", label: "Valid" },
  { key: "CANCELLED", label: "Cancelled" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

const STATUS_BADGE: Record<PaymentStatus, string> = {
  VALID: "bg-green-100 text-green-700",
  CANCELLED: "bg-amber-100 text-amber-700",
};

const formatDate = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statePanelClass =
  "rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center";

export default function AdminTransactionsPage() {
  const [payments, setPayments] = useState<PlatformPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [filter, setFilter] = useState<FilterKey>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput), 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await paymentRequest<PlatformPayment[]>(
          "/api/v1/payment",
          { credentials: "include" }
        );
        if (!cancelled) setPayments(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load transactions."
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
  }, [reloadKey]);

  const query = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    return payments.filter((payment) => {
      if (filter !== "all" && payment.status !== filter) return false;
      if (!query) return true;
      return [payment.tranId, payment.cropName, payment.buyerEmail, payment.operatorEmail]
        .some((value) => (value ?? "").toLowerCase().includes(query));
    });
  }, [payments, filter, query]);

  const validPayments = useMemo(
    () => payments.filter((payment) => payment.status === "VALID"),
    [payments]
  );

  const totalValidRevenue = useMemo(
    () => validPayments.reduce((sum, payment) => sum + payment.amount, 0),
    [validPayments]
  );

  const statCards: { label: string; value: string; tone: string }[] = [
    {
      label: "Total Transactions",
      value: String(payments.length),
      tone: "text-zinc-900",
    },
    {
      label: "Valid Payments",
      value: String(validPayments.length),
      tone: "text-green-700",
    },
    {
      label: "Cancelled",
      value: String(payments.length - validPayments.length),
      tone: "text-amber-700",
    },
    {
      label: "Total Valid Revenue (BDT)",
      value: `৳${totalValidRevenue.toLocaleString("en-US")}`,
      tone: "text-sky-600",
    },
  ];

  const hasActiveFilters = filter !== "all" || query !== "";

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Transactions
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Every payment recorded on the platform, with total verified revenue.
        </p>
      </header>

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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search by tran ID, crop, or email…"
            aria-label="Search transactions"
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

      {loading ? (
        <div className={statePanelClass}>
          <p className="animate-pulse text-sm text-zinc-500">
            Loading transactions…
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
      ) : filtered.length === 0 ? (
        <div className={statePanelClass}>
          <h2 className="text-base font-semibold text-zinc-900">
            {hasActiveFilters ? "No transactions found" : "No transactions yet"}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            {hasActiveFilters
              ? "No payments match your search or selected status."
              : "Payments will appear here once buyers complete checkout."}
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
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Crop / Batch</th>
                <th className="px-4 py-3 font-medium">Buyer</th>
                <th className="px-4 py-3 font-medium">Operator</th>
                <th className="px-4 py-3 font-medium">Transaction ID</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.map((payment) => (
                <tr key={payment._id ?? payment.tranId}>
                  <td className="px-4 py-3 font-medium text-zinc-900">
                    {payment.cropName || "—"}
                  </td>
                  <td className="px-4 py-3 text-zinc-700">
                    {payment.buyerEmail || "—"}
                  </td>
                  <td className="px-4 py-3 text-zinc-700">
                    {payment.operatorEmail || "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-zinc-700">
                    {payment.tranId || "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-900">
                    ৳{payment.amount.toLocaleString("en-US")}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        STATUS_BADGE[payment.status] ?? "bg-zinc-100 text-zinc-600"
                      }`}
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
