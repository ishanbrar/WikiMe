import { NextResponse } from "next/server";

/** Vercel Pro allows up to 300s; keeps multi-step realism from dying at default 10–60s. */
export const maxDuration = 300;
import { z } from "zod";
import {
  generateArticle,
  type GenerateProgressEvent,
} from "@/lib/generateArticle";
import {
  articleImageMetrics,
  formatArticleImageMetrics,
} from "@/lib/articleImages";
import { enrichFactsWithIntake } from "@/lib/enrichFactsWithIntake";
import { articleWordCount } from "@/lib/normalizeArticle";
import { adminJsonError, isAdminTestRequest } from "@/lib/adminApiDebug";
import { formatUnknownError } from "@/lib/formatError";
import { hasAiKey } from "@/lib/gemini";
import { enrichFactsWithLinks } from "@/lib/linkExtraction";
import { intakeSchema, factsInputSchema } from "@/lib/validation";
import { emptyExtractedFacts } from "@/lib/extractProfileFacts";
import { withTransientRetry } from "@/lib/transientRetry";

const bodySchema = z.object({
  intake: intakeSchema,
  facts: factsInputSchema.optional(),
  headshotDataUrl: z.string().max(500_000).optional(),
  extraPhotoUrls: z.array(z.string().max(500_000)).max(2).optional(),
  extraPhotos: z
    .array(
      z.object({
        dataUrl: z.string().max(500_000),
        description: z.string().max(400).optional(),
        targetSection: z.string().max(80).optional(),
        caption: z.string().max(180).optional(),
      }),
    )
    .max(2)
    .optional(),
});

type ParsedRequestBody = z.infer<typeof bodySchema>;

async function executeGeneration(
  parsedData: ParsedRequestBody,
  log: string[],
  onProgress?: (event: GenerateProgressEvent) => void,
) {
  const { intake, facts, headshotDataUrl, extraPhotoUrls, extraPhotos } =
    parsedData;
  const supplementalPhotos =
    extraPhotos?.map((p) => ({
      dataUrl: p.dataUrl,
      description: p.description?.trim() || undefined,
      targetSection: p.targetSection?.trim() || undefined,
      caption: p.caption?.trim() || undefined,
    })) ?? (extraPhotoUrls ?? []).map((dataUrl) => ({ dataUrl }));

  log.push(
    `mode=${intake.mode}, length=${intake.articleLength}, tone=${intake.tone}`,
  );
  log.push(
    `headshot=${headshotDataUrl ? `${Math.round(headshotDataUrl.length / 1024)}KB` : "none"}, extraPhotos=${supplementalPhotos.length}`,
  );
  log.push(`hasAiKey=${hasAiKey()}`);

  onProgress?.({
    stage: "enrich-links",
    label: "Scanning supplied links & facts…",
    progress: 10,
  });

  let factsEnriched = enrichFactsWithIntake(
    facts ?? emptyExtractedFacts(),
    intake,
  );
  const linkT0 = Date.now();
  const linked = await enrichFactsWithLinks(factsEnriched, intake);
  factsEnriched = linked.facts;
  log.push(...linked.logs);
  log.push(`linkExtraction finished in ${Date.now() - linkT0}ms`);
  log.push(
    `facts: education=${factsEnriched.education.length}, work=${factsEnriched.work.length}, links=${factsEnriched.links.length}, rawText=${factsEnriched.rawUsefulText.length}`,
  );

  const t0 = Date.now();
  const article = await withTransientRetry(
    () =>
      Promise.race([
        generateArticle(
          intake,
          factsEnriched,
          headshotDataUrl ?? "",
          supplementalPhotos,
          onProgress,
        ),
        new Promise<never>((_, reject) => {
          setTimeout(
            () =>
              reject(
                new Error(
                  "Article generation timed out on the server. Try a shorter article length or fewer images.",
                ),
              ),
            285_000,
          );
        }),
      ]),
    { maxAttempts: 2, baseDelayMs: 2000, label: "generateArticleRoute" },
  );
  log.push(`generateArticle() finished in ${Date.now() - t0}ms`);
  log.push(`articleWordCount=${articleWordCount(article)}`);
  log.push(`summaryLeadParagraphs=${article.summaryLead.length}`);
  log.push(`sectionIds=${article.sections.map((s) => s.id).join(",") || "(none)"}`);
  const img = articleImageMetrics(article, headshotDataUrl);
  log.push(`images: ${formatArticleImageMetrics(img)}`);
  if (supplementalPhotos.length && img.figuresWithDataUrl < supplementalPhotos.length) {
    log.push(
      `warn: expected up to ${supplementalPhotos.length} inline figure(s), got ${img.figuresWithDataUrl}`,
    );
  }
  if (headshotDataUrl && !img.infoboxHasImage) {
    log.push("warn: headshot was sent but infobox has no image after normalize");
  }

  return { article, mock: !hasAiKey() };
}

function wantsSseStream(req: Request): boolean {
  const accept = req.headers.get("accept") ?? "";
  if (accept.includes("text/event-stream")) return true;
  try {
    return new URL(req.url).searchParams.get("stream") === "1";
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const adminDebug = await isAdminTestRequest(req);
  const log: string[] = [];
  const streamMode = wantsSseStream(req);

  let body: unknown;
  try {
    body = await req.json();
    log.push("Parsed request body");
  } catch (e) {
    const message = formatUnknownError(e);
    if (adminDebug) {
      return adminJsonError(400, message, log);
    }
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    log.push(`Validation failed: ${JSON.stringify(parsed.error.flatten())}`);
    if (adminDebug) {
      return adminJsonError(400, "Invalid request", log, {
        details: parsed.error.flatten(),
      });
    }
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (!streamMode) {
    try {
      const result = await executeGeneration(parsed.data, log);
      return NextResponse.json({
        ...result,
        ...(adminDebug ? { adminLog: log } : {}),
      });
    } catch (e) {
      const message = formatUnknownError(e);
      log.push(`Error: ${message}`);
      if (e instanceof Error && e.stack) log.push(e.stack);
      if (adminDebug) {
        return adminJsonError(500, message, log);
      }
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: string, data: unknown) => {
        if (closed || req.signal.aborted) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
          );
        } catch {
          closed = true;
        }
      };

      const heartbeat = setInterval(() => {
        send("heartbeat", { t: Date.now() });
      }, 8_000);

      const onAbort = () => {
        clearInterval(heartbeat);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        }
      };
      req.signal.addEventListener("abort", onAbort, { once: true });

      try {
        const result = await executeGeneration(parsed.data, log, (ev) => {
          send("stage", {
            stage: ev.stage,
            label: ev.label,
            progress: ev.progress,
          });
          if (ev.partialArticle) {
            send("partial", { article: ev.partialArticle });
          }
        });
        send("complete", {
          ...result,
          ...(adminDebug ? { adminLog: log } : {}),
        });
      } catch (e) {
        const message = formatUnknownError(e);
        log.push(`Error: ${message}`);
        if (e instanceof Error && e.stack) log.push(e.stack);
        send("error", {
          error: message,
          ...(adminDebug ? { adminLog: log } : {}),
        });
      } finally {
        clearInterval(heartbeat);
        req.signal.removeEventListener("abort", onAbort);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
