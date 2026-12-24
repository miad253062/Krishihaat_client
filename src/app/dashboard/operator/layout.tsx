import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Operator Dashboard",
  description:
    "Track your farm group's total and open batches, kilograms sold and revenue, with a sold-versus-available chart for each harvest batch you run.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
