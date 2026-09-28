import { ChevronLeft, ChevronRight, Eye, List } from "lucide-react";

import type { Chapter } from "../../api/client";
import { useI18n } from "../../hooks/useI18n";

interface Props {
    chapters: Chapter[];
    activeChapterId: string | null;
    onSelect: (chapterId: string) => void;
    onPreview: () => void;
    onOpenList: () => void;
}

export default function ProseChapterNavigation({
    chapters,
    activeChapterId,
    onSelect,
    onPreview,
    onOpenList,
}: Props) {
    const { t, lang } = useI18n();
    const ordered = [...chapters].sort((a, b) => a.position - b.position);
    const currentIndex = Math.max(
        0,
        ordered.findIndex((chapter) => chapter.id === activeChapterId),
    );
    const current = ordered[currentIndex] ?? null;
    const previous = currentIndex > 0 ? ordered[currentIndex - 1] : null;
    const next = currentIndex >= 0 && currentIndex < ordered.length - 1
        ? ordered[currentIndex + 1]
        : null;

    if (!current) return null;

    const chapterLabel =
        lang === "fr"
            ? `Chapitre ${currentIndex + 1} / ${ordered.length}`
            : `Chapter ${currentIndex + 1} / ${ordered.length}`;

    return (
        <nav
            className="flex min-h-[52px] items-center gap-1 border-b bg-card px-2 py-1.5"
            style={{ borderColor: "var(--border)" }}
            aria-label={lang === "fr" ? "Navigation du livre" : "Book navigation"}
            data-testid="prose-chapter-navigation"
        >
            <button
                type="button"
                className="btn btn-ghost btn-sm min-h-[44px] min-w-[44px] px-2"
                onClick={onOpenList}
                aria-label={lang === "fr" ? "Voir les chapitres" : "Show chapters"}
                title={lang === "fr" ? "Chapitres" : "Chapters"}
            >
                <List size={18} />
            </button>
            <button
                type="button"
                className="btn btn-ghost btn-sm min-h-[44px] min-w-[44px] px-2"
                onClick={() => previous && onSelect(previous.id)}
                disabled={!previous}
                aria-label={lang === "fr" ? "Chapitre précédent" : "Previous chapter"}
                data-testid="chapter-nav-previous"
            >
                <ChevronLeft size={19} />
            </button>

            <div className="min-w-0 flex-1 px-1 text-center">
                <div className="text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-muted">
                    {chapterLabel}
                </div>
                <div className="truncate text-sm font-semibold text-primary" title={current.title}>
                    {current.title}
                </div>
            </div>

            <button
                type="button"
                className="btn btn-ghost btn-sm min-h-[44px] min-w-[44px] px-2"
                onClick={() => next && onSelect(next.id)}
                disabled={!next}
                aria-label={lang === "fr" ? "Chapitre suivant" : "Next chapter"}
                data-testid="chapter-nav-next"
            >
                <ChevronRight size={19} />
            </button>
            <button
                type="button"
                className="btn btn-secondary btn-sm min-h-[44px] gap-1.5 px-2.5"
                onClick={onPreview}
                data-testid="book-page-preview-open"
                title={t(
                    "ui.editor.reader_preview",
                    lang === "fr" ? "Aperçu lecteur" : "Reader preview",
                )}
            >
                <Eye size={17} />
                <span className="hidden sm:inline">
                    {t(
                        "ui.editor.reader_preview",
                        lang === "fr" ? "Aperçu" : "Preview",
                    )}
                </span>
            </button>
        </nav>
    );
}
