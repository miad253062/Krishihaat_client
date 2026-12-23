"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type StatusCount = { status: string; count: number };
type CategoryCount = { category: string; count: number };

type AdminStats = {
  totalUsers: number;
  totalBuyers: number;
  totalOperators: number;
  verifiedOperators: number;
  pendingOperators: number;
  blockedUsers: number;
  totalCrops: number;
  activeCrops: number;
  totalBatches: number;
  openBatches: number;
  totalOrders: number;
  totalRevenue: number;
  ordersByStatus: StatusCount[];
  batchesByStatus: StatusCount[];
  cropsByCategory: CategoryCount[];
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

// Same-origin: next.config.ts rewrites /api/v1/* to the API server.
const API_BASE_URL = "";

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !body?.success) {
    throw new Error(body?.message || `Request failed (${response.status}).`);
  }

  return body.data;
}

const statePanelClass =
  "rounded-xl border border-zinc-200 bg-white px-6 py-16 text-center";

const statCardClass = "rounded-xl border border-zinc-200 bg-white p-4 shadow-sm";

const chartPanelClass = "rounded-xl border border-zinc-200 bg-white p-5";

const axisTick = { fontSize: 11, fill: "#71717a" };

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  confirmed: "#0ea5e9",
  dispatched: "#8b5cf6",
  delivered: "#16a34a",
  open: "#16a34a",
  failed: "#ef4444",
  cancelled: "#a1a1aa",
};

const colorFor = (key: string) => STATUS_COLORS[key] ?? "#16a34a";

const prettify = (value: string) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await apiRequest<AdminStats>("/api/v1/admin/stats", {
          credentials: "include",
        });
        if (!cancelled) setStats(data);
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
  }, [reloadKey]);

  const ordersData = (stats?.ordersByStatus ?? []).map((row) => ({
    name: prettify(row.status),
    key: row.status,
    count: row.count,
  }));
  const batchesData = (stats?.batchesByStatus ?? []).map((row) => ({
    name: prettify(row.status),
    key: row.status,
    count: row.count,
  }));
  const cropsData = (stats?.cropsByCategory ?? []).map((row) => ({
    name: row.category,
    key: row.category,
    count: row.count,
  }));

  const statCards: { label: string; value: string; subtitle?: string; tone: string }[] =
    stats
      ? [
          {
            label: "Total Users",
            value: stats.totalUsers.toLocaleString(),
            subtitle: `${stats.totalBuyers.toLocaleString()} buyers · ${stats.totalOperators.toLocaleString()} operators (${stats.verifiedOperators.toLocaleString()} verified) · ${stats.blockedUsers.toLocaleString()} blocked`,
            tone: "text-zinc-900",
          },
          {
            label: "Pending Operators",
            value: (stats.pendingOperators ?? 0).toLocaleString(),
            subtitle: "awaiting admin verification",
            tone: "text-amber-600",
          },
          {
            label: "Total Crops",
            value: stats.totalCrops.toLocaleString(),
            subtitle: `${stats.activeCrops.toLocaleString()} active`,
            tone: "text-green-600",
          },
          {
            label: "Total Batches",
            value: stats.totalBatches.toLocaleString(),
            subtitle: `${stats.openBatches.toLocaleString()} open`,
            tone: "text-green-600",
          },
          {
            label: "Total Orders",
            value: stats.totalOrders.toLocaleString(),
            tone: "text-zinc-900",
          },
          {
            label: "Total Revenue (BDT)",
            value: `৳${stats.totalRevenue.toLocaleString()}`,
            tone: "text-sky-600",
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      {loading ? (
        <div className={statePanelClass}>
          <p className="animate-pulse text-sm text-zinc-500">
            Loading admin overview…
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
      ) : !stats ? (
        <div className={statePanelClass}>
          <p className="text-sm text-zinc-500">No stats available.</p>
        </div>
      ) : (
        <>
          <header>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Admin Dashboard Overview
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Live platform numbers straight from MongoDB.
            </p>
          </header>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {statCards.map((stat) => (
              <div key={stat.label} className={statCardClass}>
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  {stat.label}
                </p>
                <p className={`mt-1 text-2xl font-bold ${stat.tone}`}>
                  {stat.value}
                </p>
                {stat.subtitle && (
                  <p className="mt-1 text-xs leading-snug text-zinc-500">
                    {stat.subtitle}
                  </p>
                )}
              </div>
            ))}
          </div>

          <section className={chartPanelClass}>
            <h2 className="text-base font-semibold text-zinc-900">
              Orders by Status
            </h2>
            <p className="mt-0.5 text-sm text-zinc-500">
              How many orders sit in each fulfillment stage
            </p>
            {ordersData.length === 0 ? (
              <p className="mt-6 pb-4 text-center text-sm text-zinc-500">
                No orders yet — orders will show up here once buyers check out.
              </p>
            ) : (
              <div className="mt-4 w-full">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart
                    data={ordersData}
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
                      tick={axisTick}
                      tickLine={false}
                    />
                    <YAxis
                      width={44}
                      allowDecimals={false}
                      tick={axisTick}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: "#fafafa" }}
                      formatter={(value) => [`${value} orders`, "Count"]}
                    />
                    <Bar dataKey="count" name="Orders" radius={[4, 4, 0, 0]} maxBarSize={56}>
                      {ordersData.map((row) => (
                        <Cell key={row.key} fill={colorFor(row.key)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className={chartPanelClass}>
              <h2 className="text-base font-semibold text-zinc-900">
                Batches by Status
              </h2>
              <p className="mt-0.5 text-sm text-zinc-500">
                Harvest batches grouped by lifecycle status
              </p>
              {batchesData.length === 0 ? (
                <p className="mt-6 pb-4 text-center text-sm text-zinc-500">
                  No batches yet — operator harvests will appear here.
                </p>
              ) : (
                <div className="mt-4 w-full">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart
                      data={batchesData}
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
                        tick={axisTick}
                        tickLine={false}
                      />
                      <YAxis
                        width={44}
                        allowDecimals={false}
                        tick={axisTick}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: "#fafafa" }}
                        formatter={(value) => [`${value} batches`, "Count"]}
                      />
                      <Bar
                        dataKey="count"
                        name="Batches"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={56}
                      >
                        {batchesData.map((row) => (
                          <Cell key={row.key} fill={colorFor(row.key)} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className={chartPanelClass}>
              <h2 className="text-base font-semibold text-zinc-900">
                Crops by Category
              </h2>
              <p className="mt-0.5 text-sm text-zinc-500">
                Catalog spread across fruit, vegetable, fish and more
              </p>
              {cropsData.length === 0 ? (
                <p className="mt-6 pb-4 text-center text-sm text-zinc-500">
                  No crops yet — the catalog is empty.
                </p>
              ) : (
                <div className="mt-4 w-full">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart
                      data={cropsData}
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
                        height={60}
                        tick={axisTick}
                        tickLine={false}
                      />
                      <YAxis
                        width={44}
                        allowDecimals={false}
                        tick={axisTick}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: "#fafafa" }}
                        formatter={(value) => [`${value} crops`, "Count"]}
                      />
                      <Bar
                        dataKey="count"
                        name="Crops"
                        fill="#16a34a"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={56}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
