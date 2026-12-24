import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Batch Orders",
  description:
    "See total orders, kilograms sold, stock left and revenue for one of your batches, plus every buyer's delivery details and payment status.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
