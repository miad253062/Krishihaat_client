import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Pre-Order a Harvest Batch",
  description:
    "See price per kilogram, harvest date, farm and operator details and live stock, choose your quantity and pre-order securely with online payment.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
