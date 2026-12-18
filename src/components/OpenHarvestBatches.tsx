import Link from "next/link";

import BatchCard, { type HarvestBatch } from "./BatchCard";

// Mock data — replace this array with an API fetch later.
const batches: HarvestBatch[] = [
  {
    _id: "69c0ffee000000000000000a",
    title: "Rajshahi Himsagar Mango, Early Harvest",
    cropName: "Himsagar Mango",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Mangos_-_single_and_halved.jpg/3840px-Mangos_-_single_and_halved.jpg",
    district: "Rajshahi",
    harvestDate: "2027-05-18",
    pricePerKg: 120,
    availableKg: 1250,
    farmName: "Barind Mango Growers",
    status: "open",
  },
  {
    _id: "69c0ffee0000000000000009",
    title: "Chapainawabganj Bombay Lychee, First Pick",
    cropName: "Bombay Lychee",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/4/46/Litchi_chinensis_fruits.JPG",
    district: "Chapainawabganj",
    harvestDate: "2027-05-24",
    pricePerKg: 180,
    availableKg: 640,
    farmName: "Mahananda Lychee Orchards",
    status: "open",
  },
  {
    _id: "69c0ffee0000000000000008",
    title: "Dinajpur Chinigura Aromatic Rice",
    cropName: "Chinigura Rice",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/0/0a/20201102.Hengnan.Hybrid_rice_Sanyou-1.6.jpg",
    district: "Dinajpur",
    harvestDate: "2027-07-30",
    pricePerKg: 95,
    availableKg: 3200,
    farmName: "Nagardanga Grain Collective",
    status: "open",
  },
  {
    _id: "69c0ffee0000000000000007",
    title: "Raw Sundarbans Sidr Honey, Spring Harvest",
    cropName: "Sundarbans Honey",
    image: "https://upload.wikimedia.org/wikipedia/commons/c/cc/Runny_hunny.jpg",
    district: "Khulna",
    harvestDate: "2027-04-10",
    pricePerKg: 650,
    availableKg: 180,
    farmName: "Sundarban Forest Beekeepers",
    status: "open",
  },
  {
    _id: "69c0ffee0000000000000006",
    title: "Munshiganj Winter Potato, Rabi Harvest",
    cropName: "Winter Potato",
    image: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Patates.jpg",
    district: "Munshiganj",
    harvestDate: "2027-02-20",
    pricePerKg: 42,
    availableKg: 5000,
    farmName: "Jamuna River Potato Farms",
    status: "open",
  },
  {
    _id: "69c0ffee0000000000000005",
    title: "Gomastapur Amrapali Mango, Mid Season",
    cropName: "Amrapali Mango",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Mangos_-_single_and_halved.jpg/3840px-Mangos_-_single_and_halved.jpg",
    district: "Chapainawabganj",
    harvestDate: "2027-06-05",
    pricePerKg: 140,
    availableKg: 980,
    farmName: "Gomastapur Amrapali Gardens",
    status: "open",
  },
];

export default function OpenHarvestBatches() {
  const openBatches = batches.filter(
    (batch) => batch.status === "open" && batch.availableKg > 0
  );

  return (
    <section className="bg-white px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-green-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-green-700">
            Fresh &amp; Upcoming
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Open Harvest Batches
          </h2>
          <p className="mt-3 text-base text-zinc-600 sm:text-lg">
            Reserve your share from the latest verified harvests available for
            pre-order.
          </p>
          <div className="mt-6">
            <Link
              href="/batches"
              className="inline-flex items-center justify-center rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700"
            >
              View All Harvests
            </Link>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {openBatches.map((batch, index) => (
            <BatchCard key={batch._id} batch={batch} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
