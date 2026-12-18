"use client";

import Link from "next/link";
import { motion, type Transition, type Variants } from "framer-motion";
import { Calendar, MapPin } from "lucide-react";

export interface HarvestBatch {
  _id: string;
  title: string;
  cropName: string;
  image: string;
  district: string;
  harvestDate: string;
  pricePerKg: number;
  availableKg: number;
  farmName: string;
  status: "open" | "dispatched" | "delivered";
}

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const rise: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 },
};

const settle: Variants = {
  hidden: { opacity: 0, scale: 1.05 },
  show: { opacity: 1, scale: 1 },
};

const quick: Transition = { duration: 0.3, ease: "easeOut" };

const MotionLink = motion.create(Link);

export default function BatchCard({
  batch,
  index = 0,
}: {
  batch: HarvestBatch;
  index?: number;
}) {
  const statusBadge =
    batch.status !== "open"
      ? batch.status === "dispatched"
        ? "Dispatched"
        : "Delivered"
      : batch.availableKg === 0
        ? "Sold Out"
        : null;
  const statusStyles =
    batch.status === "dispatched"
      ? "bg-amber-100 text-amber-700"
      : batch.status === "delivered"
        ? "bg-green-100 text-green-700"
        : "bg-zinc-100 text-zinc-600";

  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      variants={{
        hidden: {},
        show: {
          transition: { staggerChildren: 0.08, delayChildren: index * 0.06 },
        },
      }}
      className="relative flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-shadow hover:shadow-md"
    >
      <motion.div
        variants={settle}
        transition={quick}
        className="relative h-40 overflow-hidden"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={batch.image}
          alt={batch.cropName}
          className="h-full w-full object-cover"
        />
      </motion.div>

      <motion.span
        variants={rise}
        transition={quick}
        className="absolute left-3 top-3 rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-green-700"
      >
        {batch.cropName}
      </motion.span>

      {statusBadge && (
        <motion.span
          variants={rise}
          transition={quick}
          className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${statusStyles}`}
        >
          {statusBadge}
        </motion.span>
      )}

      <div className="flex flex-1 flex-col space-y-1.5 p-3.5">
        <motion.h3
          variants={rise}
          transition={quick}
          className="line-clamp-1 text-base font-semibold text-zinc-900"
        >
          {batch.title}
        </motion.h3>

        <motion.div
          variants={rise}
          transition={quick}
          className="space-y-1 text-xs text-zinc-600"
        >
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-green-600" />
            {batch.district}
          </p>
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-green-600" />
            {formatDate(batch.harvestDate)}
          </p>
          <p className="truncate text-zinc-500">{batch.farmName}</p>
        </motion.div>

        <motion.div
          variants={rise}
          transition={quick}
          className="flex items-baseline justify-between border-t border-zinc-100 pt-1.5"
        >
          <span className="text-base font-bold text-green-700">
            ৳{batch.pricePerKg} / kg
          </span>
          <span className="text-xs font-medium text-zinc-600">
            {batch.availableKg} kg available
          </span>
        </motion.div>

        <MotionLink
          href={`/batches/${batch._id}`}
          variants={rise}
          transition={quick}
          className={`mt-auto inline-flex items-center justify-center rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
            statusBadge
              ? "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
              : "bg-green-600 text-white hover:bg-green-700"
          }`}
        >
          View Details
        </MotionLink>
      </div>
    </motion.div>
  );
}
