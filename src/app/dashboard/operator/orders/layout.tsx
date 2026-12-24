import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Batch Orders",
  description:
    "View and track buyer pre-orders across all your harvest batches — buyer name and address, total kilograms ordered, transaction ID and payment status.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
