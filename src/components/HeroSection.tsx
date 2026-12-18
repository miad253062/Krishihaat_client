"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, MotionConfig, type Variants } from "framer-motion";

import bangladeshMap from "@/assets/images/bangladesh.svg";
import heroMustard from "@/assets/images/hero2.jpg";
import heroPaddy from "@/assets/images/hero3.jpg";
import heroHarvest from "@/assets/images/hero4.jpg";

// CTA styles mirror the site's button look (Navbar's register/login classes).
const primaryCta =
  "inline-flex items-center justify-center rounded-md bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2";

const secondaryCta =
  "inline-flex items-center justify-center rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 transition-colors hover:border-green-600 hover:text-green-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/30 focus-visible:ring-offset-2";

// Staggered fade-up for the copy column.
const fadeUpContainer: Variants = {
  hidden: {},
  show: { transition: { delayChildren: 0.1, staggerChildren: 0.15 } },
};

const fadeUpItem: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

// Turbopack hands static imports over as a structured image object
// ({ src, height, width, ... }) rather than a bare URL string — read `.src`
// for the mask URL (a plain string still works if the bundler changes).
const mapUrl: string =
  typeof bangladeshMap === "string" ? bangladeshMap : bangladeshMap.src;

// bangladesh.svg (7 opaque paths on a transparent background) used as a CSS
// mask — only the map silhouette shows. The container's aspect ratio matches
// the SVG's intrinsic size (437.8 × 601.2) so `mask-size: contain` fills the
// box edge to edge with no letterboxing.
const mapMask: CSSProperties = {
  aspectRatio: "437.80637 / 601.16034",
  maskImage: `url(${mapUrl})`,
  WebkitMaskImage: `url(${mapUrl})`,
  maskSize: "contain",
  WebkitMaskSize: "contain",
  maskRepeat: "no-repeat",
  WebkitMaskRepeat: "no-repeat",
  maskPosition: "center",
  WebkitMaskPosition: "center",
};

// Shared `sizes` for the collage images: capped by max-w on each breakpoint.
const bandSizes = "(min-width: 1024px) 30rem, 24rem";

export default function HeroSection() {
  return (
    <MotionConfig reducedMotion="user">
      <section className="mx-auto flex w-full max-w-6xl flex-col items-center gap-12 px-4 py-12 sm:px-6 lg:min-h-[calc(100vh_-_4rem)] lg:grid lg:grid-cols-2 lg:items-center lg:gap-14 lg:py-16">
        {/* Left — heading, subheading, CTAs (staggered fade-up) */}
        <motion.div
          variants={fadeUpContainer}
          initial="hidden"
          animate="show"
          className="flex w-full flex-col items-start gap-5"
        >
          <motion.h1
            variants={fadeUpItem}
            className="text-4xl font-bold tracking-tight text-balance text-zinc-900 sm:text-5xl lg:text-6xl"
          >
            Fresh From the Soil.{" "}
            <span className="text-green-700">Fair for the Farmer.</span>
          </motion.h1>

          <motion.p
            variants={fadeUpItem}
            className="max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg"
          >
            Discover upcoming harvests from verified cooperatives, reserve your
            share before it’s picked, and enjoy guaranteed freshness with
            transparent farm-to-home delivery.
          </motion.p>

          <motion.div
            variants={fadeUpItem}
            className="flex flex-wrap gap-3 pt-1"
          >
            <Link href="/batches" className={primaryCta}>
              Browse Harvests
            </Link>
            <Link href="/register" className={secondaryCta}>
              Sell Your Harvest
            </Link>
          </motion.div>
        </motion.div>

        {/* Right — 3-band harvest collage clipped to the Bangladesh silhouette.
            Bands fly in from the left / top / right-bottom and settle inside
            the mask. bg-green-50 shows through during the fly-in. */}
        <div className="mx-auto w-full max-w-[min(24rem,60vh)] lg:max-w-[min(30rem,44vh)]">
          <div
            style={mapMask}
            className="flex w-full flex-col overflow-hidden bg-green-50"
          >
            <motion.div
              initial={{ x: -100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 120,
                damping: 18,
                delay: 0.15,
              }}
              className="relative min-h-0 flex-1 overflow-hidden"
            >
              <Image
                src={heroMustard}
                alt="Mustard fields in bloom across the Bangladesh countryside"
                fill
                sizes={bandSizes}
                priority
                className="object-cover"
              />
            </motion.div>

            <motion.div
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 120,
                damping: 18,
                delay: 0.3,
              }}
              className="relative min-h-0 flex-1 overflow-hidden"
            >
              <Image
                src={heroPaddy}
                alt="Farmers walking through flooded rice paddies"
                fill
                sizes={bandSizes}
                priority
                className="object-cover"
              />
            </motion.div>

            <motion.div
              initial={{ x: 100, y: 60, opacity: 0 }}
              animate={{ x: 0, y: 0, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 120,
                damping: 18,
                delay: 0.45,
              }}
              className="relative min-h-0 flex-1 overflow-hidden"
            >
              <Image
                src={heroHarvest}
                alt="Farmers winnowing the harvested grain"
                fill
                sizes={bandSizes}
                priority
                className="object-cover"
              />
            </motion.div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
