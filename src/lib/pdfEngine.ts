import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';

export interface MergeInputItem {
  bytes: Uint8Array;
  pageIndices?: number[];
}

export interface SplitChunkResult {
  filename: string;
  pageRange: string;
  pageCount: number;
  bytes: Uint8Array;
}

export interface ImagePdfInput {
  bytes: Uint8Array;
  mimeType: 'image/jpeg' | 'image/png';
}

export interface ImageToPdfOptions {
  pageSize: 'fit' | 'a4' | 'letter';
  orientation: 'auto' | 'portrait' | 'landscape';
  marginPt: number;
}

export interface PageTransformOperation {
  sourcePageIndex: number;
  rotationDelta: number;
}

export type WatermarkPosition = 'center-diagonal' | 'tiled' | 'top-header' | 'bottom-footer';

export interface WatermarkOptions {
  text: string;
  fontSize: number;
  opacity: number;
  rotationDeg: number;
  colorHex: string;
  position: WatermarkPosition;
  pageIndices?: number[];
}

export type PageNumberFormat = 'numeric' | 'page-x' | 'x-slash-n' | 'page-x-of-n';
export type PageNumberPosition =
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'top-right';

export interface PageNumberOptions {
  format: PageNumberFormat;
  position: PageNumberPosition;
  startNumber: number;
  fontSize: number;
  marginPt: number;
  skipFirstPage: boolean;
}

export function parsePageRanges(rangeInput: string, totalPages: number): number[] {
  const trimmed = rangeInput.trim();
  if (!trimmed) {
    throw new Error('Enter at least one page number or range (e.g., 1-3, 5).');
  }
  if (totalPages < 1) {
    throw new Error('The PDF contains no pages.');
  }

  const indices: number[] = [];
  const seen = new Set<number>();
  const parts = trimmed.split(',');

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;

    if (part.includes('-')) {
      const bounds = part.split('-').map((v) => v.trim());
      if (bounds.length !== 2 || !/^\d+$/.test(bounds[0]) || !/^\d+$/.test(bounds[1])) {
        throw new Error(`Invalid page range "${part}". Use formats like 1-4.`);
      }
      const start = Number(bounds[0]);
      const end = Number(bounds[1]);
      if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
        throw new Error(`Range "${part}" is outside the document bounds (1-${totalPages}).`);
      }
      const step = start <= end ? 1 : -1;
      for (let p = start; step > 0 ? p <= end : p >= end; p += step) {
        const zeroBased = p - 1;
        if (!seen.has(zeroBased)) {
          seen.add(zeroBased);
          indices.push(zeroBased);
        }
      }
    } else {
      if (!/^\d+$/.test(part)) {
        throw new Error(`Invalid page number "${part}".`);
      }
      const pageNum = Number(part);
      if (pageNum < 1 || pageNum > totalPages) {
        throw new Error(`Page ${pageNum} is outside the document bounds (1-${totalPages}).`);
      }
      const zeroBased = pageNum - 1;
      if (!seen.has(zeroBased)) {
        seen.add(zeroBased);
        indices.push(zeroBased);
      }
    }
  }

  if (indices.length === 0) {
    throw new Error('No valid pages selected.');
  }
  return indices;
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const normalized = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(normalized, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return rgb(r, g, b);
}

export async function mergePdfs(items: MergeInputItem[]): Promise<Uint8Array> {
  if (items.length === 0) {
    throw new Error('Select at least one PDF file to merge.');
  }
  const mergedDoc = await PDFDocument.create();

  for (const item of items) {
    const srcDoc = await PDFDocument.load(item.bytes, { ignoreEncryption: false });
    const indices = item.pageIndices ?? srcDoc.getPageIndices();
    const copiedPages = await mergedDoc.copyPages(srcDoc, indices);
    for (const page of copiedPages) {
      mergedDoc.addPage(page);
    }
  }

  return mergedDoc.save({ useObjectStreams: true });
}

export async function splitPdfExtract(bytes: Uint8Array, pageIndices: number[]): Promise<Uint8Array> {
  if (pageIndices.length === 0) {
    throw new Error('Select at least one page to extract.');
  }
  const srcDoc = await PDFDocument.load(bytes);
  const total = srcDoc.getPageCount();
  for (const idx of pageIndices) {
    if (idx < 0 || idx >= total) {
      throw new Error(`Page ${idx + 1} is out of range (1-${total}).`);
    }
  }

  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(srcDoc, pageIndices);
  copied.forEach((p) => outDoc.addPage(p));
  return outDoc.save({ useObjectStreams: true });
}

