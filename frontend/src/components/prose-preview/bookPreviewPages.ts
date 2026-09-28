import type { Chapter } from "../../api/client";
import { parseTipTap, type TipTapNode } from "../../export/documentModel";

export interface SourcePreviewPage {
    chapterId: string;
    chapterTitle: string;
    chapterPosition: number;
    pageInChapter: number;
    pageCountInChapter: number;
    doc: TipTapNode;
}

function nodeText(node: TipTapNode): string {
    const own = typeof node.text === "string" ? node.text : "";
    const children = Array.isArray(node.content)
        ? node.content
              .filter((child): child is TipTapNode => Boolean(child) && typeof child === "object")
              .map(nodeText)
              .join("")
        : "";
    return own + children;
}

function isSourcePageSeparator(node: TipTapNode): boolean {
    return (
        node.type === "paragraph" &&
        nodeText(node)
            .replace(/\s+/g, "")
            .replace(/·/g, "•") === "•••"
    );
}

/**
 * PDF simplify imports preserve source-page rhythm with a "• • •" paragraph.
 * EPUB remains reflowable; this helper uses those markers only for the author
 * preview, never as a fixed-layout export contract.
 */
export function splitTipTapSourcePages(content: string | TipTapNode | null | undefined): TipTapNode[] {
    const doc = parseTipTap(content);
    const nodes = Array.isArray(doc.content)
        ? doc.content.filter(
              (node): node is TipTapNode => Boolean(node) && typeof node === "object",
          )
        : [];

    const pages: TipTapNode[] = [];
    let current: TipTapNode[] = [];

    const flush = () => {
        pages.push({ type: "doc", content: current });
        current = [];
    };

    for (const node of nodes) {
        if (isSourcePageSeparator(node)) {
            flush();
            continue;
        }
        current.push(node);
    }

    if (current.length > 0 || pages.length === 0) flush();
    return pages;
}

export function buildSourcePreviewPages(chapters: Chapter[]): SourcePreviewPage[] {
    const ordered = [...chapters].sort((a, b) => a.position - b.position);
    return ordered.flatMap((chapter) => {
        const docs = splitTipTapSourcePages(chapter.content);
        return docs.map((doc, index) => ({
            chapterId: chapter.id,
            chapterTitle: chapter.title,
            chapterPosition: chapter.position,
            pageInChapter: index + 1,
            pageCountInChapter: docs.length,
            doc,
        }));
    });
}
