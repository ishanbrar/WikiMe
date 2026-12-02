import type { User } from "@supabase/supabase-js";
import { isAdminUser } from "@/lib/admin";
import { normalizeStoredIntake } from "@/lib/mergeLegacyIntake";
import type { SavedArticle } from "@/types/article";

/** Owner or WikiMe admin may update a saved article. */
export function canEditArticle(
  user: User | null | undefined,
  article: Pick<SavedArticle, "userId" | "creatorEmail"> | null | undefined,
): boolean {
  if (!user) return false;
  if (isAdminUser(user)) return true;
  if (!article) return false;
  if (article.userId && user.id === article.userId) return true;
  return Boolean(
    user.email &&
      article.creatorEmail &&
      user.email.toLowerCase() === article.creatorEmail.toLowerCase(),
  );
}

export function articleForViewer(
  user: User | null,
  saved: SavedArticle | null,
): { article: SavedArticle; canEdit: boolean } | null {
  if (!saved) return null;
  if (canEditArticle(user, saved)) return { article: saved, canEdit: true };
  if (saved.isPublic === false) return null;

  // Reader responses include the published content, without the author's inputs.
  const { id, slug, articleJson, mode, headshotDataUrl, shortLink, alternateSlug,
    createdAt, updatedAt } = saved;
  return {
    canEdit: false,
    article: {
      id, slug, articleJson, mode, headshotDataUrl, shortLink, alternateSlug,
      createdAt, updatedAt,
      isPublic: true,
      intake: normalizeStoredIntake({
        mode,
        fullName: articleJson.infobox.name,
        articleTitle: articleJson.title,
      }),
    },
  };
}
