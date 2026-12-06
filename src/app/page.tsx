import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import HeroSection from "@/components/home/HeroSection";
import TrustStrip from "@/components/home/TrustStrip";
import StatsSection from "@/components/home/StatsSection";
import FeaturesSection from "@/components/home/FeaturesSection";
import BenefitsSection from "@/components/home/BenefitsSection";
import HowItWorksSection from "@/components/home/HowItWorksSection";
import PreviewSection from "@/components/home/PreviewSection";
import TestsSection from "@/components/home/TestsSection";
import PricingSection from "@/components/home/PricingSection";
import TestimonialsSection from "@/components/home/TestimonialsSection";
import FaqSection from "@/components/home/FaqSection";
import BookingSection from "@/components/home/BookingSection";
import CtaSection from "@/components/home/CtaSection";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <TrustStrip />
        <StatsSection />
        <FeaturesSection />
        <BenefitsSection />
        <HowItWorksSection />
        <PreviewSection />
        <TestsSection />
        <PricingSection />
        <TestimonialsSection />
        <FaqSection />
        <BookingSection />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}
