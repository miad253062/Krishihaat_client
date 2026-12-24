import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Manage Crops",
  description:
    "Add and manage the master crop catalog — name, category and default image — that operators pick from when creating new harvest batches.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
