import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Payment Failed",
  description:
    "Your payment could not be completed and no stock was deducted from the batch — review the transaction ID and retry or pick another harvest batch.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
