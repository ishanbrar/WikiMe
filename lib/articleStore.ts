import { promises as fs } from "fs";
import path from "path";
import { revalidateTag, unstable_cache } from "next/cache";
import type { ArticleListItem, SavedArticle } from "@/types/article";
import { isVercelDeployment } from "@/lib/appUrl";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/admin";
import { getExampleArticleBySlug } from "@/lib/exampleArticle";
import { validateArticleSlug } from "@/lib/articleSlug";
import { normalizeStoredIntake } from "@/lib/mergeLegacyIntake";
import { withHeadshotOnSaved } from "@/lib/headshotForArticle";
import { buildArticlePageUrl } from "@/lib/headshotOgImage";

function requirePersistentStorage(): void {
  if (isSupabaseConfigured()) return;
  if (isVercelDeployment()) {
    throw new Error(
      "Server storage is not configured. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to your Vercel project environment variables.",
    );
  }
}

const DATA_DIR = path.join(process.cwd(), "data", "articles");
const ARTICLES_CACHE_TAG = "articles";

type ArticleRow = {
  id: string;
  slug: string;
  article_json: SavedArticle["articleJson"];
  mode: SavedArticle["mode"];
  intake: SavedArticle["intake"];
  headshot_data_url: string | null;
  extracted_facts: SavedArticle["extractedFacts"] | null;
  user_id: string | null;
  creator_email: string | null;
  is_public: boolean;
  short_link: boolean;
  alternate_slug: string | null;
  created_at: string;
  updated_at: string;
};

function rowToSaved(row: ArticleRow): SavedArticle {
  return {
    id: row.id,
    slug: row.slug,
    articleJson: row.article_json,
    mode: row.mode,
    intake: normalizeStoredIntake(row.intake),
    headshotDataUrl: row.headshot_data_url ?? undefined,
    extractedFacts: row.extracted_facts ?? undefined,
    userId: row.user_id ?? undefined,
    creatorEmail: row.creator_email ?? undefined,
    isPublic: row.is_public,
    shortLink: row.short_link ?? false,
    alternateSlug: row.alternate_slug ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function savedToRow(article: SavedArticle): ArticleRow {
  return {
    id: article.id,
    slug: article.slug,
    article_json: article.articleJson,
    mode: article.mode,
    intake: article.intake,
    headshot_data_url: article.headshotDataUrl ?? null,
    extracted_facts: article.extractedFacts ?? null,
    user_id: article.userId ?? null,
    creator_email: article.creatorEmail ?? null,
    is_public: article.isPublic ?? true,
    short_link: article.shortLink ?? false,
    alternate_slug: article.alternateSlug ?? null,
    created_at: article.createdAt,
    updated_at: article.updatedAt,
  };
}

async function ensureDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function saveArticleFile(article: SavedArticle, createOnly: boolean): Promise<void> {
  await ensureDir();
  const file = path.join(DATA_DIR, `${article.slug}.json`);
  await fs.writeFile(file, JSON.stringify(article, null, 2), {
    encoding: "utf-8",
    flag: createOnly ? "wx" : "w",
  });
}

async function getArticleBySlugFile(slug: string): Promise<SavedArticle | null> {
  try {
    const file = path.join(DATA_DIR, `${slug}.json`);
    const raw = await fs.readFile(file, "utf-8");
    const saved = JSON.parse(raw) as SavedArticle;
    return withHeadshotOnSaved({
      ...saved,
      intake: normalizeStoredIntake(saved.intake),
    });
  } catch {
    return null;
  }
}

async function saveArticleSupabase(article: SavedArticle, createOnly: boolean): Promise<void> {
  const supabase = getSupabaseAdmin();
  const row = savedToRow(article);
  const table = supabase.from("articles");
  const { error } = await (createOnly
    ? table.insert(row)
    : table.upsert(row, { onConflict: "slug" }));
  if (error) throw new Error(error.message);
}

async function getArticleBySlugSupabase(
  slug: string,
): Promise<SavedArticle | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return withHeadshotOnSaved(rowToSaved(data as ArticleRow));
}

const getCachedArticleBySlugSupabase = unstable_cache(
  async (slug: string): Promise<SavedArticle | null> => {
    return getArticleBySlugSupabase(slug);
  },
  ["article-by-slug-v2"],
  {
    tags: [ARTICLES_CACHE_TAG],
    revalidate: false,
  },
);

function revalidateArticleCache(): void {
  revalidateTag(ARTICLES_CACHE_TAG, { expire: 0 });
}

export async function saveArticleServer(article: SavedArticle, createOnly = false): Promise<void> {
  requirePersistentStorage();
  if (isSupabaseConfigured()) {
    await saveArticleSupabase(article, createOnly);
    revalidateArticleCache();
    return;
  }
  await saveArticleFile(article, createOnly);
}

export async function claimGuestArticleServer(
  article: Pick<SavedArticle, "id" | "slug">,
  user: { id: string; email?: string },
): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin().from("articles")
    .update({ user_id: user.id, creator_email: user.email ?? null })
    .eq("id", article.id)
    .eq("slug", article.slug)
    .is("user_id", null)
    .is("creator_email", null)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) revalidateArticleCache();
  return Boolean(data);
}

export async function listArticlesByUserServer(
  userId: string,
): Promise<ArticleListItem[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("articles")
    .select("id, slug, article_json, mode, headshot_data_url, short_link, created_at, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const json = row.article_json as SavedArticle["articleJson"];
    const headshot = row.headshot_data_url as string | null;
    const fromInfobox = json.infobox?.imageUrl?.trim();
    const imageUrl =
      headshot && headshot.startsWith("data:image/")
        ? headshot
        : fromInfobox && fromInfobox.startsWith("data:image/")
          ? fromInfobox
          : fromInfobox && fromInfobox.startsWith("/")
            ? fromInfobox
            : undefined;
    return {
      id: row.id as string,
      slug: row.slug as string,
      title: json.title,
      mode: row.mode as SavedArticle["mode"],
      imageUrl,
      shortLink: Boolean(row.short_link),
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
    };
  });
}

