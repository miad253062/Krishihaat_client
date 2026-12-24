import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Payment History",
  description:
    "View all your pre-order payment transactions in one place — amount, transaction ID, payment method, status and date tied to your account.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
