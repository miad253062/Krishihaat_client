"use client";

import { useMemo, useState } from "react";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "failed"
  | "cancelled";

type PaymentStatus = "unpaid" | "paid" | "refund_pending";

/** Platform-wide buyer pre-order (orders API not built yet). */
type PlatformOrder = {
  _id: string;
  tranId: string;
  orderDate: string;
  batchTitle: string;
  cropName: string;
  buyerName: string;
  deliveryDistrict: string;
  farmName: string;
  quantityKg: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
};

// TODO: replace with GET /api/v1/order
const MOCK_ORDERS: PlatformOrder[] = [
  {
    _id: "69c0ffee00000000000000d1",
    tranId: "TRX-9F2K8M4L",
    orderDate: "2026-11-14",
    batchTitle: "Rajshahi Himshagor Mango, Early Harvest",
    cropName: "Himshahor Mango",
    buyerName: "Rahim Uddin",
    deliveryDistrict: "Dhaka",
    farmName: "GreenGrass",
    quantityKg: 25,
    totalAmount: 3000,
    status: "confirmed",
    paymentStatus: "paid",
  },
  {
    _id: "69c0ffee00000000000000d2",
    tranId: "TRX-7QW1N5P9",
    orderDate: "2026-11-16",
    batchTitle: "Rajshahi Himshagor Mango, Early Harvest",
    cropName: "Himshahor Mango",
    buyerName: "Fatema Akter",
    deliveryDistrict: "Chattogram",
    farmName: "GreenGrass",
    quantityKg: 15,
    totalAmount: 1800,
    status: "dispatched",
    paymentStatus: "paid",
  },
  {
    _id: "69c0ffee00000000000000d3",
    tranId: "TRX-4RT8V2X6",
    orderDate: "2026-11-08",
    batchTitle: "Bogura Potato, Winter Reserve",
    cropName: "Diamonda Potato",
    buyerName: "Karim Hossain",
    deliveryDistrict: "Rajshahi",
    farmName: "Barind Agro Farm",
    quantityKg: 40,
    totalAmount: 4800,
    status: "delivered",
    paymentStatus: "paid",
  },
  {
    _id: "69c0ffee00000000000000d4",
    tranId: "TRX-2HY6B3J7",
    orderDate: "2026-11-18",
    batchTitle: "Bogura Potato, Winter Reserve",
    cropName: "Diamonda Potato",
    buyerName: "Nusrat Jahan",
    deliveryDistrict: "Sylhet",
    farmName: "Barind Agro Farm",
    quantityKg: 10,
    totalAmount: 1200,
    status: "cancelled",
    paymentStatus: "refund_pending",
  },
  {
    _id: "69c0ffee00000000000000d5",
    tranId: "TRX-6LC5Z1K8",
    orderDate: "2026-11-20",
    batchTitle: "Cumilla Lime, Fresh Pick",
    cropName: "Desi Lime",
    buyerName: "Mehedi Hasan",
    deliveryDistrict: "Khulna",
    farmName: "Meghna Citrus",
    quantityKg: 20,
    totalAmount: 2400,
    status: "pending",
    paymentStatus: "unpaid",
  },
  {
    _id: "69c0ffee00000000000000d6",
    tranId: "TRX-1MN9C4R2",
    orderDate: "2026-11-12",
    batchTitle: "Cumilla Lime, Fresh Pick",
    cropName: "Desi Lime",
    buyerName: "Sabina Yeasmin",
    deliveryDistrict: "Cumilla",
    farmName: "Meghna Citrus",
    quantityKg: 8,
    totalAmount: 960,
    status: "failed",
    paymentStatus: "unpaid",
  },
  {
    _id: "69c0ffee00000000000000d7",
    tranId: "TRX-8KD3T7W5",
    orderDate: "2026-11-10",
    batchTitle: "Rajshahi Himshagor Mango, Early Harvest",
    cropName: "Himshahor Mango",
    buyerName: "Abdul Malek",
    deliveryDistrict: "Dhaka",
    farmName: "GreenGrass",
    quantityKg: 12,
    totalAmount: 1440,
    status: "delivered",
    paymentStatus: "paid",
  },
  {
    _id: "69c0ffee00000000000000d8",
    tranId: "TRX-3PJ7F9Q4",
    orderDate: "2026-11-21",
    batchTitle: "Bogura Potato, Winter Reserve",
    cropName: "Diamonda Potato",
    buyerName: "Shirin Akter",
    deliveryDistrict: "Bogura",
    farmName: "Barind Agro Farm",
    quantityKg: 30,
    totalAmount: 3600,
    status: "pending",
    paymentStatus: "unpaid",
  },
];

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

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function AllOrdersPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<OrderFilterKey>("all");

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return MOCK_ORDERS.filter((order) => {
      if (filter !== "all" && order.status !== filter) return false;
      if (!term) return true;
      return (
        order.tranId.toLowerCase().includes(term) ||
        order.buyerName.toLowerCase().includes(term) ||
        order.batchTitle.toLowerCase().includes(term) ||
        order.cropName.toLowerCase().includes(term) ||
        order.farmName.toLowerCase().includes(term)
      );
    });
  }, [search, filter]);

  const stats = useMemo(() => {
    const active = MOCK_ORDERS.filter((order) =>
      ["confirmed", "dispatched"].includes(order.status)
    ).length;
    const delivered = MOCK_ORDERS.filter(
      (order) => order.status === "delivered"
    ).length;
    const revenue = MOCK_ORDERS.filter(
      (order) => order.paymentStatus === "paid"
    ).reduce((sum, order) => sum + order.totalAmount, 0);
    return { total: MOCK_ORDERS.length, active, delivered, revenue };
  }, []);

  const statCards: { label: string; value: string; hint: string; tone: string }[] =
    [
      {
        label: "Total Orders",
        value: String(stats.total),
        hint: "across the platform",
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
        label: "Total Revenue (BDT)",
        value: `৳${stats.revenue.toLocaleString("en-US")}`,
        hint: "from paid orders",
        tone: "text-green-700",
      },
    ];

  const hasActiveFilters = filter !== "all" || search.trim() !== "";

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          All Orders
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Monitor all buyer pre-orders and payment statuses across the platform.
        </p>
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
            placeholder="Search by transaction, buyer, crop, or farm…"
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
          {hasActiveFilters && (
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
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">Transaction / Date</th>
                <th className="px-4 py-3 font-medium">Batch / Crop</th>
                <th className="px-4 py-3 font-medium">Buyer</th>
                <th className="px-4 py-3 font-medium">Operator / Farm</th>
                <th className="px-4 py-3 font-medium">Quantity</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Order Status</th>
                <th className="px-4 py-3 font-medium">Payment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {visibleOrders.map((order) => (
                <tr key={order._id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900">{order.tranId}</p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {formatDate(order.orderDate)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-800">
                      {order.batchTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {order.cropName}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-800">
                      {order.buyerName}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {order.deliveryDistrict}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-zinc-700">{order.farmName}</td>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
