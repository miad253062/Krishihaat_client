import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Transactions",
  description:
    "Every payment recorded on the platform with total verified revenue — search by transaction ID, crop or email and filter by payment status.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
