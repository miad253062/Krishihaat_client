"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, Package, Sprout, User } from "lucide-react";

import { type HarvestBatch } from "@/components/BatchCard";

type BatchDetail = HarvestBatch & {
  category: string;
  description: string;
  operatorName: string;
  minOrderKg: number;
  deliveryCharge: number;
};

const batches: BatchDetail[] = [
  {
    _id: "69c0ffee000000000000000a",
    title: "Rajshahi Himsagar Mango, Early Harvest",
    cropName: "Himsagar Mango",
    category: "Fruit",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Mangos_-_single_and_halved.jpg/3840px-Mangos_-_single_and_halved.jpg",
    district: "Rajshahi",
    harvestDate: "2027-05-18",
    pricePerKg: 120,
    availableKg: 1250,
    farmName: "Barind Mango Growers",
    status: "open",
    description:
      "Sweet, fibreless Himsagar mangoes hand-picked from mature Barind orchards, sorted and packed the same day they leave the farm. Early-harvest fruit carries a lighter colour but full aroma — ideal for retailers and gift packaging.",
    operatorName: "Abdur Rahman",
    minOrderKg: 15,
    deliveryCharge: 120,
  },
  {
    _id: "69c0ffee0000000000000009",
    title: "Chapainawabganj Bombay Lychee, First Pick",
    cropName: "Bombay Lychee",
    category: "Fruit",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/4/46/Litchi_chinensis_fruits.JPG",
    district: "Chapainawabganj",
    harvestDate: "2027-05-24",
    pricePerKg: 180,
    availableKg: 640,
    farmName: "Mahananda Lychee Orchards",
    status: "open",
    description:
      "Thin-skinned Bombay lychee from the Chapainawabganj belt, harvested at peak ripeness and hydro-cooled before dispatch. Best suited for same-week retail and juice processors.",
    operatorName: "Mizanur Haque",
    minOrderKg: 10,
    deliveryCharge: 100,
  },
  {
    _id: "69c0ffee0000000000000008",
    title: "Dinajpur Chinigura Aromatic Rice",
    cropName: "Chinigura Rice",
    category: "Rice & Grain",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/0/0a/20201102.Hengnan.Hybrid_rice_Sanyou-1.6.jpg",
    district: "Dinajpur",
    harvestDate: "2027-07-30",
    pricePerKg: 95,
    availableKg: 3200,
    farmName: "Nagardanga Grain Collective",
    status: "open",
    description:
      "Aromatic short-grain Chinigura rice, sun-dried and milled to order from Nagardanga's own storage. Known for its fragrance when cooked and popular with specialty retailers.",
    operatorName: "Shahidul Islam",
    minOrderKg: 50,
    deliveryCharge: 200,
  },
  {
    _id: "69c0ffee0000000000000007",
    title: "Raw Sundarbans Sidr Honey, Spring Harvest",
    cropName: "Sundarbans Honey",
    category: "Honey & Dairy",
    image: "https://upload.wikimedia.org/wikipedia/commons/c/cc/Runny_hunny.jpg",
    district: "Khulna",
    harvestDate: "2027-04-10",
    pricePerKg: 650,
    availableKg: 180,
    farmName: "Sundarban Forest Beekeepers",
    status: "open",
    description:
      "Raw, unheated Sidr honey collected by licensed forest beekeepers from the Sundarbans spring flow. Lab-checked for purity and packed in food-grade jars.",
    operatorName: "Kamal Pasha",
    minOrderKg: 5,
    deliveryCharge: 90,
  },
  {
    _id: "69c0ffee0000000000000006",
    title: "Munshiganj Winter Potato, Rabi Harvest",
    cropName: "Winter Potato",
    category: "Vegetable",
    image: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Patates.jpg",
    district: "Munshiganj",
    harvestDate: "2027-02-20",
    pricePerKg: 42,
    availableKg: 0,
    farmName: "Jamuna River Potato Farms",
    status: "open",
    description:
      "Firm, medium-sized rabi potatoes from Munshiganj's silty belt, graded for uniform size. This batch is fully reserved — the next planting is already in the ground.",
    operatorName: "Jahangir Alam",
    minOrderKg: 20,
    deliveryCharge: 150,
  },
  {
    _id: "69c0ffee0000000000000005",
    title: "Gomastapur Amrapali Mango, Mid Season",
    cropName: "Amrapali Mango",
    category: "Fruit",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Mangos_-_single_and_halved.jpg/3840px-Mangos_-_single_and_halved.jpg",
    district: "Chapainawabganj",
    harvestDate: "2027-06-05",
    pricePerKg: 140,
    availableKg: 980,
    farmName: "Gomastapur Amrapali Gardens",
    status: "delivered",
    description:
      "Deep-orange, low-fibre Amrapali mangoes that completed the full pre-order cycle. This batch has been confirmed delivered to all buyers.",
    operatorName: "Nurul Absar",
    minOrderKg: 15,
    deliveryCharge: 110,
  },
  {
    _id: "69c0ffee0000000000000004",
    title: "Jamuna Catla Fish, Winter Catch",
    cropName: "Catla Fish",
    category: "Fish",
    image: "https://upload.wikimedia.org/wikipedia/commons/e/e0/Catla_catla.JPG",
    district: "Brahmanbaria",
    harvestDate: "2027-01-15",
    pricePerKg: 260,
    availableKg: 750,
    farmName: "Kirtipur Freshwater Fish Farm",
    status: "open",
    description:
      "Fresh-water Catla from aerated ponds in Brahmanbaria, harvested to order in the winter window when the fish carry the best fat content. Chilled within an hour of harvest.",
    operatorName: "Rafiqul Islam",
    minOrderKg: 20,
    deliveryCharge: 180,
  },
  {
    _id: "69c0ffee0000000000000003",
    title: "Natore Turmeric, Rabi Harvest",
    cropName: "Turmeric",
    category: "Spice",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/a/ab/Turmeric_inflorescence.jpg",
    district: "Natore",
    harvestDate: "2027-04-02",
    pricePerKg: 130,
    availableKg: 1400,
    farmName: "Barind Spice Growers",
    status: "open",
    description:
      "High-curcumin turmeric rhizomes from Natore's rabi fields, dried naturally and cleaned for retail packs. Deep-orange stock suited to spice blenders and households.",
    operatorName: "Hasan Mahmud",
    minOrderKg: 25,
    deliveryCharge: 160,
  },
  {
    _id: "69c0ffee0000000000000002",
    title: "Ishwardi Fresh Cow Milk, Daily Supply",
    cropName: "Cow Milk",
    category: "Honey & Dairy",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Glass_of_Milk_%2833657535532%29.jpg/1280px-Glass_of_Milk_%2833657535532%29.jpg",
    district: "Pabna",
    harvestDate: "2027-01-05",
    pricePerKg: 90,
    availableKg: 500,
    farmName: "Ishwardi Dairy Collective",
    status: "dispatched",
    description:
      "Pasteurised cow milk from Ishwardi's smallholder dairy collective, chilled within minutes of milking. This batch has left the farm and is on its way to buyers.",
    operatorName: "Sohel Rana",
    minOrderKg: 10,
    deliveryCharge: 80,
  },
  {
    _id: "69c0ffee0000000000000001",
    title: "Sherpur Red Onion, Rabi Harvest",
    cropName: "Red Onion",
    category: "Vegetable",
    image: "https://upload.wikimedia.org/wikipedia/commons/a/a2/Mixed_onions.jpg",
    district: "Bogura",
    harvestDate: "2027-03-12",
    pricePerKg: 58,
    availableKg: 4500,
    farmName: "Sherpur Onion Farmers",
    status: "open",
    description:
      "Colour-sorted red onion from Bogura's storers, cured for long keeping and sold straight from farm gates. Ideal for wholesale buyers and kitchen markets.",
    operatorName: "Mofizur Rahman",
    minOrderKg: 40,
    deliveryCharge: 200,
  },
];

