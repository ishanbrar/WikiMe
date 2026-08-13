import { redirect } from "next/navigation";
import { getCachedArticleBySlugServer } from "@/lib/articleStore";
import { articlePath } from "@/lib/articlePaths";
import { sharedArticleMetadata, SharedArticlePageBody } from "@/lib/sharedArticlePage";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return sharedArticleMetadata(slug);
}

export default async function SharedArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const saved = await getCachedArticleBySlugServer(slug);

  if (saved?.shortLink) {
    redirect(articlePath(slug, true));
  }

  return <SharedArticlePageBody slug={slug} />;
}
