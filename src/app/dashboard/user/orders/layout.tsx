import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "My Orders",
  description:
    "Track all your harvest batch pre-orders — search by transaction, batch, crop or district and filter by pending, confirmed, dispatched or delivered status.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
