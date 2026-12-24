import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Add Harvest Batch",
  description:
    "Publish a new harvest batch so buyers can pre-order — pick an active crop, set price per kilogram, minimum order, delivery charge and total stock.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
