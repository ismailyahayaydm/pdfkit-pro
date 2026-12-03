import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { CheckCircle2, Download, Loader2 } from 'lucide-react';
import { PdfDropzone } from '../../components/PdfDropzone';
import { ToolLayout } from '../../components/ToolLayout';
import { useStagedFiles } from '../../context/StagedFileContext';
import { getToolBySlug } from '../../data/tools';
import { formatBytes, sanitizeBaseFilename, triggerDownload } from '../../lib/formatters';
import { recordProcessingJob } from '../../lib/historyStore';
import { parsePageRanges, splitPdfChunks, splitPdfExtract } from '../../lib/pdfEngine';
import { getPdfMetadata, renderPdfThumbnails } from '../../lib/pdfRenderer';

type SplitMode = 'select' | 'range' | 'burst' | 'interval';

export function SplitPdfPage({ navigate }: { navigate: (to: string) => void }) {
  const tool = getToolBySlug('split')!;
  const { consumeStagedFiles } = useStagedFiles();

  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [loadingThumbs, setLoadingThumbs] = useState(false);

  const [mode, setMode] = useState<SplitMode>('select');
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [rangeText, setRangeText] = useState('1-2');
  const [intervalSize, setIntervalSize] = useState(1);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    data: Uint8Array | Blob;
    filename: string;
    mimeType: string;
    summary: string;
  } | null>(null);

  const loadPdf = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError('');
    setResult(null);
    setLoadingThumbs(true);
    try {
      const buf = new Uint8Array(await picked.arrayBuffer());
      const meta = await getPdfMetadata(buf);
      setFile(picked);
      setBytes(buf);
      setPageCount(meta.pageCount);
      setSelectedPages(meta.pageCount > 0 ? [0] : []);
      setRangeText(meta.pageCount > 1 ? `1-${Math.min(2, meta.pageCount)}` : '1');
      const thumbs = await renderPdfThumbnails(buf, 220);
      setThumbnails(thumbs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PDF.');
    } finally {
      setLoadingThumbs(false);
    }
  };

  useEffect(() => {
    const staged = consumeStagedFiles();
    if (staged.length > 0) {
      void loadPdf(staged);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const togglePage = (idx: number) => {
    setResult(null);
    setSelectedPages((prev) =>
      prev.includes(idx) ? prev.filter((p) => p !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const handleSplit = async () => {
    if (!bytes || !file) return;
    setError('');
    setProcessing(true);
    const baseName = sanitizeBaseFilename(file.name, 'document');

    try {
      if (mode === 'select' || mode === 'range') {
        const indices =
          mode === 'select'
            ? [...selectedPages].sort((a, b) => a - b)
            : parsePageRanges(rangeText, pageCount);

        if (indices.length === 0) {
          throw new Error('Select at least one page to extract.');
        }

        const outBytes = await splitPdfExtract(bytes, indices);
        const filename = `${baseName}-extracted.pdf`;

        recordProcessingJob({
          toolSlug: tool.slug,
          toolName: tool.name,
          inputFilename: file.name,
          outputFilename: filename,
          inputBytes: file.size,
          outputBytes: outBytes.byteLength,
          pagesProcessed: indices.length,
        });

        setResult({
          data: outBytes,
          filename,
          mimeType: 'application/pdf',
          summary: `Extracted ${indices.length} page${indices.length === 1 ? '' : 's'} · ${formatBytes(outBytes.byteLength)}`,
        });
        triggerDownload(outBytes, filename, 'application/pdf');
      } else {
        const chunk = mode === 'burst' ? 1 : Math.max(1, intervalSize);
        const chunks = await splitPdfChunks(bytes, chunk, baseName);
        const zip = new JSZip();
        chunks.forEach((c) => {
          zip.file(c.filename, c.bytes);
        });
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const filename = `${baseName}-split-pages.zip`;

        recordProcessingJob({
          toolSlug: tool.slug,
          toolName: tool.name,
          inputFilename: file.name,
          outputFilename: filename,
          inputBytes: file.size,
          outputBytes: zipBlob.size,
          pagesProcessed: pageCount,
        });

        setResult({
          data: zipBlob,
          filename,
          mimeType: 'application/zip',
          summary: `${chunks.length} PDF files bundled in ZIP · ${formatBytes(zipBlob.size)}`,
        });
        triggerDownload(zipBlob, filename, 'application/zip');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to split PDF.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolLayout tool={tool} navigate={navigate}>
      {!file ? (
        <PdfDropzone
          title="Drop a PDF to split or extract pages"
          subtitle="Click visual page thumbnails, extract a custom range, or burst every page into a ZIP archive."
          buttonLabel="Select PDF File"
          onFilesSelected={loadPdf}
          sampleTitle="PDFKit Pro — Sample Multi-Page Document"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Page Thumbnails Grid */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4">
              <div>
                <p className="font-display text-sm font-semibold text-zinc-950">{file.name}</p>
                <p className="font-mono text-xs text-zinc-500 tabular-nums">
                  {pageCount} pages · {formatBytes(file.size)}
                </p>
              </div>
              {mode === 'select' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPages(Array.from({ length: pageCount }, (_, i) => i))}
                    className="h-8 rounded-md border border-zinc-200 px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPages([])}
                    className="h-8 rounded-md border border-zinc-200 px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            {loadingThumbs ? (
              <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-600">
                <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
                Rendering page thumbnails...
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {thumbnails.map((src, idx) => {
                  const isSelected = mode === 'select' && selectedPages.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (mode !== 'select') setMode('select');
                        togglePage(idx);
                      }}
                      className={`group flex flex-col overflow-hidden rounded-xl border bg-white p-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-blue-700 ring-2 ring-blue-700/20'
                          : 'border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden rounded-lg bg-zinc-100">
                        <img
                          src={src}
                          alt={`Page ${idx + 1}`}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between px-1">
                        <span className="font-mono text-xs font-medium text-zinc-700 tabular-nums">
                          Page {idx + 1}
                        </span>
                        {isSelected && (
                          <span className="text-xs font-semibold text-blue-700">Selected</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Split Controls */}
          <aside className="lg:col-span-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-5">
              <h2 className="font-display text-base font-semibold text-zinc-950">
                Split Mode
              </h2>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'select', label: 'Click Pages' },
                    { id: 'range', label: 'Page Range' },
                    { id: 'burst', label: 'Every Page (ZIP)' },
                    { id: 'interval', label: 'Fixed Interval' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMode(item.id);
                      setResult(null);
                      setError('');
                    }}
                    className={`h-9 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      mode === item.id
                        ? 'border-blue-700 bg-blue-50 text-blue-800'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {mode === 'select' && (
                <p className="text-xs text-zinc-600">
                  Selected <span className="font-mono font-semibold text-zinc-950 tabular-nums">{selectedPages.length}</span> of {pageCount} pages. Click thumbnails on the left to toggle pages.
                </p>
              )}

              {mode === 'range' && (
                <div>
                  <label htmlFor="split-range" className="block text-xs font-semibold text-zinc-800">
                    Page Range Expression
                  </label>
                  <input
                    id="split-range"
                    type="text"
                    value={rangeText}
                    onChange={(e) => setRangeText(e.target.value)}
                    placeholder="e.g., 1-2, 4"
                    className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 px-3 font-mono text-sm text-zinc-950 focus:border-blue-700 focus:outline-none"
                  />
                  <p className="mt-1.5 text-xs text-zinc-500">
                    Use commas and hyphens (1-{pageCount}).
                  </p>
                </div>
              )}

              {mode === 'burst' && (
                <p className="text-xs leading-relaxed text-zinc-600">
                  Creates {pageCount} individual single-page PDF files and bundles them into a single ZIP download.
                </p>
              )}

              {mode === 'interval' && (
                <div>
                  <label htmlFor="split-interval" className="block text-xs font-semibold text-zinc-800">
                    Pages per PDF chunk
                  </label>
                  <input
                    id="split-interval"
                    type="number"
                    min={1}
                    max={Math.max(1, pageCount)}
                    value={intervalSize}
                    onChange={(e) => setIntervalSize(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 px-3 font-mono text-sm text-zinc-950 focus:border-blue-700 focus:outline-none"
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
                disabled={processing}
                onClick={handleSplit}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Splitting PDF...
                  </>
                ) : mode === 'burst' || mode === 'interval' ? (
                  'Split & Download ZIP'
                ) : (
                  'Extract Selected Pages'
                )}
              </button>

              {result && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-3">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                    <div className="text-xs text-emerald-950">
                      <p className="font-semibold">Split complete</p>
                      <p className="mt-0.5 font-mono tabular-nums text-emerald-800">
                        {result.summary}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerDownload(result.data, result.filename, result.mimeType)}
                    className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download {result.filename}
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setBytes(null);
                  setThumbnails([]);
                  setResult(null);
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
