import Hero from "@/components/layout/Hero";
import ProviderSection from "@/components/layout/ProviderSection";
import {
  FinalCta,
  HowItWorksTeaser,
  Testimonials,
  TrustStats,
  WhyAvailCore,
} from "@/components/layout/LandingSections";
import { FeaturedServices } from "@/components/shared/FeaturedServices";

export default function HomePage() {
  return (
    <>
      <Hero />
      <TrustStats />
      <FeaturedServices />
      <HowItWorksTeaser />
      <WhyAvailCore />
      <ProviderSection />
      <Testimonials />
      <FinalCta />
    </>
  );
}
