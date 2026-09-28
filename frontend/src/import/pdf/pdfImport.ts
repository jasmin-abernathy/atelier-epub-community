/**
 * Community PDF importer.
 *
 * This file intentionally contains only the basic, local text-layer import.
 * Advanced PDF reconstruction is a separate commercial module and is not
 * distributed in the public repository.
 */

import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import PdfWorker from "pdfjs-dist/build/pdf.worker.mjs?worker";

import type { TipTapDoc, TipTapNode } from "../../medium-import/walker";
import { getStorage } from "../../storage";
import type { ChapterImportTarget } from "../chapterImporters";

export type PdfImportMode = "plain" | "simplify" | "reflow";

export interface PdfImportResult {
    bookId: string;
    bookTitle: string;
    chapterIds: string[];
    chapterTitles: string[];
    createdBook: boolean;
    pageCount: number;
    removedRepeatedLines: number;
    shortPageCount: number;
    mode: PdfImportMode;
}

export class PdfNeedsOcrError extends Error {
    constructor() {
        super(
            "No usable text layer was found in this PDF. It appears to be scanned and needs OCR before import.",
        );
        this.name = "PdfNeedsOcrError";
    }
}

export class PdfPremiumModeUnavailableError extends Error {
    constructor() {
        super("Advanced PDF reconstruction is not included in the Community build.");
        this.name = "PdfPremiumModeUnavailableError";
    }
}

let worker: Worker | null = null;

function ensurePdfWorker(): void {
    if (typeof Worker === "undefined" || GlobalWorkerOptions.workerPort) return;
    worker = new PdfWorker();
    GlobalWorkerOptions.workerPort = worker;
}

function stemOf(filename: string): string {
    const base = filename.split(/[\\/]/).pop() ?? filename;
    const dot = base.lastIndexOf(".");
    const stem = dot > 0 ? base.slice(0, dot) : base;
    return stem.trim() || "Imported PDF";
}

function textNode(text: string): TipTapNode {
    return { type: "text", text };
}

function paragraphNode(text: string): TipTapNode {
    return { type: "paragraph", content: [textNode(text)] };
}

function makeDoc(paragraphs: string[]): TipTapDoc {
    return {
        type: "doc",
        content:
            paragraphs.length > 0
                ? paragraphs.map(paragraphNode)
                : [{ type: "paragraph" }],
    };
}

async function extractPlainText(file: File): Promise<{
    paragraphs: string[];
    pageCount: number;
    metadataTitle?: string;
}> {
    ensurePdfWorker();
    const loadingTask = getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
        useSystemFonts: true,
    });
    const pdf = await loadingTask.promise;

    try {
        const paragraphs: string[] = [];
        let characterCount = 0;

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
            const page = await pdf.getPage(pageNumber);
            const textContent = await page.getTextContent();
            const parts: string[] = [];

            for (const raw of textContent.items) {
                if (!("str" in raw)) continue;
                const value = raw.str.replace(/\s+/g, " ").trim();
                if (!value) continue;
                parts.push(value);
                characterCount += value.replace(/\s/g, "").length;
            }

            const pageText = parts.join(" ").replace(/\s+/g, " ").trim();
            if (pageText) paragraphs.push(pageText);
        }

        if (characterCount < Math.max(20, pdf.numPages * 5)) {
            throw new PdfNeedsOcrError();
        }

        let metadataTitle: string | undefined;
        try {
            const metadata = await pdf.getMetadata();
            const info = metadata.info as Record<string, unknown>;
            if (typeof info.Title === "string" && info.Title.trim()) {
                metadataTitle = info.Title.trim();
            }
        } catch {
            // PDF metadata is optional.
        }

        return { paragraphs, pageCount: pdf.numPages, metadataTitle };
    } finally {
        await loadingTask.destroy();
    }
}

export async function importPdf(
    file: File,
    target: ChapterImportTarget,
    mode: PdfImportMode = "plain",
): Promise<PdfImportResult> {
    if (mode !== "plain") {
        throw new PdfPremiumModeUnavailableError();
    }

    const extracted = await extractPlainText(file);
    const title = extracted.metadataTitle?.trim() || stemOf(file.name);
    const storage = getStorage();

    let bookId: string;
    let bookTitle: string;
    let position = 0;
    let createdBook = false;

    if (target.kind === "new-book") {
        const book = await storage.books.create({
            title,
            book_type: "prose",
        });
        bookId = book.id;
        bookTitle = book.title;
        createdBook = true;
    } else {
        const [book, existing] = await Promise.all([
            storage.books.get(target.bookId),
            storage.chapters.list(target.bookId),
        ]);
        bookId = target.bookId;
        bookTitle = book.title;
        position = existing.length;
    }

    const created = await storage.chapters.create(bookId, {
        title,
        content: JSON.stringify(makeDoc(extracted.paragraphs)),
        position,
    });

    return {
        bookId,
        bookTitle,
        chapterIds: [created.id],
        chapterTitles: [created.title],
        createdBook,
        pageCount: extracted.pageCount,
        removedRepeatedLines: 0,
        shortPageCount: 0,
        mode: "plain",
    };
}
