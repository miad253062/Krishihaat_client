import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Payment Successful",
  description:
    "Confirms your pre-order payment with transaction ID, batch, quantity and total paid, plus refund-pending and verification-failure states when applicable.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