export async function splitPdfChunks(
  bytes: Uint8Array,
  chunkSize: number,
  baseName = 'document'
): Promise<SplitChunkResult[]> {
  if (chunkSize < 1) {
    throw new Error('Chunk size must be at least 1 page.');
  }
  const srcDoc = await PDFDocument.load(bytes);
  const total = srcDoc.getPageCount();
  const results: SplitChunkResult[] = [];

  for (let start = 0; start < total; start += chunkSize) {
    const end = Math.min(start + chunkSize, total);
    const indices: number[] = [];
    for (let i = start; i < end; i++) {
      indices.push(i);
    }
    const chunkDoc = await PDFDocument.create();
    const copied = await chunkDoc.copyPages(srcDoc, indices);
    copied.forEach((p) => chunkDoc.addPage(p));
    const savedBytes = await chunkDoc.save({ useObjectStreams: true });

    const label = start + 1 === end ? `page-${start + 1}` : `pages-${start + 1}-${end}`;
    results.push({
      filename: `${baseName}-${label}.pdf`,
      pageRange: start + 1 === end ? `${start + 1}` : `${start + 1}-${end}`,
      pageCount: indices.length,
      bytes: savedBytes,
    });
  }

  return results;
}

export async function compressPdfLossless(bytes: Uint8Array): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(bytes);
  const optimizedDoc = await PDFDocument.create();
  const copied = await optimizedDoc.copyPages(srcDoc, srcDoc.getPageIndices());
  copied.forEach((p) => optimizedDoc.addPage(p));
  optimizedDoc.setProducer('PDFKit Pro');
  optimizedDoc.setCreator('PDFKit Pro');
  return optimizedDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
    updateFieldAppearances: false,
  });
}

function isPngBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  );
}

function isJpegBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export async function imagesToPdf(
  images: ImagePdfInput[],
  options: ImageToPdfOptions
): Promise<Uint8Array> {
  if (images.length === 0) {
    throw new Error('Add at least one image to convert to PDF.');
  }

  const pdfDoc = await PDFDocument.create();
  const A4: [number, number] = [595.28, 841.89];
  const LETTER: [number, number] = [612, 792];

  for (const imgInput of images) {
    let embedded;
    try {
      const treatAsPng = isPngBytes(imgInput.bytes) || (!isJpegBytes(imgInput.bytes) && imgInput.mimeType === 'image/png');
      embedded = treatAsPng
        ? await pdfDoc.embedPng(imgInput.bytes)
        : await pdfDoc.embedJpg(imgInput.bytes);
    } catch (err) {
      const reason = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unsupported image encoding';
      throw new Error(`Could not embed image into PDF: ${reason}`);
    }

    const imgW = embedded.width;
    const imgH = embedded.height;

    let pageW = imgW + options.marginPt * 2;
    let pageH = imgH + options.marginPt * 2;

    if (options.pageSize !== 'fit') {
      const base = options.pageSize === 'a4' ? A4 : LETTER;
      const isLandscape =
        options.orientation === 'landscape' ||
        (options.orientation === 'auto' && imgW > imgH);
      pageW = isLandscape ? base[1] : base[0];
      pageH = isLandscape ? base[0] : base[1];
    }

    const page = pdfDoc.addPage([pageW, pageH]);
    const availW = Math.max(pageW - options.marginPt * 2, 10);
    const availH = Math.max(pageH - options.marginPt * 2, 10);

    const scale = options.pageSize === 'fit'
      ? 1
      : Math.min(availW / imgW, availH / imgH);

    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const x = (pageW - drawW) / 2;
    const y = (pageH - drawH) / 2;

    page.drawImage(embedded, { x, y, width: drawW, height: drawH });
  }

  return pdfDoc.save({ useObjectStreams: true });
}

export async function transformPdfPages(
  bytes: Uint8Array,
  operations: PageTransformOperation[]
): Promise<Uint8Array> {
  if (operations.length === 0) {
    throw new Error('At least one page must remain in the exported PDF.');
  }
  const srcDoc = await PDFDocument.load(bytes);
  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(
    srcDoc,
    operations.map((op) => op.sourcePageIndex)
  );

  copied.forEach((page, idx) => {
    const currentAngle = page.getRotation().angle;
    const nextAngle = ((currentAngle + operations[idx].rotationDelta) % 360 + 360) % 360;
    page.setRotation(degrees(nextAngle));
    outDoc.addPage(page);
  });

  return outDoc.save({ useObjectStreams: true });
}

