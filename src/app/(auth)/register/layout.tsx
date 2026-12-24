import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Create an Account",
  description:
    "Register as a buyer or farm operator — add a profile photo and contact details, and for operators your district and farm group name to start listing harvests.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
