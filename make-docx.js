const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, VerticalAlign, PageNumber, LevelFormat, TableOfContents,
  ExternalHyperlink, PageBreak
} = require("docx");
const fs = require("fs");

const md = fs.readFileSync("서비스기획서_부적합원인조사툴.md", "utf8");
const lines = md.split("\n");

// ── Styles ───────────────────────────────────────────────────────────────────
const ACCENT = "1F4E8B";   // dark blue
const LIGHT_BG = "EEF3FA"; // light blue-grey for code/blockquote
const TABLE_HEADER_BG = "1F4E8B";
const TABLE_ROW_ALT = "F2F6FB";
const BORDER_COLOR = "AABDD4";
const FONT = "Malgun Gothic"; // Korean-friendly font
const FONT_EN = "Arial";

const border = { style: BorderStyle.SINGLE, size: 1, color: BORDER_COLOR };
const borders = { top: border, bottom: border, left: border, right: border };
const noBorder = { style: BorderStyle.NIL, size: 0, color: "FFFFFF" };
const noBorders = { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder };

// A4 page: 11906 width, 1" margins (1440 each) → content = 11906-2880 = 9026
const PAGE_WIDTH = 11906;
const MARGIN = 1440;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2; // 9026

// ── Helpers ──────────────────────────────────────────────────────────────────

function parseInline(text) {
  // Returns array of TextRun
  const runs = [];
  // Pattern: **bold**, *italic*, `code`
  const re = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      runs.push(new TextRun({ text: text.slice(last, m.index), font: FONT, size: 22 }));
    }
    if (m[2]) {
      runs.push(new TextRun({ text: m[2], bold: true, font: FONT, size: 22 }));
    } else if (m[3]) {
      runs.push(new TextRun({ text: m[3], italics: true, font: FONT, size: 22 }));
    } else if (m[4]) {
      runs.push(new TextRun({ text: m[4], font: "Courier New", size: 20, color: "C0392B" }));
    }
    last = re.lastIndex;
  }
  if (last < text.length) {
    runs.push(new TextRun({ text: text.slice(last), font: FONT, size: 22 }));
  }
  return runs.length ? runs : [new TextRun({ text, font: FONT, size: 22 })];
}

function makeParagraph(text, opts = {}) {
  return new Paragraph({
    children: parseInline(text),
    spacing: { before: 80, after: 80 },
    ...opts,
  });
}

function makeHeading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [new TextRun({ text, font: FONT, size: 36, bold: true, color: ACCENT })],
    spacing: { before: 360, after: 160 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: ACCENT, space: 4 } },
  });
}

function makeHeading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    children: [new TextRun({ text, font: FONT, size: 28, bold: true, color: ACCENT })],
    spacing: { before: 280, after: 120 },
  });
}

function makeHeading3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    children: [new TextRun({ text, font: FONT, size: 24, bold: true, color: "2E5A8E" })],
    spacing: { before: 200, after: 80 },
  });
}

function makeHeading4(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_4,
    children: [new TextRun({ text, font: FONT, size: 22, bold: true })],
    spacing: { before: 160, after: 60 },
  });
}

function makeCodeBlock(lines) {
  return lines.map(line =>
    new Paragraph({
      children: [new TextRun({ text: line || " ", font: "Courier New", size: 18, color: "1A1A2E" })],
      shading: { fill: "F4F4F4", type: ShadingType.CLEAR },
      spacing: { before: 0, after: 0 },
      indent: { left: 360 },
    })
  );
}

function makeBlockquote(text) {
  return new Paragraph({
    children: parseInline(text),
    spacing: { before: 80, after: 80 },
    indent: { left: 500 },
    border: { left: { style: BorderStyle.SINGLE, size: 12, color: ACCENT, space: 10 } },
    shading: { fill: LIGHT_BG, type: ShadingType.CLEAR },
  });
}

function makeBullet(text, level = 0) {
  return new Paragraph({
    numbering: { reference: "bullets", level },
    children: parseInline(text),
    spacing: { before: 40, after: 40 },
  });
}

function makeNumbered(text, level = 0) {
  return new Paragraph({
    numbering: { reference: "numbers", level },
    children: parseInline(text),
    spacing: { before: 40, after: 40 },
  });
}

function parseTable(tableLines) {
  // Filter separator line (|---|---|)
  const rows = tableLines.filter(l => !/^\|[\s\-:]+\|/.test(l));
  if (rows.length === 0) return null;

  const parseCells = line =>
    line.replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim());

  const colCount = parseCells(rows[0]).length;
  // Distribute width evenly
  const colWidth = Math.floor(CONTENT_WIDTH / colCount);
  const colWidths = Array(colCount).fill(colWidth);
  // Adjust last col for rounding
  colWidths[colCount - 1] = CONTENT_WIDTH - colWidth * (colCount - 1);

  const tableRows = rows.map((row, ri) => {
    const cells = parseCells(row);
    const isHeader = ri === 0;
    return new TableRow({
      tableHeader: isHeader,
      children: cells.map((cell, ci) => {
        const runs = parseInline(cell);
        // Override font size for header cells
        const textRuns = isHeader
          ? [new TextRun({ text: cell.replace(/\*\*/g, ""), font: FONT, size: 20, bold: true, color: "FFFFFF" })]
          : runs;
        return new TableCell({
          borders,
          width: { size: colWidths[ci], type: WidthType.DXA },
          shading: isHeader
            ? { fill: TABLE_HEADER_BG, type: ShadingType.CLEAR }
            : { fill: ri % 2 === 0 ? "FFFFFF" : TABLE_ROW_ALT, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({ children: textRuns, spacing: { before: 0, after: 0 } })],
        });
      }),
    });
  });

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: tableRows,
    margins: { top: 0, bottom: 0 },
  });
}

