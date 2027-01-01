import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "Contact Us",
  "Contact Rohith Holidays for trip enquiries, travel planning and help organising your next holiday.",
  "/contact"
);

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