export async function watermarkPdf(
  bytes: Uint8Array,
  options: WatermarkOptions
): Promise<Uint8Array> {
  const text = options.text.trim();
  if (!text) {
    throw new Error('Watermark text cannot be empty.');
  }

  const pdfDoc = await PDFDocument.load(bytes);
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const color = hexToRgb(options.colorHex);
  const pages = pdfDoc.getPages();
  const targetSet = options.pageIndices ? new Set(options.pageIndices) : null;

  pages.forEach((page, idx) => {
    if (targetSet && !targetSet.has(idx)) return;
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(text, options.fontSize);

    if (options.position === 'tiled') {
      const cols = 3;
      const rows = 3;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = ((c + 0.5) / cols) * width;
          const cy = ((r + 0.5) / rows) * height;
          page.drawText(text, {
            x: cx - textWidth / 2,
            y: cy - options.fontSize / 3,
            size: options.fontSize,
            font,
            color,
            opacity: options.opacity,
            rotate: degrees(options.rotationDeg),
          });
        }
      }
    } else if (options.position === 'top-header') {
      page.drawText(text, {
        x: (width - textWidth) / 2,
        y: height - options.fontSize - 28,
        size: options.fontSize,
        font,
        color,
        opacity: options.opacity,
        rotate: degrees(0),
      });
    } else if (options.position === 'bottom-footer') {
      page.drawText(text, {
        x: (width - textWidth) / 2,
        y: 28,
        size: options.fontSize,
        font,
        color,
        opacity: options.opacity,
        rotate: degrees(0),
      });
    } else {
      const rad = (options.rotationDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const x = width / 2 - (textWidth / 2) * cos + (options.fontSize / 3) * sin;
      const y = height / 2 - (textWidth / 2) * sin - (options.fontSize / 3) * cos;
      page.drawText(text, {
        x,
        y,
        size: options.fontSize,
        font,
        color,
        opacity: options.opacity,
        rotate: degrees(options.rotationDeg),
      });
    }
  });

  return pdfDoc.save({ useObjectStreams: true });
}

export async function addPageNumbersToPdf(
  bytes: Uint8Array,
  options: PageNumberOptions
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(bytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const totalPages = pages.length;

  pages.forEach((page, index) => {
    if (options.skipFirstPage && index === 0) return;

    const displayNumber = options.startNumber + index;
    const totalDisplay = options.startNumber + totalPages - 1;
    let label = `${displayNumber}`;
    if (options.format === 'page-x') label = `Page ${displayNumber}`;
    else if (options.format === 'x-slash-n') label = `${displayNumber} / ${totalDisplay}`;
    else if (options.format === 'page-x-of-n') label = `Page ${displayNumber} of ${totalDisplay}`;

    const { width, height } = page.getSize();
    const labelWidth = font.widthOfTextAtSize(label, options.fontSize);

    let x = (width - labelWidth) / 2;
    let y = options.marginPt;

    if (options.position === 'bottom-left') {
      x = options.marginPt;
      y = options.marginPt;
    } else if (options.position === 'bottom-right') {
      x = width - labelWidth - options.marginPt;
      y = options.marginPt;
    } else if (options.position === 'top-center') {
      x = (width - labelWidth) / 2;
      y = height - options.marginPt - options.fontSize;
    } else if (options.position === 'top-right') {
      x = width - labelWidth - options.marginPt;
      y = height - options.marginPt - options.fontSize;
    }

    page.drawText(label, {
      x,
      y,
      size: options.fontSize,
      font,
      color: rgb(0.15, 0.18, 0.24),
    });
  });

  return pdfDoc.save({ useObjectStreams: true });
}

export async function createSamplePdf(
  title = 'PDFKit Pro — Sample Quarterly Report',
  pageCount = 4
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const regularFont = await doc.embedFont(StandardFonts.Helvetica);

  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();

    // Crisp editorial header bar
    page.drawRectangle({
      x: 48,
      y: height - 96,
      width: width - 96,
      height: 4,
      color: rgb(0.11, 0.31, 0.85),
    });

    page.drawText(title, {
      x: 48,
      y: height - 76,
      size: 18,
      font: boldFont,
      color: rgb(0.06, 0.09, 0.16),
    });

    page.drawText(`Section ${i + 1} of ${pageCount}  ·  Generated Locally in Browser`, {
      x: 48,
      y: height - 124,
      size: 11,
      font: regularFont,
      color: rgb(0.35, 0.4, 0.48),
    });

    const lines = [
      'This sample multi-page PDF document was generated directly in your browser using pdf-lib.',
      'Use it to evaluate merging, page splitting, compression, watermarking, rotation, and',
      'page numbering without uploading confidential documents from your device.',
    ];

    lines.forEach((line, lineIdx) => {
      page.drawText(line, {
        x: 48,
        y: height - 170 - lineIdx * 20,
        size: 11,
        font: regularFont,
        color: rgb(0.18, 0.22, 0.28),
      });
    });

    // Subtle metric summary block
    page.drawRectangle({
      x: 48,
      y: height - 340,
      width: width - 96,
      height: 110,
      borderColor: rgb(0.84, 0.86, 0.9),
      borderWidth: 1,
      color: rgb(0.97, 0.98, 0.99),
    });

    page.drawText(`Document Block 0${i + 1}`, {
      x: 68,
      y: height - 268,
      size: 13,
      font: boldFont,
      color: rgb(0.11, 0.31, 0.85),
    });

    page.drawText(
      `Page dimensions: 595 x 842 pt (A4 Portrait)  |  Page Index: ${i + 1}`,
      {
        x: 68,
        y: height - 296,
        size: 10.5,
        font: regularFont,
        color: rgb(0.32, 0.36, 0.42),
      }
    );
  }

  return doc.save({ useObjectStreams: true });
}
