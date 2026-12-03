import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Loader2 } from 'lucide-react';
import { PdfDropzone } from '../../components/PdfDropzone';
import { ToolLayout } from '../../components/ToolLayout';
import { useStagedFiles } from '../../context/StagedFileContext';
import { getToolBySlug } from '../../data/tools';
import { formatBytes, sanitizeBaseFilename, triggerDownload } from '../../lib/formatters';
import { recordProcessingJob } from '../../lib/historyStore';
import {
  addPageNumbersToPdf,
  PageNumberFormat,
  PageNumberPosition,
} from '../../lib/pdfEngine';
import { getPdfMetadata, renderPdfThumbnails } from '../../lib/pdfRenderer';

export function PageNumbersPdfPage({ navigate }: { navigate: (to: string) => void }) {
  const tool = getToolBySlug('page-numbers')!;
  const { consumeStagedFiles } = useStagedFiles();

  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [previewThumb, setPreviewThumb] = useState<string | null>(null);

  const [format, setFormat] = useState<PageNumberFormat>('page-x-of-n');
  const [position, setPosition] = useState<PageNumberPosition>('bottom-center');
  const [startNumber, setStartNumber] = useState(1);
  const [fontSize, setFontSize] = useState(11);
  const [marginPt, setMarginPt] = useState(24);
  const [skipFirstPage, setSkipFirstPage] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ bytes: Uint8Array; filename: string } | null>(null);

  const loadPdf = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError('');
    setResult(null);
    try {
      const buf = new Uint8Array(await picked.arrayBuffer());
      const meta = await getPdfMetadata(buf);
      const thumbs = await renderPdfThumbnails(buf, 340);
      setFile(picked);
      setBytes(buf);
      setPageCount(meta.pageCount);
      setPreviewThumb(thumbs[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PDF.');
    }
  };

  useEffect(() => {
    const staged = consumeStagedFiles();
    if (staged.length > 0) {
      void loadPdf(staged);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const previewLabel = (() => {
    const first = startNumber;
    const total = startNumber + Math.max(0, pageCount - 1);
    if (format === 'numeric') return `${first}`;
    if (format === 'page-x') return `Page ${first}`;
    if (format === 'x-slash-n') return `${first} / ${total}`;
    return `Page ${first} of ${total}`;
  })();

  const handleApplyNumbers = async () => {
    if (!bytes || !file) return;
    setError('');
    setProcessing(true);
    try {
      const outBytes = await addPageNumbersToPdf(bytes, {
        format,
        position,
        startNumber,
        fontSize,
        marginPt,
        skipFirstPage,
      });
      const filename = `${sanitizeBaseFilename(file.name, 'document')}-numbered.pdf`;

      recordProcessingJob({
        toolSlug: tool.slug,
        toolName: tool.name,
        inputFilename: file.name,
        outputFilename: filename,
        inputBytes: file.size,
        outputBytes: outBytes.byteLength,
        pagesProcessed: pageCount,
      });

      setResult({ bytes: outBytes, filename });
      triggerDownload(outBytes, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add page numbers.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolLayout tool={tool} navigate={navigate}>
      {!file ? (
        <PdfDropzone
          title="Drop a PDF to insert page numbers"
          subtitle="Configure numbering style, starting number, margin, and skip-cover options with live placement preview."
          buttonLabel="Select PDF File"
          onFilesSelected={loadPdf}
          sampleTitle="PDFKit Pro — Sample Multi-Page Manuscript"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Live Placement Preview */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3 mb-4">
                <div>
                  <p className="font-display text-sm font-semibold text-zinc-950">{file.name}</p>
                  <p className="font-mono text-xs text-zinc-500 tabular-nums">
                    {pageCount} pages · {formatBytes(file.size)}
                  </p>
                </div>
                <span className="text-xs text-zinc-500">Page 1 Placement Preview</span>
              </div>

              <div className="relative mx-auto max-w-md overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
                {previewThumb ? (
                  <img
                    src={previewThumb}
                    alt="First page preview"
                    className="block w-full object-contain"
                  />
                ) : (
                  <div className="flex h-96 items-center justify-center font-mono text-xs text-zinc-400">
                    Rendering preview...
                  </div>
                )}

                {!skipFirstPage && (
                  <div
                    className={`pointer-events-none absolute inset-x-6 flex ${
                      position.startsWith('top') ? 'top-3' : 'bottom-3'
                    } ${
                      position.endsWith('left')
                        ? 'justify-start'
                        : position.endsWith('right')
                        ? 'justify-end'
                        : 'justify-center'
                    }`}
                  >
                    <span className="rounded bg-white/90 px-2 py-0.5 font-mono text-xs font-medium text-zinc-900 shadow-xs">
                      {previewLabel}
                    </span>
                  </div>
                )}

                {skipFirstPage && (
                  <div className="pointer-events-none absolute inset-x-4 bottom-3 flex justify-center">
                    <span className="rounded bg-zinc-900/80 px-2.5 py-1 text-xs text-white">
                      Cover page skipped — numbering starts on Page 2
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Configuration Controls */}
          <aside className="lg:col-span-5">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-5">
              <h2 className="font-display text-base font-semibold text-zinc-950">
                Numbering Options
              </h2>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">Format</label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'numeric', label: '1, 2, 3' },
                      { id: 'page-x', label: 'Page 1' },
                      { id: 'x-slash-n', label: '1 / N' },
                      { id: 'page-x-of-n', label: 'Page 1 of N' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setFormat(opt.id);
                        setResult(null);
                      }}
                      className={`h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                        format === opt.id
                          ? 'border-blue-700 bg-blue-50 text-blue-800'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="pn-position" className="block text-xs font-semibold text-zinc-800">
                  Position
                </label>
                <select
                  id="pn-position"
                  value={position}
                  onChange={(e) => {
                    setPosition(e.target.value as PageNumberPosition);
                    setResult(null);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 focus:border-blue-700 focus:outline-none"
                >
                  <option value="bottom-center">Bottom Center</option>
                  <option value="bottom-right">Bottom Right</option>
                  <option value="bottom-left">Bottom Left</option>
                  <option value="top-center">Top Center</option>
                  <option value="top-right">Top Right</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pn-start" className="block text-xs font-semibold text-zinc-800">
                    Start Number
                  </label>
                  <input
                    id="pn-start"
                    type="number"
                    min={1}
                    value={startNumber}
                    onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 px-3 font-mono text-sm text-zinc-950 focus:border-blue-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="pn-size" className="block text-xs font-semibold text-zinc-800">
                    Font Size (pt)
                  </label>
                  <input
                    id="pn-size"
                    type="number"
                    min={8}
                    max={24}
                    value={fontSize}
                    onChange={(e) => setFontSize(Math.min(24, Math.max(8, Number(e.target.value) || 11)))}
                    className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 px-3 font-mono text-sm text-zinc-950 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-zinc-800">
                  <span>Edge Margin</span>
                  <span className="font-mono tabular-nums">{marginPt} pt</span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={60}
                  step={4}
                  value={marginPt}
                  onChange={(e) => setMarginPt(Number(e.target.value))}
                  className="mt-2 w-full accent-blue-700"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipFirstPage}
                  onChange={(e) => setSkipFirstPage(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 accent-blue-700"
                />
                Skip numbering on cover page (Page 1)
              </label>

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={processing}
                onClick={handleApplyNumbers}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Stamping Page Numbers...
                  </>
                ) : (
                  'Add Page Numbers & Download'
                )}
              </button>

              {result && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    Numbered PDF ready ({formatBytes(result.bytes.byteLength)})
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerDownload(result.bytes, result.filename)}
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
