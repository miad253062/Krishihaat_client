import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "All Orders",
  description:
    "Monitor all buyer pre-orders across the platform with payment status, search by transaction, buyer, crop or farm, and filter by order status.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
