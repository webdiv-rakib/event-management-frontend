import { CategoriesSection } from "@/components/home/CategoriesSection";
import { FeaturedEventsSection } from "@/components/home/FeaturedEventsSection";
import { HeroSection } from "@/components/home/HeroSection";
import { OrganizerBanner } from "@/components/home/OrganizerBanner";
import { UpcomingEventsSection } from "@/components/home/UpcomingEventsSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <FeaturedEventsSection />
      <UpcomingEventsSection />
      <CategoriesSection />
      <OrganizerBanner />
    </>
  );
}
