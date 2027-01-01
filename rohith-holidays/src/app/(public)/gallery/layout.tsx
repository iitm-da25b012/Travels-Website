import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "Travel Gallery",
  "Browse photos and videos from Rohith Holidays trips and explore memories from our travel adventures.",
  "/gallery"
);

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
