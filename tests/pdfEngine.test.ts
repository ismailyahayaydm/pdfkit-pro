import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { formatBytes, sanitizeBaseFilename } from '../src/lib/formatters';
import {
  addPageNumbersToPdf,
  compressPdfLossless,
  createSamplePdf,
  imagesToPdf,
  mergePdfs,
  parsePageRanges,
  splitPdfChunks,
  splitPdfExtract,
  transformPdfPages,
  watermarkPdf,
} from '../src/lib/pdfEngine';

// Valid 1x1 transparent PNG binary for testing imagesToPdf
const TINY_PNG_BYTES = Uint8Array.from(
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64'
  )
);

describe('PDFKit Pro — PDF Engine', () => {
  it('generates a valid multi-page sample PDF', async () => {
    const bytes = await createSamplePdf('Test Document', 4);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(4);
  });

  it('parses page range expressions and rejects out-of-bounds input', () => {
    expect(parsePageRanges('1-3, 5', 6)).toEqual([0, 1, 2, 4]);
    expect(parsePageRanges('3, 1-2, 2', 5)).toEqual([2, 0, 1]);
    expect(() => parsePageRanges('1-9', 4)).toThrow(/outside the document bounds/);
    expect(() => parsePageRanges('abc', 4)).toThrow(/Invalid page/);
  });

  it('merges multiple PDFs including optional page subsets', async () => {
    const pdfA = await createSamplePdf('Doc A', 3);
    const pdfB = await createSamplePdf('Doc B', 2);

    const merged = await mergePdfs([
      { bytes: pdfA, pageIndices: [0, 2] },
      { bytes: pdfB },
    ]);

    const mergedDoc = await PDFDocument.load(merged);
    expect(mergedDoc.getPageCount()).toBe(4);
  });

  it('extracts specific pages and splits into fixed chunks', async () => {
    const pdf = await createSamplePdf('Split Source', 5);

    const extracted = await splitPdfExtract(pdf, [1, 3, 4]);
    const extractedDoc = await PDFDocument.load(extracted);
    expect(extractedDoc.getPageCount()).toBe(3);

    const chunks = await splitPdfChunks(pdf, 2, 'invoice');
    expect(chunks.length).toBe(3);
    expect(chunks[0].pageCount).toBe(2);
    expect(chunks[0].filename).toBe('invoice-pages-1-2.pdf');
    expect(chunks[2].pageCount).toBe(1);
    expect(chunks[2].filename).toBe('invoice-page-5.pdf');
  });

  it('performs lossless structural compression while preserving all pages', async () => {
    const pdf = await createSamplePdf('Compress Source', 3);
    const compressed = await compressPdfLossless(pdf);
    const doc = await PDFDocument.load(compressed);
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getCreator()).toBe('PDFKit Pro');
  });

  it('converts PNG images into formatted A4 PDF pages', async () => {
    const out = await imagesToPdf(
      [
        { bytes: TINY_PNG_BYTES, mimeType: 'image/png' },
        { bytes: TINY_PNG_BYTES, mimeType: 'image/png' },
      ],
      { pageSize: 'a4', orientation: 'portrait', marginPt: 24 }
    );
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(2);
    const firstSize = doc.getPage(0).getSize();
    expect(Math.round(firstSize.width)).toBe(595);
    expect(Math.round(firstSize.height)).toBe(842);
  });

  it('auto-detects PNG magic bytes even if mimeType is mislabeled and throws proper Error on invalid image bytes', async () => {
    const out = await imagesToPdf(
      [{ bytes: TINY_PNG_BYTES, mimeType: 'image/jpeg' }],
      { pageSize: 'fit', orientation: 'auto', marginPt: 0 }
    );
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(1);

    await expect(
      imagesToPdf(
        [{ bytes: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]), mimeType: 'image/png' }],
        { pageSize: 'a4', orientation: 'portrait', marginPt: 12 }
      )
    ).rejects.toThrow(/Could not embed image into PDF/);
  });

  it('rotates, reorders, and removes pages accurately', async () => {
    const pdf = await createSamplePdf('Rotate Source', 4);
    const transformed = await transformPdfPages(pdf, [
      { sourcePageIndex: 3, rotationDelta: 90 },
      { sourcePageIndex: 0, rotationDelta: 180 },
    ]);
    const doc = await PDFDocument.load(transformed);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getPage(0).getRotation().angle).toBe(90);
    expect(doc.getPage(1).getRotation().angle).toBe(180);
  });

  it('applies vector watermarks and page numbers without corrupting pages', async () => {
    const pdf = await createSamplePdf('Stamp Source', 3);

    const watermarked = await watermarkPdf(pdf, {
      text: 'CONFIDENTIAL',
      fontSize: 40,
      opacity: 0.3,
      rotationDeg: -45,
      colorHex: '#DC2626',
      position: 'tiled',
    });
    const wmDoc = await PDFDocument.load(watermarked);
    expect(wmDoc.getPageCount()).toBe(3);

    const numbered = await addPageNumbersToPdf(watermarked, {
      format: 'page-x-of-n',
      position: 'bottom-center',
      startNumber: 1,
      fontSize: 11,
      marginPt: 24,
      skipFirstPage: true,
    });
    const finalDoc = await PDFDocument.load(numbered);
    expect(finalDoc.getPageCount()).toBe(3);
  });
});

describe('Formatters', () => {
  it('formats byte sizes and sanitizes filenames', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(sanitizeBaseFilename('My Report (2026).pdf')).toBe('My-Report-2026');
  });
});
