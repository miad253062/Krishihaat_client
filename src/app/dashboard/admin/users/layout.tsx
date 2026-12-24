import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Manage Users",
  description:
    "View registered users, search by name, email or phone, change account roles and block or unblock access to keep the marketplace secure.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
