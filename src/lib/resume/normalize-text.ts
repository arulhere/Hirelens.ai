export type TextQuality = "high" | "medium" | "low";
export type ExtractionMethod = "pdf_text" | "ocr" | "hybrid";

export type NormalizedResumeText = {
  rawText: string;
  orderedText: string;
  normalizedText: string;
  firstPageText: string;
  headerText: string;
  leftColumnText: string;
  rightColumnText: string;
  first20NonEmptyLines: string[];
  first12NonEmptyLines: string[];
  pageTexts: string[];
  columnsDetected: 1 | 2 | null;
  headerDetected: boolean;
};

export function normalizeResumeText(
  rawText: string,
  pageTexts: string[] = [],
): NormalizedResumeText {
  const safeRaw = rawText.split("\u0000").join("");
  const normalizedPages = (pageTexts.length ? pageTexts : splitPages(safeRaw)).map(
    normalizePageText,
  );
  const firstPageText = normalizedPages[0] ?? "";
  const layout = inferLayout(firstPageText);
  const normalizedText = normalizedPages.join("\n\n").trim();
  const lines = getNonEmptyLines(normalizedText);

  return {
    rawText: safeRaw,
    orderedText: normalizedText,
    normalizedText,
    firstPageText,
    headerText: layout.headerText,
    leftColumnText: layout.leftColumnText,
    rightColumnText: layout.rightColumnText,
    first20NonEmptyLines: lines.slice(0, 20),
    first12NonEmptyLines: lines.slice(0, 12),
    pageTexts: normalizedPages,
    columnsDetected: layout.columnsDetected,
    headerDetected: layout.headerDetected,
  };
}

export function getNonEmptyLines(text: string) {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t\f\v]+/g, " ").trim())
    .filter(Boolean);
}

export function assessTextQuality(rawText: string, firstPageText = rawText): TextQuality {
  const text = rawText.trim();
  if (!text || text.length < 120) return "low";

  const readableChars = (text.match(/[A-Za-z0-9@./,+#&()' -]/g) ?? []).length;
  const letters = (text.match(/[A-Za-z]/g) ?? []).length;
  const words = (text.match(/\b[A-Za-z]{3,}\b/g) ?? []).length;
  const symbols = (text.match(/[^\sA-Za-z0-9@./,+#&()' -]/g) ?? []).length;
  const firstPageWords = (firstPageText.match(/\b[A-Za-z]{3,}\b/g) ?? []).length;
  const readableRatio = readableChars / Math.max(text.length, 1);
  const symbolRatio = symbols / Math.max(text.length, 1);

  if (
    readableRatio < 0.65 ||
    symbolRatio > 0.25 ||
    letters < 60 ||
    words < 20 ||
    firstPageWords < 8
  ) {
    return "low";
  }

  if (text.length < 500 || readableRatio < 0.82 || words < 70 || firstPageWords < 25) {
    return "medium";
  }

  return "high";
}

export function isPoorTextExtraction(rawText: string, firstPageText = rawText) {
  return assessTextQuality(rawText, firstPageText) === "low";
}

function splitPages(text: string) {
  const formFeedPages = text
    .split(/\f+/)
    .map((page) => page.trim())
    .filter(Boolean);
  if (formFeedPages.length > 1) return formFeedPages;
  return text.trim() ? [text] : [];
}

function normalizePageText(text: string) {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
}

function inferLayout(firstPageText: string) {
  const lines = getNonEmptyLines(firstPageText);
  const headerLimit = Math.max(8, Math.ceil(lines.length * 0.25));
  const headerLines = lines.slice(0, headerLimit);
  const bodyLines = lines.slice(headerLimit);
  const hasWideSpacing = bodyLines.some((line) => /\S\s{4,}\S/.test(line));
  const splitRows = bodyLines
    .map((line) =>
      line
        .split(/\s{4,}/)
        .map((part) => part.trim())
        .filter(Boolean),
    )
    .filter((parts) => parts.length >= 2);
  const columnsDetected: 1 | 2 | null =
    splitRows.length >= 4 || hasWideSpacing ? 2 : lines.length ? 1 : null;
  const leftColumnText =
    columnsDetected === 2 ? splitRows.map((parts) => parts[0]).join("\n") : bodyLines.join("\n");
  const rightColumnText =
    columnsDetected === 2 ? splitRows.map((parts) => parts.slice(1).join(" ")).join("\n") : "";

  return {
    headerText: headerLines.join("\n"),
    leftColumnText,
    rightColumnText,
    columnsDetected,
    headerDetected: headerLines.some((line) => /[A-Za-z]{2,}\s+[A-Za-z.]{1,}/.test(line)),
  };
}
