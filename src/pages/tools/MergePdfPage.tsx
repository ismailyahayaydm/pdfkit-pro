import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FilePlus2,
  Loader2,
  Trash2,
} from 'lucide-react';
import { PdfDropzone } from '../../components/PdfDropzone';
import { ToolLayout } from '../../components/ToolLayout';
import { useStagedFiles } from '../../context/StagedFileContext';
import { getToolBySlug } from '../../data/tools';
import { formatBytes, sanitizeBaseFilename, triggerDownload } from '../../lib/formatters';
import { recordProcessingJob } from '../../lib/historyStore';
import { mergePdfs, parsePageRanges } from '../../lib/pdfEngine';
import { getPdfMetadata, renderPdfThumbnails } from '../../lib/pdfRenderer';

interface MergeItem {
  id: string;
  file: File;
  bytes: Uint8Array;
  pageCount: number;
  thumbnail?: string;
  rangeInput: string;
}

export function MergePdfPage({ navigate }: { navigate: (to: string) => void }) {
  const tool = getToolBySlug('merge')!;
  const { consumeStagedFiles } = useStagedFiles();

  const [items, setItems] = useState<MergeItem[]>([]);
  const [outputName, setOutputName] = useState('merged-document');
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    bytes: Uint8Array;
    filename: string;
    totalPages: number;
    inputBytes: number;
  } | null>(null);

  const addFiles = async (files: File[]) => {
    setError('');
    setResult(null);
    setLoadingFiles(true);
    try {
      const nextItems: MergeItem[] = [];
      for (const file of files) {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const meta = await getPdfMetadata(bytes);
        const thumbs = await renderPdfThumbnails(bytes.slice(), 160);
        nextItems.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          bytes,
          pageCount: meta.pageCount,
          thumbnail: thumbs[0],
          rangeInput: '',
        });
      }
      setItems((prev) => [...prev, ...nextItems]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not read one or more PDF files. Ensure they are valid, unencrypted PDFs.'
      );
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => {
    const staged = consumeStagedFiles();
    if (staged.length > 0) {
      void addFiles(staged);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setResult(null);
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    setResult(null);
  };

  const updateRange = (id: string, rangeInput: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, rangeInput } : item))
    );
    setResult(null);
  };

  const handleMerge = async () => {
    if (items.length < 2) {
      setError('Add at least two PDF files to merge them together.');
      return;
    }
    setError('');
    setProcessing(true);
    try {
      let totalPages = 0;
      const mergeInputs = items.map((item) => {
        if (item.rangeInput.trim()) {
          const indices = parsePageRanges(item.rangeInput, item.pageCount);
          totalPages += indices.length;
          return { bytes: item.bytes, pageIndices: indices };
        }
        totalPages += item.pageCount;
        return { bytes: item.bytes };
      });

      const mergedBytes = await mergePdfs(mergeInputs);
      const safeName = `${sanitizeBaseFilename(outputName, 'merged-document')}.pdf`;
      const inputBytes = items.reduce((sum, i) => sum + i.file.size, 0);

      recordProcessingJob({
        toolSlug: tool.slug,
        toolName: tool.name,
        inputFilename: `${items.length} PDF files`,
        outputFilename: safeName,
        inputBytes,
        outputBytes: mergedBytes.byteLength,
        pagesProcessed: totalPages,
      });

      setResult({ bytes: mergedBytes, filename: safeName, totalPages, inputBytes });
      triggerDownload(mergedBytes, safeName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge PDF documents.');
    } finally {
      setProcessing(false);
    }
  };

  const totalSelectedInputBytes = items.reduce((sum, i) => sum + i.file.size, 0);
  const totalSourcePages = items.reduce((sum, i) => sum + i.pageCount, 0);

  return (
    <ToolLayout tool={tool} navigate={navigate}>
      {items.length === 0 ? (
        <PdfDropzone
          multiple
          title="Drop PDF files to merge"
          subtitle="Select 2 or more PDFs. Reorder them freely and optionally specify page ranges per file."
          buttonLabel={loadingFiles ? 'Loading PDFs...' : 'Select PDF Files'}
          onFilesSelected={addFiles}
          sampleTitle="PDFKit Pro — Sample Merge Document"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Document Queue */}
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4">
              <div className="text-sm text-zinc-700">
                <span className="font-mono font-semibold text-zinc-950 tabular-nums">{items.length}</span> files queued
                <span className="mx-2 text-zinc-300">·</span>
                <span className="font-mono font-semibold text-zinc-950 tabular-nums">{totalSourcePages}</span> total pages
                <span className="mx-2 text-zinc-300">·</span>
                <span className="font-mono text-zinc-600 tabular-nums">{formatBytes(totalSelectedInputBytes)}</span>
              </div>

              <label className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 cursor-pointer">
                <FilePlus2 className="h-4 w-4 text-blue-700" />
                Add More PDFs
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  multiple
                  onChange={(e) => {
                    if (e.target.files) void addFiles(Array.from(e.target.files));
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>

            {loadingFiles && (
              <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
                <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
                Rendering document previews...
              </div>
            )}

            <div className="space-y-3">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 flex items-center justify-center">
                      {item.thumbnail ? (
                        <img
                          src={item.thumbnail}
                          alt={`First page of ${item.file.name}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="font-mono text-xs text-zinc-400">PDF</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                          #{idx + 1}
                        </span>
                        <p className="truncate font-display text-sm font-semibold text-zinc-950">
                          {item.file.name}
                        </p>
                      </div>
                      <p className="mt-1 font-mono text-xs text-zinc-500 tabular-nums">
                        {item.pageCount} {item.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(item.file.size)}
                      </p>

                      <div className="mt-2.5 flex items-center gap-2">
                        <label htmlFor={`range-${item.id}`} className="text-xs text-zinc-600 whitespace-nowrap">
                          Pages (optional):
                        </label>
                        <input
                          id={`range-${item.id}`}
                          type="text"
                          value={item.rangeInput}
                          onChange={(e) => updateRange(item.id, e.target.value)}
                          placeholder={`All (1-${item.pageCount})`}
                          className="h-8 w-36 rounded-md border border-zinc-200 px-2.5 font-mono text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-blue-700 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      aria-label="Move file up"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      aria-label="Move file down"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Merge Options Sidebar */}
          <aside className="lg:col-span-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-5">
              <div>
                <h2 className="font-display text-base font-semibold text-zinc-950">
                  Export Settings
                </h2>
                <p className="mt-1 text-xs text-zinc-600">
                  Files are combined sequentially from top to bottom.
                </p>
              </div>

              <div>
                <label htmlFor="merge-filename" className="block text-xs font-semibold text-zinc-800">
                  Output Filename
                </label>
                <div className="mt-1.5 flex items-center rounded-lg border border-zinc-200 bg-white focus-within:border-blue-700">
                  <input
                    id="merge-filename"
                    type="text"
                    value={outputName}
                    onChange={(e) => setOutputName(e.target.value)}
                    className="h-10 w-full rounded-l-lg px-3 text-sm text-zinc-950 focus:outline-none"
                  />
                  <span className="border-l border-zinc-200 bg-zinc-50 px-3 py-2.5 font-mono text-xs text-zinc-500">
                    .pdf
                  </span>
                </div>
              </div>

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={processing || items.length < 2}
                onClick={handleMerge}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Merging PDFs...
                  </>
                ) : (
                  `Merge ${items.length} PDFs`
                )}
              </button>

              {items.length === 1 && (
                <p className="text-xs text-amber-700">
                  Add at least one more PDF file to enable merging.
                </p>
              )}

              {result && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-3">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                    <div className="text-xs text-emerald-950">
                      <p className="font-semibold">Merge complete</p>
                      <p className="mt-0.5 font-mono tabular-nums text-emerald-800">
                        {result.totalPages} pages · {formatBytes(result.bytes.byteLength)}
                      </p>
                    </div>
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
                  setItems([]);
                  setResult(null);
                  setError('');
                }}
                className="w-full text-center text-xs font-medium text-zinc-500 hover:text-zinc-950 cursor-pointer"
              >
                Clear queue & start over
              </button>
            </div>
          </aside>
        </div>
      )}
    </ToolLayout>
  );
}
