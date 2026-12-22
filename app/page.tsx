import Footer from "@/components/layout/Footer";
import Hero from "@/components/layout/Hero"
import Navbar from "@/components/layout/Navbar"
import ProviderSection from "@/components/layout/ProviderSection";
import FeaturedServices from "@/components/shared/FeaturedServices";

export default function Home() {
  return (
    <>
    <Navbar/>
    <main>
    <Hero/>
    <FeaturedServices/>
    <ProviderSection/>
    </main>
    <Footer/>
    </>
  );
}