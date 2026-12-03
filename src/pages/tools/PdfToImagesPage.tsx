import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, Loader2 } from 'lucide-react';
import { PdfDropzone } from '../../components/PdfDropzone';
import { ToolLayout } from '../../components/ToolLayout';
import { useStagedFiles } from '../../context/StagedFileContext';
import { getToolBySlug } from '../../data/tools';
import { formatBytes, sanitizeBaseFilename, triggerDownload } from '../../lib/formatters';
import { recordProcessingJob } from '../../lib/historyStore';
import { getPdfMetadata, RenderedImagePage, renderPdfPagesToImages } from '../../lib/pdfRenderer';

export function PdfToImagesPage({ navigate }: { navigate: (to: string) => void }) {
  const tool = getToolBySlug('pdf-to-images')!;
  const { consumeStagedFiles } = useStagedFiles();

  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);

  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [scale, setScale] = useState<number>(2);
  const [quality, setQuality] = useState<number>(0.9);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [renderedImages, setRenderedImages] = useState<RenderedImagePage[]>([]);
  const [error, setError] = useState('');

  const loadFile = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError('');
    setRenderedImages([]);
    try {
      const buf = new Uint8Array(await picked.arrayBuffer());
      const meta = await getPdfMetadata(buf);
      setFile(picked);
      setBytes(buf);
      setPageCount(meta.pageCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PDF.');
    }
  };

  useEffect(() => {
    const staged = consumeStagedFiles();
    if (staged.length > 0) {
      void loadFile(staged);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRenderAll = async () => {
    if (!bytes || !file) return;
    setError('');
    setRendering(true);
    setProgress(null);

    try {
      const pages = await renderPdfPagesToImages(
        bytes,
        { format, scale, quality },
        (done, total) => setProgress({ done, total })
      );
      setRenderedImages(pages);
      const totalOutBytes = pages.reduce((sum, p) => sum + p.blob.size, 0);

      recordProcessingJob({
        toolSlug: tool.slug,
        toolName: tool.name,
        inputFilename: file.name,
        outputFilename: `${sanitizeBaseFilename(file.name)}-${format.toUpperCase()}-pages`,
        inputBytes: file.size,
        outputBytes: totalOutBytes,
        pagesProcessed: pages.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert PDF pages to images.');
    } finally {
      setRendering(false);
      setProgress(null);
    }
  };

  const handleDownloadZip = async () => {
    if (!file || renderedImages.length === 0) return;
    const base = sanitizeBaseFilename(file.name, 'document');
    const ext = format === 'png' ? 'png' : 'jpg';
    const zip = new JSZip();
    renderedImages.forEach((img) => {
      zip.file(`${base}-page-${img.pageNumber}.${ext}`, img.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(zipBlob, `${base}-images.zip`, 'application/zip');
  };

  return (
    <ToolLayout tool={tool} navigate={navigate}>
      {!file ? (
        <PdfDropzone
          title="Drop a PDF to export as PNG or JPG images"
          subtitle="Render crisp high-DPI images of every page directly in your browser using pdfjs-dist."
          buttonLabel="Select PDF File"
          onFilesSelected={loadFile}
          sampleTitle="PDFKit Pro — Sample Document for Image Export"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Output Gallery */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4">
              <div>
                <p className="font-display text-sm font-semibold text-zinc-950">{file.name}</p>
                <p className="font-mono text-xs text-zinc-500 tabular-nums">
                  {pageCount} pages · {formatBytes(file.size)}
                </p>
              </div>
              {renderedImages.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  <Archive className="h-3.5 w-3.5" />
                  Download All as ZIP
                </button>
              )}
            </div>

            {renderedImages.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
                <p className="font-display text-base font-semibold text-zinc-950">
                  Ready to render {pageCount} page{pageCount === 1 ? '' : 's'}
                </p>
                <p className="mt-1.5 text-sm text-zinc-600">
                  Choose PNG or JPG and resolution scale on the right, then click Render Pages.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {renderedImages.map((img) => {
                  const ext = format === 'png' ? 'png' : 'jpg';
                  const filename = `${sanitizeBaseFilename(file.name)}-page-${img.pageNumber}.${ext}`;
                  return (
                    <div
                      key={img.pageNumber}
                      className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white p-3"
                    >
                      <div className="aspect-[3/4] overflow-hidden rounded-lg border border-zinc-100 bg-zinc-50">
                        <img
                          src={img.dataUrl}
                          alt={`Rendered page ${img.pageNumber}`}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-mono font-semibold text-zinc-950 tabular-nums">
                            Page {img.pageNumber}
                          </p>
                          <p className="font-mono text-zinc-500 tabular-nums">
                            {img.width}×{img.height} · {formatBytes(img.blob.size)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => triggerDownload(img.blob, filename, img.blob.type)}
                          aria-label={`Download page ${img.pageNumber}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:border-blue-700 hover:text-blue-700 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Export Controls */}
          <aside className="lg:col-span-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-5">
              <h2 className="font-display text-base font-semibold text-zinc-950">
                Image Export Settings
              </h2>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">Format</label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(['png', 'jpeg'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormat(fmt)}
                      className={`h-9 rounded-lg border text-xs font-semibold uppercase cursor-pointer ${
                        format === fmt
                          ? 'border-blue-700 bg-blue-50 text-blue-800'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {fmt === 'jpeg' ? 'JPG' : 'PNG'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">Resolution Scale</label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[
                    { val: 1, label: '1x Web' },
                    { val: 2, label: '2x Crisp' },
                    { val: 3, label: '3x Print' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setScale(opt.val)}
                      className={`h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                        scale === opt.val
                          ? 'border-blue-700 bg-blue-50 text-blue-800'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {format === 'jpeg' && (
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-zinc-800">
                    <span>JPG Quality</span>
                    <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={1}
                    step={0.05}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="mt-2 w-full accent-blue-700"
                  />
                </div>
              )}

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={rendering}
                onClick={handleRenderAll}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {rendering ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {progress
                      ? `Rendering ${progress.done}/${progress.total}...`
                      : 'Rendering pages...'}
                  </>
                ) : (
                  `Render ${pageCount} Pages`
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setBytes(null);
                  setRenderedImages([]);
                }}
                className="w-full text-center text-xs font-medium text-zinc-500 hover:text-zinc-950 cursor-pointer"
              >
                Choose another PDF
              </button>
            </div>
          </aside>
        </div>
      )}
    </ToolLayout>
  );
}