export default function BatchDetailPage(props: PageProps<"/batches/[id]">) {
  const { id } = use(props.params);
  // Mock lookup — replace this with a real API fetch later (the array above is mock data).
  const batch = batches.find((b) => b._id === id);

  const [quantity, setQuantity] = useState(0);
  const [placed, setPlaced] = useState(false);
  const [noticeType, setNoticeType] = useState<"Feedback" | "Complaint">(
    "Feedback"
  );
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!batch) {
    return (
      <section className="bg-zinc-50 px-4 py-24">
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Harvest Batch Not Found
          </h1>
          <p className="text-sm text-zinc-600">
            The harvest batch you are looking for does not exist or has been
            removed.
          </p>
          <Link
            href="/batches"
            className="inline-flex items-center justify-center rounded-md bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Back to Harvest Batches
          </Link>
        </div>
      </section>
    );
  }

  const clamp = (v: number) =>
    Math.min(Math.max(v, batch.minOrderKg), batch.availableKg);
  const unavailable = batch.status !== "open" || batch.availableKg === 0;
  const qty = unavailable ? 0 : clamp(quantity);
  const subtotal = qty * batch.pricePerKg;
  const delivery = unavailable ? 0 : batch.deliveryCharge;
  const total = subtotal + delivery;
  const buttonLabel =
    batch.status === "dispatched"
      ? "Dispatched"
      : batch.status === "delivered"
        ? "Delivered"
        : batch.availableKg === 0
          ? "Sold Out"
          : "Pre-Order Now";
  const statusLabel =
    batch.status === "open"
      ? batch.availableKg === 0
        ? "Sold Out"
        : "Open"
      : batch.status === "dispatched"
        ? "Dispatched"
        : "Delivered";
  const statusStyles =
    batch.status === "dispatched"
      ? "bg-amber-100 text-amber-700"
      : batch.status === "delivered" || batch.availableKg > 0
        ? "bg-green-100 text-green-700"
        : "bg-zinc-100 text-zinc-600";

  const meta = [
    { icon: MapPin, label: "District", value: batch.district },
    {
      icon: Calendar,
      label: "Harvest Date",
      value: new Date(batch.harvestDate).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    },
    { icon: Sprout, label: "Farm Name", value: batch.farmName },
    { icon: User, label: "Operator Name", value: batch.operatorName },
    {
      icon: Package,
      label: "Minimum Order",
      value: `${batch.minOrderKg} kg`,
    },
  ];

  return (
    <section className="bg-zinc-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/batches"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-green-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Harvest Batches
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div>
            <div className="relative overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={batch.image}
                alt={batch.cropName}
                className="aspect-[16/10] w-full object-cover"
              />
              <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-700">
                {batch.category}
              </span>
              <span
                className={`absolute right-4 top-4 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${statusStyles}`}
              >
                {statusLabel}
              </span>
            </div>

            <h1 className="mt-6 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
              {batch.title}
            </h1>
            <p className="mt-2 text-sm font-semibold uppercase tracking-wider text-green-700">
              {batch.cropName}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-zinc-600">
              {batch.description}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-zinc-200 bg-white p-5 sm:grid-cols-2">
              {meta.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                      {label}
                    </p>
                    <p className="mt-0.5 truncate text-sm font-medium text-zinc-900">
                      {value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="rounded-2xl border border-zinc-200 bg-white p-6">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-green-700">
                  ৳{batch.pricePerKg}
                  <span className="text-sm font-medium text-zinc-500"> / kg</span>
                </span>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                  {batch.availableKg} kg available
                </span>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="quantity"
                  className="text-sm font-medium text-zinc-700"
                >
                  Quantity (kg)
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={unavailable}
                    onClick={() => setQuantity(clamp(qty - batch.minOrderKg))}
                    className="h-10 w-10 shrink-0 rounded-md border border-zinc-300 text-lg leading-none text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    −
                  </button>
                  <input
                    id="quantity"
                    type="number"
                    min={batch.minOrderKg}
                    max={batch.availableKg}
                    step={batch.minOrderKg}
                    value={qty}
                    disabled={unavailable}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="h-10 w-full rounded-md border border-zinc-300 px-3 text-center text-sm text-zinc-900 focus:border-green-600 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={unavailable}
                    onClick={() => setQuantity(clamp(qty + batch.minOrderKg))}
                    className="h-10 w-10 shrink-0 rounded-md border border-zinc-300 text-lg leading-none text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    +
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-zinc-400">
                  Minimum order {batch.minOrderKg} kg
                </p>
              </div>

              <div className="mt-5 space-y-2 border-t border-zinc-100 pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Subtotal</span>
                  <span className="font-medium text-zinc-900">
                    ৳{subtotal.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Delivery Charge</span>
                  <span className="font-medium text-zinc-900">
                    ৳{delivery.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="flex justify-between border-t border-zinc-100 pt-3 text-base font-bold">
                  <span className="text-zinc-900">Total</span>
                  <span className="text-green-700">
                    ৳{total.toLocaleString("en-US")}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={unavailable}
                onClick={() => setPlaced(true)}
                className={`mt-6 w-full rounded-md px-5 py-3 text-sm font-semibold transition-colors ${
                  unavailable
                    ? "cursor-not-allowed bg-zinc-100 text-zinc-400"
                    : "bg-green-600 text-white hover:bg-green-700"
                }`}
              >
                {buttonLabel}
              </button>
              {placed && !unavailable && (
                <p className="mt-3 rounded-md bg-green-50 px-4 py-3 text-sm text-green-700">
                  Payment integration will be connected in the backend step.
                </p>
              )}
              {unavailable && (
                <p className="mt-3 text-center text-sm text-zinc-500">
                  This batch is currently unavailable for pre-order.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
          <h2 className="text-lg font-bold tracking-tight text-zinc-900">
            Share Feedback or Report a Complaint
          </h2>
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!message.trim()) return;
              setSubmitted(true);
              setMessage("");
            }}
          >
            <div className="flex gap-2">
              {(["Feedback", "Complaint"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={noticeType === type}
                  onClick={() => setNoticeType(type)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    noticeType === type
                      ? "bg-green-600 text-white"
                      : "border border-zinc-300 bg-white text-zinc-600 hover:border-green-600 hover:text-green-700"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            <textarea
              rows={4}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setSubmitted(false);
              }}
              placeholder="Write your honest experience with this harvest or farm operator..."
              className="mt-4 w-full rounded-md border border-zinc-300 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-green-600 focus:outline-none"
            />

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                className="rounded-md bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
              >
                Submit Notice
              </button>
              {submitted && (
                <p className="text-sm text-green-700">
                  Thanks! Your notice UI is ready for backend connection.
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
