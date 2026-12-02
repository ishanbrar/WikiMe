import { notFound } from "next/navigation";
import { cache } from "react";
import { getCachedArticleBySlugServer } from "@/lib/articleStore";
import { getAppBaseUrl } from "@/lib/appUrl";
import {
  savedArticleJsonLd,
  savedArticleMetadata,
  serializeJsonLd,
} from "@/lib/articleSeo";
import { ArticleEditor } from "@/components/ArticleEditor";
import { articleForViewer } from "@/lib/articleAccess";
import { getAuthUser } from "@/lib/supabase/server";
import type { Metadata } from "next";

export const getSharedArticleForViewer = cache(async (slug: string) => {
  const [saved, user] = await Promise.all([
    getCachedArticleBySlugServer(slug),
    getAuthUser(),
  ]);
  return articleForViewer(user, saved);
});

export async function sharedArticleMetadata(
  slug: string,
  requireShortLink = false,
): Promise<Metadata> {
  const saved = (await getSharedArticleForViewer(slug))?.article;
  if (!saved || (requireShortLink && !saved.shortLink)) {
    return {
      title: "Article not found",
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = getAppBaseUrl();
  return savedArticleMetadata(saved, slug, baseUrl);
}

export async function SharedArticlePageBody({
  slug,
  requireShortLink = false,
}: {
  slug: string;
  requireShortLink?: boolean;
}) {
  const access = await getSharedArticleForViewer(slug);
  if (!access || (requireShortLink && !access.article.shortLink)) {
    notFound();
  }
  const { article: saved, canEdit } = access;

  const baseUrl = getAppBaseUrl();
  const jsonLd = savedArticleJsonLd(saved, slug, baseUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ArticleEditor
        initialArticle={saved.articleJson}
        intake={saved.intake}
        headshotDataUrl={saved.headshotDataUrl}
        extractedFacts={saved.extractedFacts}
        savedId={saved.id}
        createdAt={saved.createdAt}
        slug={saved.slug}
        shortLink={saved.shortLink ?? false}
        alternateSlug={saved.alternateSlug}
        articleMode={saved.mode}
        canEdit={canEdit}
      />
    </>
  );
}
