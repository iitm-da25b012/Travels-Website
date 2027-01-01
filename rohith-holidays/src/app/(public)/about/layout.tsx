import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "About Us",
  "Learn about Rohith Holidays, our trip organisers and our approach to creating memorable travel experiences.",
  "/about"
);

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
