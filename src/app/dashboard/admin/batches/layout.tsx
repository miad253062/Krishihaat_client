import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "All Batches",
  description:
    "Monitor every harvest batch across verified operators — search by title, crop or farm and filter by open, dispatched, delivered or cancelled status.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