export type PublicArticleSitemapEntry = {
  slug: string;
  title: string;
  shortLink: boolean;
  updatedAt: string;
  url: string;
  hasImage: boolean;
};

function publicSitemapEntryFromSaved(article: SavedArticle): PublicArticleSitemapEntry {
  const image =
    article.headshotDataUrl?.trim() || article.articleJson.infobox?.imageUrl?.trim() || "";
  return {
    slug: article.slug,
    title: article.articleJson.title || article.intake.articleTitle || article.slug,
    shortLink: article.shortLink ?? false,
    updatedAt: article.updatedAt,
    url: buildArticlePageUrl(article.slug, article.shortLink ?? false),
    hasImage: Boolean(image),
  };
}

export async function listPublicArticleSitemapEntriesServer(): Promise<
  PublicArticleSitemapEntry[]
> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("articles")
      .select("slug, short_link, updated_at")
      .eq("is_public", true)
      .order("updated_at", { ascending: false })
      .range(0, 49999);
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => ({
      slug: row.slug as string,
      title: row.slug as string,
      shortLink: Boolean(row.short_link),
      updatedAt: row.updated_at as string,
      url: buildArticlePageUrl(row.slug as string, Boolean(row.short_link)),
      hasImage: false,
    }));
  }

  if (isVercelDeployment()) return [];

  try {
    const files = await fs.readdir(DATA_DIR);
    const entries: PublicArticleSitemapEntry[] = [];
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      const raw = await fs.readFile(path.join(DATA_DIR, file), "utf-8");
      const saved = JSON.parse(raw) as SavedArticle;
      if (saved.isPublic === false) continue;
      entries.push(
        publicSitemapEntryFromSaved({
          ...saved,
          intake: normalizeStoredIntake(saved.intake),
        }),
      );
    }
    return entries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export async function deleteArticleByIdServer(id: string): Promise<void> {
  requirePersistentStorage();

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("articles")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error("Article not found");
    revalidateArticleCache();
    return;
  }

  if (isVercelDeployment()) {
    throw new Error("Article not found");
  }

  try {
    const files = await fs.readdir(DATA_DIR);
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      const filePath = path.join(DATA_DIR, file);
      const raw = await fs.readFile(filePath, "utf-8");
      const saved = JSON.parse(raw) as SavedArticle;
      if (saved.id === id) {
        await fs.unlink(filePath);
        return;
      }
    }
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "ENOENT") {
      throw new Error("Article not found");
    }
    throw e;
  }

  throw new Error("Article not found");
}

export async function getArticleByIdServer(
  id: string,
): Promise<SavedArticle | null> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("articles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return withHeadshotOnSaved(rowToSaved(data as ArticleRow));
  }
  if (isVercelDeployment()) return null;
  try {
    const files = await fs.readdir(DATA_DIR);
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      const raw = await fs.readFile(path.join(DATA_DIR, file), "utf-8");
      const saved = JSON.parse(raw) as SavedArticle;
      if (saved.id === id) {
        return withHeadshotOnSaved({
          ...saved,
          intake: normalizeStoredIntake(saved.intake),
        });
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function renameArticleSlugByIdServer(
  id: string,
  nextSlugRaw: string,
): Promise<SavedArticle> {
  requirePersistentStorage();
  const validated = validateArticleSlug(nextSlugRaw);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  const nextSlug = validated.slug;

  const article = await getArticleByIdServer(id);
  if (!article) {
    throw new Error("Article not found");
  }
  const taken = await getArticleBySlugServer(nextSlug);
  if (taken && taken.id !== id) {
    throw new Error("That link is already in use");
  }

  const updated: SavedArticle = {
    ...article,
    slug: nextSlug,
    shortLink: true,
    updatedAt: new Date().toISOString(),
  };

  if (
    article.slug === nextSlug &&
    article.shortLink === true
  ) {
    return updated;
  }

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("articles")
      .update({
        slug: nextSlug,
        short_link: true,
        updated_at: updated.updatedAt,
      })
      .eq("id", id);
    if (error) throw new Error(error.message);
    revalidateArticleCache();
    return updated;
  }

  const oldFile = path.join(DATA_DIR, `${article.slug}.json`);
  await saveArticleFile(updated, false);
  if (article.slug !== nextSlug) {
    try {
      await fs.unlink(oldFile);
    } catch {
      /* old file may not exist */
    }
  }
  return updated;
}

export async function getArticleBySlugServer(
  slug: string,
): Promise<SavedArticle | null> {
  if (isSupabaseConfigured()) {
    const saved = await getArticleBySlugSupabase(slug);
    if (saved) return saved;
  } else if (!isVercelDeployment()) {
    const saved = await getArticleBySlugFile(slug);
    if (saved) return saved;
  }

  return getExampleArticleBySlug(slug);
}

export async function getCachedArticleBySlugServer(
  slug: string,
): Promise<SavedArticle | null> {
  const example = getExampleArticleBySlug(slug);
  if (example) return example;
  // Generated IDs can include uppercase letters and underscores.
  if (!/^[A-Za-z0-9_-]{3,64}$/.test(slug)) return null;

  if (isSupabaseConfigured()) {
    return getCachedArticleBySlugSupabase(slug);
  }
  if (!isVercelDeployment()) {
    return getArticleBySlugFile(slug);
  }

  return null;
}
