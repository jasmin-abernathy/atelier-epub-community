import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Chapter } from "../../api/client";
import ProseChapterNavigation from "./ProseChapterNavigation";

vi.mock("../../hooks/useI18n", () => ({
    useI18n: () => ({
        t: (_key: string, fallback: string) => fallback,
        lang: "fr",
    }),
}));

function chapter(id: string, position: number): Chapter {
    return {
        id,
        book_id: "book",
        title: `Chapitre ${id}`,
        content: "{}",
        position,
        chapter_type: "chapter",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
        version: 1,
    } as Chapter;
}

describe("ProseChapterNavigation", () => {
    it("moves to adjacent chapters and opens the reader preview", () => {
        const onSelect = vi.fn();
        const onPreview = vi.fn();
        const onOpenList = vi.fn();

        render(
            <ProseChapterNavigation
                chapters={[chapter("a", 0), chapter("b", 1), chapter("c", 2)]}
                activeChapterId="b"
                onSelect={onSelect}
                onPreview={onPreview}
                onOpenList={onOpenList}
            />,
        );

        fireEvent.click(screen.getByTestId("chapter-nav-previous"));
        expect(onSelect).toHaveBeenCalledWith("a");

        fireEvent.click(screen.getByTestId("chapter-nav-next"));
        expect(onSelect).toHaveBeenCalledWith("c");

        fireEvent.click(screen.getByTestId("book-page-preview-open"));
        expect(onPreview).toHaveBeenCalledOnce();
    });
});
