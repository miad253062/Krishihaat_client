import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "My Batches",
  description:
    "Manage your harvest batches in one place — track sold versus total kilograms, price and status, then edit, update fulfilment or remove a batch.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
