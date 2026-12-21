"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useSession } from "@/app/lib/auth-client";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

/** Aggregated dashboard numbers from `GET /api/v1/operator/stats`. */
type Stats = {
  totalBatches: number;
  openBatches: number;
  totalKgSold: number;
  totalRevenue: number;
};

/** Batch row from `GET /api/v1/batch?operatorEmail=…` (chart only needs these). */
type ChartBatch = {
  _id: string;
  title: string;
  cropName: string;
  totalKg: number;
  availableKg: number;
};

type BatchListResponse = {
  batches: ChartBatch[];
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

const statePanelClass =
  "rounded-2xl border border-zinc-200 bg-white px-6 py-16 text-center";

const statCardClass = "rounded-xl border border-zinc-200 bg-white p-4 shadow-sm";

/** Keeps X-axis labels readable on both mobile and desktop. */
const shortenLabel = (value: string, max = 18) =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

export default function OperatorDashboardPage() {
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const email = user?.email ?? null;
  // Primitive so it's a safe effect dependency (a session object identity may change).
  const sessionVerified = typeof user?.isVerified === "boolean" ? user.isVerified : undefined;

  const [stats, setStats] = useState<Stats | null>(null);
  const [chartBatches, setChartBatches] = useState<ChartBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // null = not known yet (session didn't carry it and the lookup failed).
  const [verified, setVerified] = useState<boolean | null>(null);

  // Verification first (from the session), then the backend's aggregated stats.
  useEffect(() => {
    if (isPending || !email) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        // The session usually carries isVerified; fall back to the users API
        // when the session object doesn't include it.
        if (typeof sessionVerified === "boolean") {
          if (!cancelled) setVerified(sessionVerified);
        } else {
          try {
            const users = await apiRequest<
              { email: string; isVerified?: boolean }[]
            >(`/api/v1/user?search=${encodeURIComponent(email)}`);
            const match = users.find(
              (item) => item.email?.toLowerCase() === email.toLowerCase()
            );
            if (!cancelled) setVerified(match?.isVerified === true);
          } catch {
            if (!cancelled) setVerified(null);
          }
        }

        const data = await apiRequest<Stats>(
          `/api/v1/operator/stats?operatorEmail=${encodeURIComponent(email)}`
        );

        if (!cancelled) setStats(data);

        // Batches feed the "Batch Sales Overview" chart below the cards.
        const batchList = await apiRequest<BatchListResponse>(
          `/api/v1/batch?operatorEmail=${encodeURIComponent(email)}&limit=50`
        );

        if (!cancelled) setChartBatches(batchList.batches ?? []);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load dashboard."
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
  }, [email, isPending, reloadKey, sessionVerified]);

  const displayName = user?.name?.trim() || "there";
  const farmName = user?.farmName?.trim() || "your farm";

  const statCards: { label: string; value: string; tone: string }[] = stats
    ? [
        {
          label: "Total Batches",
          value: stats.totalBatches.toLocaleString(),
          tone: "text-zinc-900",
        },
        {
          label: "Open Batches",
          value: stats.openBatches.toLocaleString(),
          tone: "text-green-600",
        },
        {
          label: "Total Kg Sold",
          value: `${stats.totalKgSold.toLocaleString()} kg`,
          tone: "text-amber-600",
        },
        {
          label: "Total Revenue",
          value: `৳${stats.totalRevenue.toLocaleString()}`,
          tone: "text-sky-600",
        },
      ]
    : [];

  // One bar-pair per batch: what has sold vs. what is still available.
  const chartData = chartBatches.map((batch) => ({
    name: shortenLabel(batch.title || batch.cropName),
    sold: Math.max(batch.totalKg - batch.availableKg, 0),
    available: Math.max(batch.availableKg, 0),
  }));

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
            Your operator overview is tied to your KrishiHaat account.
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
          {verified === false && (
            <div
              role="status"
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 shadow-sm"
            >
              Your account is waiting for admin verification. You can create
              batches after you are verified.
            </div>
          )}

          <header>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Dashboard Overview
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Hi {displayName}, here&apos;s what&apos;s happening at {farmName}.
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

          {/* Batch sales chart */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5">
            <h2 className="text-base font-semibold text-zinc-900">
              Batch Sales Overview
            </h2>
            <p className="mt-0.5 text-sm text-zinc-500">
              Sold vs remaining quantity (kg) for each batch
            </p>

            {chartBatches.length === 0 ? (
              <p className="mt-6 pb-4 text-center text-sm text-zinc-500">
                No batches yet — publish your first harvest and its sales will
                show up here.
              </p>
            ) : (
              <div className="mt-4 w-full">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#f4f4f5"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      interval={0}
                      angle={-25}
                      textAnchor="end"
                      height={56}
                      tick={{ fontSize: 11, fill: "#71717a" }}
                      tickLine={false}
                    />
                    <YAxis
                      width={54}
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#71717a" }}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "#fafafa" }}
                      formatter={(value, name) => [`${value} kg`, name]}
                    />
                    <Legend />
                    <Bar
                      dataKey="sold"
                      name="Sold Kg"
                      fill="#16a34a"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={48}
                    />
                    <Bar
                      dataKey="available"
                      name="Available Kg"
                      fill="#e4e4e7"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={48}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Quick links */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
              Quick Links
            </h2>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard/operator/batches" className={quickLinkClass}>
                My Batches
              </Link>
              {verified === true ? (
                <Link
                  href="/dashboard/operator/add-batch"
                  className={quickSecondaryClass}
                >
                  Add Batch
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  title="Verify your account to create batches"
                  className="inline-flex cursor-not-allowed items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-400"
                >
                  Add Batch
                </span>
              )}
              <Link
                href="/dashboard/operator/orders"
                className={quickSecondaryClass}
              >
                Batch Orders
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
