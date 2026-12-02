"use client";

import { useEffect, useRef, useState } from "react";
import type { ArticleJson } from "@/types/article";
import { IconButton } from "@/components/IconButton";
import { ShareIcon } from "@/components/icons/ArticleToolbarIcons";
import { buildShareUrl, encodeArticleForUrl, buildEncodedShareUrl } from "@/lib/share";
import { hapticError, hapticSuccess } from "@/lib/haptics";
import type { SavedArticle } from "@/types/article";

export function ExportControls({
  article,
  saved,
  printTargetId,
  onSave,
  disabled = false,
  inline = false,
  iconOnly = false,
  saveBeforeShare = true,
}: {
  article: ArticleJson;
  saved: SavedArticle | null;
  printTargetId: string;
  onSave: () => Promise<string | null>;
  disabled?: boolean;
  /** Render Share button inline in the article toolbar row */
  inline?: boolean;
  /** Icon-only share trigger (article toolbar) */
  iconOnly?: boolean;
  /** Skip auto-save and reuse the current saved slug when editing is disabled. */
  saveBeforeShare?: boolean;
}) {
  const [status, setStatus] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [showShareUrl, setShowShareUrl] = useState(false);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const plainText = [
    article.title,
    "",
    ...article.summaryLead,
    "",
    ...article.sections.flatMap((s) => [
      `== ${s.title} ==`,
      ...s.paragraphs,
      "",
    ]),
  ].join("\n");

  const copyText = async () => {
    await navigator.clipboard.writeText(plainText);
    hapticSuccess();
    setStatus("Article text copied.");
    setOpen(false);
  };

  const printPdf = () => {
    window.print();
    setStatus("Use your browser print dialog to save as PDF.");
    setOpen(false);
  };

  const exportPng = async () => {
    const el = document.getElementById(printTargetId);
    if (!el) return;
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(el, { pixelRatio: 1.5, cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${article.title.replace(/\s+/g, "_")}.png`;
      a.click();
      hapticSuccess();
      setStatus("PNG downloaded.");
    } catch {
      hapticError();
      setStatus("PNG export failed for this article size.");
    }
    setOpen(false);
  };

  const copyShareLink = async (url: string, successMessage: string) => {
    setShareUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      hapticSuccess();
      setStatus(successMessage);
      setShowShareUrl(false);
    } catch {
      setStatus("Select the share link to copy it manually.");
      setShowShareUrl(true);
    }
    setOpen(false);
  };

  const copyShare = async () => {
    if (!saveBeforeShare && saved?.slug) {
      const url = buildShareUrl(saved.slug, saved.shortLink ?? false);
      return copyShareLink(url, "Share link copied.");
    }

    const slug = await onSave();
    if (slug) {
      const url = buildShareUrl(slug, saved?.shortLink ?? false);
      return copyShareLink(url, "Share link copied.");
    }
    if (saved) {
      const encoded = encodeArticleForUrl(saved);
      if (encoded) {
        const url = buildEncodedShareUrl(encoded);
        return copyShareLink(url, "Encoded share link copied (no server save).");
      } else {
        hapticError();
        setStatus("Article too large for URL sharing. Save locally instead.");
      }
    }
    setOpen(false);
  };

  return (
    <div
      className={`export-controls no-print ${inline ? "export-controls--inline" : ""} ${disabled ? "opacity-60" : ""}`}
    >
      <div className="share-menu" ref={menuRef}>
        {iconOnly ? (
          <IconButton
            label="Share article"
            aria-expanded={open}
            aria-haspopup="menu"
            onClick={() => setOpen((v) => !v)}
            disabled={disabled}
          >
            <ShareIcon />
          </IconButton>
        ) : (
          <button
            type="button"
            className="btn-secondary share-menu-trigger"
            onClick={() => setOpen((v) => !v)}
            disabled={disabled}
            aria-expanded={open}
            aria-haspopup="menu"
          >
            <ShareIcon />
            <span>Share</span>
          </button>
        )}
        {open && (
          <div className="share-menu-dropdown" role="menu">
            <button type="button" role="menuitem" onClick={printPdf} disabled={disabled}>
              Print / Save as PDF
            </button>
            <button type="button" role="menuitem" onClick={copyText} disabled={disabled}>
              Copy article text
            </button>
            <button type="button" role="menuitem" onClick={copyShare} disabled={disabled}>
              Copy share link
            </button>
            <button type="button" role="menuitem" onClick={exportPng} disabled={disabled}>
              Export PNG
            </button>
          </div>
        )}
      </div>
      {status && (
        <p role="status" className={inline && !showShareUrl ? "sr-only" : "text-sm text-gray-600 mt-2"}>
          {status}
        </p>
      )}
      {shareUrl && (!inline || showShareUrl) && (
        <p className="text-xs text-gray-500 mt-1 break-all select-all">{shareUrl}</p>
      )}
    </div>
  );
}
