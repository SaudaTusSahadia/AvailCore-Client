import Hero from "@/components/layout/Hero";
import ProviderSection from "@/components/layout/ProviderSection";
import { FeaturedServices } from "@/components/shared/FeaturedServices";

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturedServices />
      <ProviderSection />
    </>
  );
}
