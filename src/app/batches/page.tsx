"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import BatchCard, { type HarvestBatch } from "@/components/BatchCard";

type Category =
  | "Fruit"
  | "Vegetable"
  | "Rice & Grain"
  | "Fish"
  | "Honey & Dairy"
  | "Spice";

type ListedBatch = HarvestBatch & { category: Category };

const CATEGORIES = [
  "All",
  "Fruit",
  "Vegetable",
  "Rice & Grain",
  "Fish",
  "Honey & Dairy",
  "Spice",
];

const SORTS = [
  "Newest First",
  "Price: Low to High",
  "Price: High to Low",
  "Harvest Date: Soonest",
];

const categoryFrom = (param: string | null) =>
  param && CATEGORIES.includes(param) ? param : "All";

// Mock data — replace this array with an API fetch later.
const batches: ListedBatch[] = [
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
  },
];

function BatchExplorer() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(() =>
    categoryFrom(searchParams.get("category"))
  );
  const [district, setDistrict] = useState("All Districts");
  const [sort, setSort] = useState(SORTS[0]);

  useEffect(() => {
    const next = categoryFrom(searchParams.get("category"));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCategory((prev) => (prev === next ? prev : next));
  }, [searchParams]);

  const districts = useMemo(
    () => ["All Districts", ...Array.from(new Set(batches.map((b) => b.district)))],
    []
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = batches.filter((b) => {
      const matchesQuery =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.cropName.toLowerCase().includes(q) ||
        b.farmName.toLowerCase().includes(q);
      return (
        matchesQuery &&
        (category === "All" || b.category === category) &&
        (district === "All Districts" || b.district === district)
      );
    });

    if (sort === "Price: Low to High") {
      list.sort((a, b) => a.pricePerKg - b.pricePerKg);
    } else if (sort === "Price: High to Low") {
      list.sort((a, b) => b.pricePerKg - a.pricePerKg);
    } else if (sort === "Harvest Date: Soonest") {
      list.sort((a, b) => Date.parse(a.harvestDate) - Date.parse(b.harvestDate));
    } else {
      list.sort((a, b) => b._id.localeCompare(a._id));
    }
    return list;
  }, [query, category, district, sort]);

  const clearFilters = () => {
    setQuery("");
    setCategory("All");
    setDistrict("All Districts");
    setSort(SORTS[0]);
  };

  const selectClasses =
    "rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-700 focus:border-green-600 focus:outline-none";

  return (
    <>
      <div className="mt-8 flex flex-col gap-3 md:flex-row">
        <div className="relative md:flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, crop, or farm…"
            aria-label="Search harvest batches"
            className="w-full rounded-md border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-700 placeholder:text-zinc-400 focus:border-green-600 focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className={selectClasses}
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          aria-label="Filter by district"
          className={selectClasses}
        >
          {districts.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort batches"
          className={selectClasses}
        >
          {SORTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <p className="mt-6 text-sm text-zinc-500">
        Showing {results.length} {results.length === 1 ? "batch" : "batches"}
      </p>

      {results.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-4 rounded-xl border border-dashed border-zinc-300 bg-white py-16 text-center">
          <p className="text-zinc-600">No harvest batches match your filters.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-md bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {results.map((batch, index) => (
            <BatchCard key={batch._id} batch={batch} index={index} />
          ))}
        </div>
      )}
    </>
  );
}

export default function BatchesPage() {
  return (
    <section className="bg-zinc-50 px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            All Harvest Batches
          </h1>
          <p className="mt-3 text-base text-zinc-600 sm:text-lg">
            Browse upcoming and seasonal harvests directly from verified farmer
            groups across Bangladesh.
          </p>
        </div>

        <Suspense fallback={null}>
          <BatchExplorer />
        </Suspense>
      </div>
    </section>
  );
}
