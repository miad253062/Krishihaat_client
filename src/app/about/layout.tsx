import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn how city kitchens connect directly with rural farmers through verified groups, transparent per-kg pricing, secure pre-orders and an open feedback board.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
