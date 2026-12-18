"use client";

import { motion } from "framer-motion";
import { Scale, ShieldCheck, Sprout, Truck, type LucideIcon } from "lucide-react";

type Step = {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

const steps: Step[] = [
  {
    number: "01",
    title: "Choose a Harvest",
    description:
      "Browse upcoming seasonal batches posted directly by verified farmer groups across Bangladesh.",
    icon: Sprout,
  },
  {
    number: "02",
    title: "Pre-order in kg",
    description:
      "Select the exact quantity you need before the harvest date and see the transparent price breakdown.",
    icon: Scale,
  },
  {
    number: "03",
    title: "Pay Securely",
    description:
      "Complete your pre-order online through SSLCommerz to lock in your share directly with the farmer.",
    icon: ShieldCheck,
  },
  {
    number: "04",
    title: "Get It Delivered After Harvest",
    description:
      "Once the crop is freshly picked and dispatched, receive traceable farm-to-home delivery.",
    icon: Truck,
  },
];

export default function HowItWorks() {
  return (
    <section className="bg-zinc-50 px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-green-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-green-700">
            Simple Process
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            How KrishiHaat Works
          </h2>
          <p className="mt-3 text-base text-zinc-600 sm:text-lg">
            From the farmer&apos;s field to your doorstep in four transparent
            steps.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
          {steps.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: index * 0.1, ease: "easeOut" }}
              whileHover={{ y: -6 }}
              className="relative flex h-full flex-col rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm transition-colors hover:border-green-600"
            >
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-5 top-1/2 hidden -translate-y-1/2 text-green-600/50 lg:block"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 10h12M12 6l4 4-4 4" />
                  </svg>
                </span>
              )}

              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-700">
                  <step.icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold text-green-600">
                  {step.number}
                </span>
              </div>

              <h3 className="mt-5 text-base font-semibold text-zinc-900">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
