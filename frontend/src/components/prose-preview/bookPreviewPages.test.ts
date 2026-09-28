import { describe, expect, it } from "vitest";

import type { Chapter } from "../../api/client";
import { buildSourcePreviewPages, splitTipTapSourcePages } from "./bookPreviewPages";

function paragraph(text: string) {
    return { type: "paragraph", content: [{ type: "text", text }] };
}

function chapter(id: string, title: string, position: number, content: string): Chapter {
    return {
        id,
        book_id: "book",
        title,
        content,
        position,
        chapter_type: "chapter",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
        version: 1,
    } as Chapter;
}

describe("bookPreviewPages", () => {
    it("splits imported PDF source pages on the decorative separator", () => {
        const content = JSON.stringify({
            type: "doc",
            content: [
                paragraph("Première page"),
                paragraph("• • •"),
                paragraph("Deuxième page"),
                paragraph("Suite"),
            ],
        });

        const pages = splitTipTapSourcePages(content);

        expect(pages).toHaveLength(2);
        expect(JSON.stringify(pages[0])).toContain("Première page");
        expect(JSON.stringify(pages[0])).not.toContain("•••");
        expect(JSON.stringify(pages[1])).toContain("Deuxième page");
    });

    it("keeps ordinary chapters as a single preview page", () => {
        const pages = splitTipTapSourcePages(
            JSON.stringify({ type: "doc", content: [paragraph("Un chapitre normal")] }),
        );
        expect(pages).toHaveLength(1);
    });

    it("sorts chapters and annotates page positions", () => {
        const chapters = [
            chapter(
                "b",
                "Deux",
                2,
                JSON.stringify({ type: "doc", content: [paragraph("B")] }),
            ),
            chapter(
                "a",
                "Un",
                1,
                JSON.stringify({
                    type: "doc",
                    content: [paragraph("A1"), paragraph("• • •"), paragraph("A2")],
                }),
            ),
        ];

        const pages = buildSourcePreviewPages(chapters);

        expect(pages.map((page) => page.chapterId)).toEqual(["a", "a", "b"]);
        expect(pages[0].pageInChapter).toBe(1);
        expect(pages[1].pageInChapter).toBe(2);
        expect(pages[1].pageCountInChapter).toBe(2);
    });
});
