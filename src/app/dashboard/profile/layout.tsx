import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "My Profile",
  description:
    "View your account card and update your name, phone, profile photo, district, upazila and delivery address used for your farm-fresh orders.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
