import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Log In",
  description:
    "Sign in with your email and password or continue with Google to reach your orders, batches and profile on the farm-to-home marketplace.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
