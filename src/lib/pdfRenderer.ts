import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfMetadataInfo {
  pageCount: number;
  title: string;
}

export interface RenderedImagePage {
  pageNumber: number;
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
}

export async function getPdfMetadata(bytes: Uint8Array): Promise<PdfMetadataInfo> {
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
  const pdf = await loadingTask.promise;
  let title = '';
  try {
    const meta = await pdf.getMetadata();
    const info = meta?.info as Record<string, unknown> | undefined;
    if (info && typeof info.Title === 'string') {
      title = info.Title;
    }
  } catch {
    title = '';
  }
  const pageCount = pdf.numPages;
  await loadingTask.destroy();
  return { pageCount, title };
}

export async function renderPdfThumbnails(
  bytes: Uint8Array,
  targetWidth = 260,
  onProgress?: (done: number, total: number) => void
): Promise<string[]> {
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
  const pdf = await loadingTask.promise;
  const total = pdf.numPages;
  const urls: string[] = [];

  for (let pageNum = 1; pageNum <= total; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = targetWidth / baseViewport.width;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));

    await page.render({ canvas, viewport }).promise;
    urls.push(canvas.toDataURL('image/jpeg', 0.85));
    onProgress?.(pageNum, total);
  }

  await loadingTask.destroy();
  return urls;
}

export async function renderPdfPagesToImages(
  bytes: Uint8Array,
  options: {
    format: 'png' | 'jpeg';
    scale: number;
    quality: number;
    pageNumbers?: number[];
  },
  onProgress?: (done: number, total: number) => void
): Promise<RenderedImagePage[]> {
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
  const pdf = await loadingTask.promise;
  const pagesToRender =
    options.pageNumbers && options.pageNumbers.length > 0
      ? options.pageNumbers
      : Array.from({ length: pdf.numPages }, (_, idx) => idx + 1);

  const results: RenderedImagePage[] = [];
  const mime = options.format === 'png' ? 'image/png' : 'image/jpeg';

  for (let i = 0; i < pagesToRender.length; i++) {
    const pageNumber = pagesToRender[i];
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: options.scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));

    await page.render({ canvas, viewport }).promise;
    const dataUrl = canvas.toDataURL(mime, options.quality);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode rendered page image.'))),
        mime,
        options.quality
      );
    });

    results.push({
      pageNumber,
      blob,
      dataUrl,
      width: canvas.width,
      height: canvas.height,
    });
    onProgress?.(i + 1, pagesToRender.length);
  }

  await loadingTask.destroy();
  return results;
}

export async function compressPdfRaster(
  bytes: Uint8Array,
  options: { scale: number; jpegQuality: number },
  onProgress?: (done: number, total: number) => void
): Promise<Uint8Array> {
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
  const pdf = await loadingTask.promise;
  const total = pdf.numPages;
  const outDoc = await PDFDocument.create();

  for (let pageNum = 1; pageNum <= total; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    const renderViewport = page.getViewport({ scale: options.scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(renderViewport.width));
    canvas.height = Math.max(1, Math.floor(renderViewport.height));

    await page.render({ canvas, viewport: renderViewport }).promise;

    const jpgBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to rasterize page during compression.'))),
        'image/jpeg',
        options.jpegQuality
      );
    });
    const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
    const embedded = await outDoc.embedJpg(jpgBytes);

    const outPage = outDoc.addPage([baseViewport.width, baseViewport.height]);
    outPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: baseViewport.width,
      height: baseViewport.height,
    });

    onProgress?.(pageNum, total);
  }

  await loadingTask.destroy();
  return outDoc.save({ useObjectStreams: true });
}

export async function normalizeImageForPdf(file: File): Promise<{
  bytes: Uint8Array;
  mimeType: 'image/jpeg' | 'image/png';
  width: number;
  height: number;
  previewUrl: string;
}> {
  const rawBuffer = await file.arrayBuffer();
  const rawBytes = new Uint8Array(rawBuffer);
  const previewUrl = URL.createObjectURL(file);

  const dims = await new Promise<{ width: number; height: number; img: HTMLImageElement }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight, img });
    img.onerror = () => reject(new Error(`Unable to decode image "${file.name}".`));
    img.src = previewUrl;
  });

  const isJpeg =
    rawBytes.length >= 3 &&
    rawBytes[0] === 0xff &&
    rawBytes[1] === 0xd8 &&
    rawBytes[2] === 0xff;

  // Normalize through Canvas so EXIF orientation, mismatched MIME types, CMYK JPEGs,
  // and non-standard PNG chunks are always converted to clean pdf-lib compatible bytes.
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, dims.width);
  canvas.height = Math.max(1, dims.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  if (isJpeg) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(dims.img, 0, 0, canvas.width, canvas.height);

  const targetMime: 'image/jpeg' | 'image/png' = isJpeg ? 'image/jpeg' : 'image/png';
  const normalizedBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error(`Failed to normalize image "${file.name}".`))),
      targetMime,
      isJpeg ? 0.92 : undefined
    );
  });

  return {
    bytes: new Uint8Array(await normalizedBlob.arrayBuffer()),
    mimeType: targetMime,
    width: canvas.width,
    height: canvas.height,
    previewUrl,
  };
}
