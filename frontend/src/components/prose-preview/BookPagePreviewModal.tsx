import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Pencil, X } from "lucide-react";

import type { Chapter } from "../../api/client";
import { escapeHtml, tiptapDocToHtml } from "../../export/tiptapToHtml";
import { useI18n } from "../../hooks/useI18n";
import { getStorage } from "../../storage";
import {
    buildSourcePreviewPages,
    type SourcePreviewPage,
} from "./bookPreviewPages";

interface Props {
    open: boolean;
    onClose: () => void;
    bookId: string;
    bookTitle: string;
    bookLanguage?: string | null;
    chapters: Chapter[];
    activeChapterId: string | null;
    onEditChapter: (chapterId: string) => void;
}

function pageHtml(
    bookTitle: string,
    language: string,
    page: SourcePreviewPage | null,
): string {
    const body = page ? tiptapDocToHtml(page.doc) : "";
    const chapter = page?.chapterTitle ?? "";
    return `<!doctype html>
<html lang="${escapeHtml(language || "en")}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  :root { color-scheme: light; }
  body { margin: 0; background: #f5f6f2; color: #27322b;
    font-family: Georgia, "Times New Roman", serif; line-height: 1.65; }
  main { box-sizing: border-box; min-height: 100vh; max-width: 46rem; margin: 0 auto;
    background: white; padding: clamp(2rem, 7vw, 5rem) clamp(1.5rem, 8vw, 5rem);
    box-shadow: 0 0 28px rgba(39,50,43,.08); }
  .book { margin: 0 0 .35rem; color: #6f7c74; font: 600 .72rem/1.2 system-ui,sans-serif;
    text-transform: uppercase; letter-spacing: .09em; }
  h1 { margin: 0 0 2.2rem; font-size: clamp(1.45rem,5vw,2rem); line-height: 1.2; }
  p { margin: 0 0 1.15em; }
  blockquote { margin: 1.5rem 0; padding-left: 1rem; border-left: 3px solid #cfe3cc; }
  img { max-width: 100%; height: auto; }
</style>
</head>
<body><main>
<p class="book">${escapeHtml(bookTitle)}</p>
${chapter ? `<h1>${escapeHtml(chapter)}</h1>` : ""}
${body || "<p></p>"}
</main></body></html>`;
}

