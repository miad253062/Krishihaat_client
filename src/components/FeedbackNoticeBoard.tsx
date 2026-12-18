"use client";

import { motion } from "framer-motion";

export interface FeedbackNoticeItem {
  id: number;
  type: "complaint" | "feedback";
  cropName: string;
  farmName: string;
  buyerName: string;
  message: string;
  date: string;
}

const notices: FeedbackNoticeItem[] = [
  {
    id: 1,
    type: "complaint",
    cropName: "Potato",
    farmName: "Green Valley Farms",
    buyerName: "Nusrat Jahan",
    message:
      "Potatoes arrived sprouted and smaller than promised. Requesting a partial refund.",
    date: "16 Dec 2026",
  },
  {
    id: 2,
    type: "feedback",
    cropName: "Honey",
    farmName: "Sundarban Beekeepers",
    buyerName: "Tanvir Hasan",
    message:
      "Pure taste, sealed jars, and delivery two days early. Will order again.",
    date: "15 Dec 2026",
  },
  {
    id: 3,
    type: "complaint",
    cropName: "Rice",
    farmName: "Bengal Grain Collective",
    buyerName: "Mahbub Alam",
    message:
      "Price was higher than other batches this season for the same grade.",
    date: "15 Dec 2026",
  },
  {
    id: 4,
    type: "feedback",
    cropName: "Mango",
    farmName: "Rajshahi Mango Growers",
    buyerName: "Sabina Yasmin",
    message:
      "Ripe perfectly on arrival, no bruising. Exactly as shown in the photos.",
    date: "14 Dec 2026",
  },
  {
    id: 5,
    type: "complaint",
    cropName: "Fish",
    farmName: "Padma Fish Farms",
    buyerName: "Kamrul Islam",
    message:
      "Two of five kg packs leaked during transport and smelled off.",
    date: "14 Dec 2026",
  },
  {
    id: 6,
    type: "feedback",
    cropName: "Vegetable",
    farmName: "Bogura Veggie Co-op",
    buyerName: "Rina Begum",
    message:
      "Fresh and crisp, and the farmer's notes on storage were helpful.",
    date: "13 Dec 2026",
  },
  {
    id: 7,
    type: "complaint",
    cropName: "Lychee",
    farmName: "Chapainawabganj Lychee Group",
    buyerName: "Jahangir Alam",
    message:
      "Delivery was delayed three days with no update from the operator.",
    date: "12 Dec 2026",
  },
  {
    id: 8,
    type: "feedback",
    cropName: "Mustard",
    farmName: "Dinajpur Mustard Farmers",
    buyerName: "Ayesha Rahman",
    message:
      "Clear price breakdown and the oil yield matched what was advertised.",
    date: "12 Dec 2026",
  },
  {
    id: 9,
    type: "complaint",
    cropName: "Chili",
    farmName: "Cumilla Spice Garden",
    buyerName: "Shafiqul Haque",
    message:
      "Chili powder weighed 400g short of the ordered kilogram.",
    date: "11 Dec 2026",
  },
  {
    id: 10,
    type: "feedback",
    cropName: "Rice",
    farmName: "Jamalpur Paddy Group",
    buyerName: "Mizanur Rahman",
    message:
      "Grain was clean and dry; the pre-order price beat the local market.",
    date: "10 Dec 2026",
  },
];

const enterFrom = [
  { x: -40, y: 28 },
  { x: 40, y: 28 },
  { x: 0, y: 44 },
  { x: -28, y: -32 },
  { x: 28, y: -32 },
];

const badgeClass = "rounded-full px-2.5 py-0.5 text-xs font-medium capitalize";

export default function FeedbackNoticeBoard() {
  return (
    <section className="bg-white px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-green-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-green-700">
            Transparency Board
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Buyer Feedback &amp; Complaint Notices
          </h2>
          <p className="mt-3 text-base text-zinc-600 sm:text-lg">
            Latest 10 buyer reports on harvest batches and farm operators.
          </p>
        </div>

        <div className="mt-12 rounded-3xl border border-zinc-200 bg-zinc-50 p-5 sm:p-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            {notices.map((notice, index) => {
              const isComplaint = notice.type === "complaint";
              const offset = enterFrom[index % enterFrom.length];
              const tilt = index % 2 === 0 ? -1 : 1;

              return (
                <motion.article
                  key={notice.id}
                  initial={{ opacity: 0, ...offset, rotate: tilt }}
                  whileInView={{ opacity: 1, x: 0, y: 0, rotate: tilt }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ type: "spring", stiffness: 120, damping: 16 }}
                  whileHover={{ rotate: 0, y: -4 }}
                  className={`relative rounded-xl border p-4 pt-6 shadow-sm ${
                    isComplaint
                      ? "border-amber-200 bg-amber-50"
                      : "border-green-200 bg-green-50"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute left-1/2 top-2.5 h-2 w-2 -translate-x-1/2 rounded-full ${
                      isComplaint ? "bg-amber-500" : "bg-green-500"
                    }`}
                  />

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-900">
                        {notice.cropName}
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {notice.farmName}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 ${badgeClass} ${
                        isComplaint
                          ? "bg-amber-100 text-amber-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {notice.type}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-zinc-700">
                    {notice.message}
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-2 text-xs">
                    <span className="font-medium text-zinc-600">
                      {notice.buyerName}
                    </span>
                    <span className="text-zinc-400">{notice.date}</span>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
