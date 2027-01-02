import { fetchPublicCmsSnapshot } from "@/lib/cms-store";
import { HomeClient } from "@/components/HomeClient";

export const revalidate = 30;

export default async function HomePage() {
  const { articles, faqs } = await fetchPublicCmsSnapshot("en");
  return <HomeClient initialArticles={articles} initialFaqs={faqs} />;
}
