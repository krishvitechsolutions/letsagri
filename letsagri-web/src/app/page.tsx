import { fetchPublicCmsSnapshot } from "@/lib/cms-store";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { articles, faqs } = await fetchPublicCmsSnapshot("en");
  return <HomeClient initialArticles={articles} initialFaqs={faqs} />;
}
