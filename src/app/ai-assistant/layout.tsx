import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "AI Harvest Assistant",
  description:
    "Chat with an AI harvest assistant for instant answers about fresh crops, prices, pre-orders and delivery — pick a quick prompt or type your own question.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
