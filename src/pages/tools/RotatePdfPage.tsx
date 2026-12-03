import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Loader2,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { PdfDropzone } from '../../components/PdfDropzone';
import { ToolLayout } from '../../components/ToolLayout';
import { useStagedFiles } from '../../context/StagedFileContext';
import { getToolBySlug } from '../../data/tools';
import { formatBytes, sanitizeBaseFilename, triggerDownload } from '../../lib/formatters';
import { recordProcessingJob } from '../../lib/historyStore';
import { transformPdfPages } from '../../lib/pdfEngine';
import { renderPdfThumbnails } from '../../lib/pdfRenderer';

interface EditablePageCard {
  id: string;
  sourcePageIndex: number;
  rotationDelta: number;
  thumbnail: string;
}

export function RotatePdfPage({ navigate }: { navigate: (to: string) => void }) {
  const tool = getToolBySlug('rotate')!;
  const { consumeStagedFiles } = useStagedFiles();

  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState<EditablePageCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ bytes: Uint8Array; filename: string } | null>(null);

  const loadPdf = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const buf = new Uint8Array(await picked.arrayBuffer());
      const thumbs = await renderPdfThumbnails(buf, 220);
      setFile(picked);
      setBytes(buf);
      setPages(
        thumbs.map((thumbnail, idx) => ({
          id: `page-${idx}`,
          sourcePageIndex: idx,
          rotationDelta: 0,
          thumbnail,
        }))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PDF.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const staged = consumeStagedFiles();
    if (staged.length > 0) {
      void loadPdf(staged);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rotateOne = (id: string, delta: number) => {
    setResult(null);
    setPages((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, rotationDelta: (p.rotationDelta + delta + 360) % 360 } : p
      )
    );
  };

  const rotateAll = (delta: number) => {
    setResult(null);
    setPages((prev) =>
      prev.map((p) => ({
        ...p,
        rotationDelta: (p.rotationDelta + delta + 360) % 360,
      }))
    );
  };

  const movePage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= pages.length) return;
    setResult(null);
    setPages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const deletePage = (id: string) => {
    if (pages.length <= 1) {
      setError('A PDF must keep at least one page.');
      return;
    }
    setError('');
    setResult(null);
    setPages((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSave = async () => {
    if (!bytes || !file || pages.length === 0) return;
    setError('');
    setProcessing(true);
    try {
      const outBytes = await transformPdfPages(
        bytes,
        pages.map((p) => ({
          sourcePageIndex: p.sourcePageIndex,
          rotationDelta: p.rotationDelta,
        }))
      );
      const filename = `${sanitizeBaseFilename(file.name, 'document')}-edited.pdf`;

      recordProcessingJob({
        toolSlug: tool.slug,
        toolName: tool.name,
        inputFilename: file.name,
        outputFilename: filename,
        inputBytes: file.size,
        outputBytes: outBytes.byteLength,
        pagesProcessed: pages.length,
      });

      setResult({ bytes: outBytes, filename });
      triggerDownload(outBytes, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save PDF changes.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolLayout tool={tool} navigate={navigate}>
      {!file ? (
        <PdfDropzone
          title="Drop a PDF to rotate, reorder, or delete pages"
          subtitle="Inspect visual page thumbnails, adjust orientation by 90° steps, rearrange order, and export."
          buttonLabel={loading ? 'Loading PDF...' : 'Select PDF File'}
          onFilesSelected={loadPdf}
          sampleTitle="PDFKit Pro — Sample Page Matrix Document"
        />
      ) : (
        <div className="space-y-6">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4">
            <div>
              <p className="font-display text-sm font-semibold text-zinc-950">{file.name}</p>
              <p className="font-mono text-xs text-zinc-500 tabular-nums">
                {pages.length} active pages · {formatBytes(file.size)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => rotateAll(-90)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Rotate All Left
              </button>
              <button
                type="button"
                onClick={() => rotateAll(90)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Rotate All Right
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleSave}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Export Updated PDF'
                )}
              </button>
            </div>
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          {result && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-950">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                Saved {result.filename} ({formatBytes(result.bytes.byteLength)})
              </div>
              <button
                type="button"
                onClick={() => triggerDownload(result.bytes, result.filename)}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download Again
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-600">
              <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
              Rendering page thumbnails...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {pages.map((page, idx) => (
                <div
                  key={page.id}
                  className="flex flex-col rounded-xl border border-zinc-200 bg-white p-3"
                >
                  <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg bg-zinc-100 p-2">
                    <img
                      src={page.thumbnail}
                      alt={`Page ${page.sourcePageIndex + 1}`}
                      style={{ transform: `rotate(${page.rotationDelta}deg)` }}
                      className="max-h-full max-w-full object-contain transition-transform duration-150"
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                      Pos {idx + 1} (Orig #{page.sourcePageIndex + 1})
                    </span>
                    <span className="font-mono text-zinc-500 tabular-nums">
                      {page.rotationDelta}°
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-zinc-100 pt-2.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => movePage(idx, -1)}
                        aria-label="Move page earlier"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === pages.length - 1}
                        onClick={() => movePage(idx, 1)}
                        aria-label="Move page later"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => rotateOne(page.id, -90)}
                        aria-label="Rotate page left"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => rotateOne(page.id, 90)}
                        aria-label="Rotate page right"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePage(page.id)}
                        aria-label="Remove page"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setBytes(null);
                setPages([]);
                setResult(null);
              }}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-950 cursor-pointer"
            >
              Choose another PDF
            </button>
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
