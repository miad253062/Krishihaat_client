"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  Check,
  Megaphone,
  ShieldCheck,
  Tag,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";

function Reveal({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

type TrustFeature = {
  icon: LucideIcon;
  title: string;
  text: string;
};

const trustFeatures: TrustFeature[] = [
  {
    icon: BadgeCheck,
    title: "Verified Farmer Groups",
    text: "Every operator is reviewed and verified by admins before posting harvest batches.",
  },
  {
    icon: Tag,
    title: "Transparent Pricing",
    text: "Clear per-kg pricing and delivery charges with zero hidden fees or middleman markups.",
  },
  {
    icon: ShieldCheck,
    title: "Secure Pre-Orders",
    text: "Protected online payments via SSLCommerz to lock in your harvest share safely.",
  },
  {
    icon: Megaphone,
    title: "Public Transparency",
    text: "Open buyer feedback and complaint notice board for honest accountability.",
  },
];

const audiences = [
  {
    title: "For Buyers",
    text: "Pre-order fresh seasonal crops in kg, track harvest & dispatch updates, and pay securely online.",
  },
  {
    title: "For Farmers & Operators",
    text: "List upcoming harvest batches, receive upfront pre-orders, manage stock cleanly, and grow direct customer trust.",
  },
];

const primaryCta =
  "inline-flex items-center justify-center rounded-md bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2";

const secondaryCta =
  "inline-flex items-center justify-center rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-300";

const eyebrowClass =
  "inline-block rounded-full bg-green-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-green-700";

const sectionTitleClass =
  "text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl";

export default function AboutPage() {
  return (
    <main>
      <section className="bg-zinc-50 px-4 py-16 sm:px-6 md:py-24">
        <Reveal className="mx-auto max-w-3xl text-center">
          <span className={eyebrowClass}>About KrishiHaat</span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
            Connecting City Kitchens Directly With Rural Farmers.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-zinc-600 sm:text-lg">
            KrishiHaat eliminates middlemen from the harvest supply chain with
            transparent pre-orders: city buyers reserve seasonal crops in kg at
            clear per-kg prices before harvest, verified farmer groups receive
            fair, upfront prices for exactly what they have sold, and every
            order arrives as fresh, traceable produce straight from the farm.
          </p>
        </Reveal>
      </section>

      <section className="bg-white px-4 py-16 sm:px-6 md:py-24">
        <div className="mx-auto max-w-7xl">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className={sectionTitleClass}>Our Mission &amp; Vision</h2>
          </Reveal>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <Reveal className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
              <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
                Mission
              </span>
              <p className="mt-3 text-base leading-relaxed text-zinc-600">
                Empower small and cooperative farmers in Bangladesh with
                predictable demand and fair pricing while delivering
                peak-season, chemical-free harvests directly to homes.
              </p>
            </Reveal>
            <Reveal className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
              <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
                Vision
              </span>
              <p className="mt-3 text-base leading-relaxed text-zinc-600">
                Build Bangladesh&apos;s most trusted, transparent, and waste-free
                digital farm-to-home supply chain.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="bg-zinc-50 px-4 py-16 sm:px-6 md:py-24">
        <div className="mx-auto max-w-7xl">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className={sectionTitleClass}>
              How KrishiHaat Ensures Trust
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {trustFeatures.map((feature) => (
              <Reveal
                key={feature.title}
                className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-700">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-zinc-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  {feature.text}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-16 sm:px-6 md:py-24">
        <div className="mx-auto max-w-7xl">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className={sectionTitleClass}>Who It&apos;s For</h2>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {audiences.map((audience) => (
              <Reveal
                key={audience.title}
                className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8"
              >
                <h3 className="text-base font-semibold text-zinc-900">
                  {audience.title}
                </h3>
                <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-zinc-600">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-green-600"
                    aria-hidden="true"
                  />
                  {audience.text}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-zinc-50 px-4 py-16 sm:px-6 md:py-20">
        <Reveal className="mx-auto max-w-4xl rounded-3xl border border-green-100 bg-green-50 px-6 py-12 text-center sm:px-12">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
            Ready to Taste Freshness Straight From the Farm?
          </h2>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/batches" className={primaryCta}>
              Browse Harvests
            </Link>
            <Link href="/register" className={secondaryCta}>
              Become a Seller
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