export default function BookPagePreviewModal({
    open,
    onClose,
    bookId,
    bookTitle,
    bookLanguage,
    chapters,
    activeChapterId,
    onEditChapter,
}: Props) {
    const { t, lang } = useI18n();
    const [pages, setPages] = useState<SourcePreviewPage[]>([]);
    const [pageIndex, setPageIndex] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        setLoading(true);
        setError(null);

        const ordered = [...chapters].sort((a, b) => a.position - b.position);
        Promise.all(ordered.map((chapter) => getStorage().chapters.get(bookId, chapter.id)))
            .then((fullChapters) => {
                if (cancelled) return;
                const nextPages = buildSourcePreviewPages(fullChapters);
                setPages(nextPages);
                const activeIndex = activeChapterId
                    ? nextPages.findIndex((page) => page.chapterId === activeChapterId)
                    : 0;
                setPageIndex(activeIndex >= 0 ? activeIndex : 0);
            })
            .catch(() => {
                if (!cancelled) {
                    setPages([]);
                    setError(
                        lang === "fr"
                            ? "Impossible de charger l’aperçu de ce livre."
                            : "Could not load this book preview.",
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [open, bookId, chapters, activeChapterId, lang]);

    const current = pages[pageIndex] ?? null;
    const srcDoc = useMemo(
        () => pageHtml(bookTitle, bookLanguage || lang || "en", current),
        [bookTitle, bookLanguage, lang, current],
    );

    const title = t(
        "ui.editor.reader_preview",
        lang === "fr" ? "Aperçu lecteur" : "Reader preview",
    );

    return (
        <Dialog.Root open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-[220] bg-black/55" />
                <Dialog.Content
                    className="fixed inset-2 z-[221] flex flex-col overflow-hidden rounded-xl bg-card shadow-[var(--shadow-lg)] sm:inset-6 lg:inset-y-8 lg:left-1/2 lg:right-auto lg:w-[min(960px,calc(100vw-3rem))] lg:-translate-x-1/2"
                    data-testid="book-page-preview-modal"
                >
                    <header
                        className="flex min-h-[58px] items-center gap-2 border-b px-3"
                        style={{ borderColor: "var(--border)" }}
                    >
                        <div className="min-w-0 flex-1">
                            <Dialog.Title className="truncate text-sm font-semibold">
                                {title} — {bookTitle}
                            </Dialog.Title>
                            <Dialog.Description className="truncate text-xs text-muted">
                                {current
                                    ? `${current.chapterTitle} · ${
                                          lang === "fr" ? "page" : "page"
                                      } ${current.pageInChapter}/${current.pageCountInChapter}`
                                    : lang === "fr"
                                      ? "Aucune page"
                                      : "No page"}
                            </Dialog.Description>
                        </div>
                        {current && (
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm min-h-[44px] gap-1.5"
                                onClick={() => {
                                    onEditChapter(current.chapterId);
                                    onClose();
                                }}
                                data-testid="book-page-preview-edit"
                            >
                                <Pencil size={16} />
                                <span className="hidden sm:inline">
                                    {lang === "fr" ? "Modifier" : "Edit"}
                                </span>
                            </button>
                        )}
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm min-h-[44px] min-w-[44px]"
                            onClick={onClose}
                            aria-label={lang === "fr" ? "Fermer" : "Close"}
                        >
                            <X size={18} />
                        </button>
                    </header>

                    <div className="min-h-0 flex-1 bg-secondary p-2 sm:p-4">
                        {loading ? (
                            <div className="flex h-full items-center justify-center text-sm text-muted">
                                {lang === "fr" ? "Chargement de l’aperçu…" : "Loading preview…"}
                            </div>
                        ) : error ? (
                            <div className="flex h-full items-center justify-center p-4 text-center text-sm text-muted">
                                {error}
                            </div>
                        ) : (
                            <iframe
                                title={title}
                                srcDoc={srcDoc}
                                sandbox=""
                                className="h-full w-full rounded-lg border-0 bg-white shadow-sm"
                                data-testid="book-page-preview-frame"
                            />
                        )}
                    </div>

                    <footer
                        className="flex min-h-[62px] items-center justify-between gap-2 border-t px-3"
                        style={{ borderColor: "var(--border)" }}
                    >
                        <button
                            type="button"
                            className="btn btn-secondary min-h-[44px] min-w-[44px]"
                            onClick={() => setPageIndex((index) => Math.max(0, index - 1))}
                            disabled={pageIndex <= 0}
                            aria-label={lang === "fr" ? "Page précédente" : "Previous page"}
                            data-testid="book-page-preview-previous"
                        >
                            <ChevronLeft size={19} />
                            <span className="hidden sm:inline">
                                {lang === "fr" ? "Précédente" : "Previous"}
                            </span>
                        </button>
                        <div className="text-center text-sm font-semibold">
                            {pages.length > 0
                                ? `${lang === "fr" ? "Page" : "Page"} ${pageIndex + 1} / ${
                                      pages.length
                                  }`
                                : "—"}
                        </div>
                        <button
                            type="button"
                            className="btn btn-secondary min-h-[44px] min-w-[44px]"
                            onClick={() =>
                                setPageIndex((index) => Math.min(pages.length - 1, index + 1))
                            }
                            disabled={pageIndex >= pages.length - 1}
                            aria-label={lang === "fr" ? "Page suivante" : "Next page"}
                            data-testid="book-page-preview-next"
                        >
                            <span className="hidden sm:inline">
                                {lang === "fr" ? "Suivante" : "Next"}
                            </span>
                            <ChevronRight size={19} />
                        </button>
                    </footer>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
