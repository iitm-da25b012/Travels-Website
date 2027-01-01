import { Hero } from "@/components/home/Hero";
import { FeaturedTrips } from "@/components/home/FeaturedTrips";
import { Highlights } from "@/components/home/Highlights";
import { WhyChooseUs } from "@/components/home/WhyChooseUs";
import { Testimonials } from "@/components/home/Testimonials";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SETTINGS, getSettingsObject, type Settings } from "@/types/settings";
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: SITE_URL },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      publisher: { "@id": `${SITE_URL}/#travelagency` },
    },
    {
      "@type": "TravelAgency",
      "@id": `${SITE_URL}/#travelagency`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/logo.webp`,
    },
  ],
};

export default async function HomePage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("settings")
    .select("*")
    .in("key", ["agency_name", "tagline", "hero_video_url", "hero_video_file_url", "hero_video_start_time", "hero_video_end_time"])
    .returns<Settings[]>();
  const settings = error ? DEFAULT_SETTINGS : getSettingsObject(data || []);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
      }} />
      <Hero settings={settings} />
      <FeaturedTrips />
      <Highlights />
      <WhyChooseUs />
      <Testimonials />
    </>
  );
}
