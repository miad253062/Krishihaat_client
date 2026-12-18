import HeroSection from "@/components/HeroSection";
import OpenHarvestBatches from "@/components/OpenHarvestBatches";
import HowItWorks from "@/components/HowItWorks";
import FeedbackNoticeBoard from "@/components/FeedbackNoticeBoard";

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
