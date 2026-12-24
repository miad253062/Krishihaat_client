import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "My Dashboard",
  description:
    "See your pre-order stats at a glance — total, active and delivered orders plus total spent — with your latest five orders and quick links.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
