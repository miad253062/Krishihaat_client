import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Payment Cancelled",
  description:
    "Your payment was cancelled and no stock was deducted from the batch — see the transaction ID and return to harvest batches whenever you are ready.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
