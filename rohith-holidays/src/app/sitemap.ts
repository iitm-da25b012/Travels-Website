import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { SITE_URL } from "@/lib/seo";
import type { Database } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = ["/", "/about", "/contact", "/trips", "/gallery"]
    .map((path) => ({ url: `${SITE_URL}${path}` }));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return pages;

  const supabase = createClient<Database>(url, key);
  const tripPages: MetadataRoute.Sitemap = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.from("trips")
      .select("slug, updated_at")
      .in("status", ["upcoming", "completed"])
      .order("slug")
      .range(offset, offset + 999);
    if (error) {
      console.error("Could not generate trip sitemap:", error.message);
      break;
    }
    for (const trip of data || []) {
      tripPages.push({
        url: `${SITE_URL}/trips/${encodeURIComponent(trip.slug)}`,
        ...(trip.updated_at ? { lastModified: trip.updated_at } : {}),
      });
    }
    if (!data || data.length < 1000) break;
  }
  return [...pages, ...tripPages];
}
