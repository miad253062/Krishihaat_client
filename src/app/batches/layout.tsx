import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Harvest Batches",
  description:
    "Browse upcoming seasonal harvest batches from verified farmer groups across Bangladesh — filter by crop category and district, sort by price or harvest date.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
