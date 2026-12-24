import type { Metadata } from "next";
import HeroSection from "@/components/HeroSection";
import OpenHarvestBatches from "@/components/OpenHarvestBatches";
import HowItWorks from "@/components/HowItWorks";
import FeedbackNoticeBoard from "@/components/FeedbackNoticeBoard";

export const metadata: Metadata = {
  title: "Farm-Fresh Harvests, Pre-Ordered",
  description:
    "Reserve seasonal crops by the kilogram before harvest, straight from verified farmer groups — transparent per-kg prices, secure payment, farm-fresh delivery.",
};

export default function Home() {
  return (
    <>
      <HeroSection />
      <OpenHarvestBatches />
      <HowItWorks />
      <FeedbackNoticeBoard />
    </>
  );
}
