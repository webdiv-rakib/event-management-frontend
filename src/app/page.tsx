import { CategoriesSection } from "@/components/home/CategoriesSection";
import { FeaturedEventsSection } from "@/components/home/FeaturedEventsSection";
import { HeroSection } from "@/components/home/HeroSection";
import { OrganizerBanner } from "@/components/home/OrganizerBanner";
import { UpcomingEventsSection } from "@/components/home/UpcomingEventsSection";
import { DemoLabel } from "@/components/ui/DemoLabel";

export default function HomePage() {
  return (
    <>
      <DemoLabel areas={["events"]} />
      <HeroSection />
      <FeaturedEventsSection />
      <UpcomingEventsSection />
      <CategoriesSection />
      <OrganizerBanner />
    </>
  );
}
