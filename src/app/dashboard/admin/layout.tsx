import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description:
    "Live platform numbers from MongoDB — user, batch, order and revenue stats with charts breaking down orders, batches and crops by status.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
