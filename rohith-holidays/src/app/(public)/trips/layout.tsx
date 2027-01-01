import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "Trips and Adventures",
  "Explore upcoming trips and past adventures with Rohith Holidays. Find details and plan your next journey.",
  "/trips"
);

export default function TripsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