// ── Parser ───────────────────────────────────────────────────────────────────

function parse(lines) {
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trimEnd();

    // Skip empty lines
    if (!trimmed) { i++; continue; }

    // H1
    if (/^# /.test(trimmed)) {
      elements.push(makeHeading1(trimmed.replace(/^# /, "")));
      i++; continue;
    }

    // H2
    if (/^## /.test(trimmed)) {
      elements.push(makeHeading2(trimmed.replace(/^## /, "")));
      i++; continue;
    }

    // H3
    if (/^### /.test(trimmed)) {
      elements.push(makeHeading3(trimmed.replace(/^### /, "")));
      i++; continue;
    }

    // H4
    if (/^#### /.test(trimmed)) {
      elements.push(makeHeading4(trimmed.replace(/^#### /, "")));
      i++; continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      elements.push(new Paragraph({
        children: [],
        border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: "CCCCCC", space: 2 } },
        spacing: { before: 80, after: 80 },
      }));
      i++; continue;
    }

    // Code block
    if (/^```/.test(trimmed)) {
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trimEnd())) {
        codeLines.push(lines[i].trimEnd());
        i++;
      }
      i++; // closing ```
      // Add top/bottom padding paragraphs
      elements.push(new Paragraph({ children: [], spacing: { before: 60, after: 0 } }));
      elements.push(...makeCodeBlock(codeLines));
      elements.push(new Paragraph({ children: [], spacing: { before: 0, after: 60 } }));
      continue;
    }

    // Blockquote
    if (/^> /.test(trimmed)) {
      elements.push(makeBlockquote(trimmed.replace(/^> /, "")));
      i++; continue;
    }

    // Table — collect all adjacent table lines
    if (/^\|/.test(trimmed)) {
      const tableLines = [];
      while (i < lines.length && /^\|/.test(lines[i].trimEnd())) {
        tableLines.push(lines[i].trimEnd());
        i++;
      }
      const table = parseTable(tableLines);
      if (table) {
        elements.push(new Paragraph({ children: [], spacing: { before: 60, after: 0 } }));
        elements.push(table);
        elements.push(new Paragraph({ children: [], spacing: { before: 0, after: 60 } }));
      }
      continue;
    }

    // Unordered list
    if (/^(\s*)[-*] /.test(trimmed)) {
      const indent = (line.match(/^(\s*)/)[1].length / 2) | 0;
      const text = trimmed.replace(/^[-*] /, "");
      elements.push(makeBullet(text, indent));
      i++; continue;
    }

    // Ordered list
    if (/^\d+\. /.test(trimmed)) {
      const text = trimmed.replace(/^\d+\. /, "");
      elements.push(makeNumbered(text));
      i++; continue;
    }

    // Regular paragraph
    elements.push(makeParagraph(trimmed));
    i++;
  }

  return elements;
}

// ── Build Document ────────────────────────────────────────────────────────────

const children = parse(lines);

const doc = new Document({
  numbering: {
    config: [
      {
        reference: "bullets",
        levels: [
          { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 480, hanging: 240 } } } },
          { level: 1, format: LevelFormat.BULLET, text: "◦", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 840, hanging: 240 } } } },
        ],
      },
      {
        reference: "numbers",
        levels: [
          { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 480, hanging: 240 } } } },
        ],
      },
    ],
  },
  styles: {
    default: {
      document: { run: { font: FONT, size: 22 } },
    },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 36, bold: true, font: FONT, color: ACCENT },
        paragraph: { spacing: { before: 360, after: 160 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: FONT, color: ACCENT },
        paragraph: { spacing: { before: 280, after: 120 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: FONT, color: "2E5A8E" },
        paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 2 } },
      { id: "Heading4", name: "Heading 4", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 22, bold: true, font: FONT },
        paragraph: { spacing: { before: 160, after: 60 }, outlineLevel: 3 } },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          size: { width: PAGE_WIDTH, height: 16838 }, // A4
          margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
        },
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: "NCR Investigator", font: FONT_EN, size: 18, color: ACCENT, bold: true }),
                new TextRun({ text: "  |  서비스 기획서 v0.2", font: FONT, size: 18, color: "888888" }),
              ],
              border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: ACCENT, space: 4 } },
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              border: { top: { style: BorderStyle.SINGLE, size: 2, color: "CCCCCC", space: 4 } },
              children: [
                new TextRun({ text: "- ", font: FONT_EN, size: 18, color: "888888" }),
                new TextRun({ children: [PageNumber.CURRENT], font: FONT_EN, size: 18, color: "888888" }),
                new TextRun({ text: " -", font: FONT_EN, size: 18, color: "888888" }),
              ],
              spacing: { before: 80 },
            }),
          ],
        }),
      },
      children,
    },
  ],
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync("NCR_Investigator_서비스기획서_v0.2.docx", buf);
  console.log("✅ 완료: NCR_Investigator_서비스기획서_v0.2.docx");
});
