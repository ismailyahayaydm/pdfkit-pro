import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Loader2 } from 'lucide-react';
import { PdfDropzone } from '../../components/PdfDropzone';
import { ToolLayout } from '../../components/ToolLayout';
import { useStagedFiles } from '../../context/StagedFileContext';
import { getToolBySlug } from '../../data/tools';
import { formatBytes, sanitizeBaseFilename, triggerDownload } from '../../lib/formatters';
import { recordProcessingJob } from '../../lib/historyStore';
import { compressPdfLossless } from '../../lib/pdfEngine';
import { compressPdfRaster, getPdfMetadata, renderPdfThumbnails } from '../../lib/pdfRenderer';

type CompressionPreset = 'lossless' | 'balanced' | 'maximum';

export function CompressPdfPage({ navigate }: { navigate: (to: string) => void }) {
  const tool = getToolBySlug('compress')!;
  const { consumeStagedFiles } = useStagedFiles();

  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [previewThumb, setPreviewThumb] = useState<string | null>(null);

  const [preset, setPreset] = useState<CompressionPreset>('balanced');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    bytes: Uint8Array;
    filename: string;
    originalBytes: number;
    compressedBytes: number;
    savedPct: number;
  } | null>(null);

  const loadFile = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError('');
    setResult(null);
    try {
      const buf = new Uint8Array(await picked.arrayBuffer());
      const meta = await getPdfMetadata(buf);
      const thumbs = await renderPdfThumbnails(buf, 280);
      setFile(picked);
      setBytes(buf);
      setPageCount(meta.pageCount);
      setPreviewThumb(thumbs[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF file.');
    }
  };

  useEffect(() => {
    const staged = consumeStagedFiles();
    if (staged.length > 0) {
      void loadFile(staged);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCompress = async () => {
    if (!bytes || !file) return;
    setError('');
    setProcessing(true);
    setProgress(null);

    try {
      let outBytes: Uint8Array;
      if (preset === 'lossless') {
        outBytes = await compressPdfLossless(bytes);
      } else if (preset === 'balanced') {
        outBytes = await compressPdfRaster(
          bytes,
          { scale: 1.5, jpegQuality: 0.72 },
          (done, total) => setProgress({ done, total })
        );
      } else {
        outBytes = await compressPdfRaster(
          bytes,
          { scale: 1.15, jpegQuality: 0.52 },
          (done, total) => setProgress({ done, total })
        );
      }

      // If raster compression ends up larger on a pure vector text PDF, fall back to lossless if lossless is smaller
      if (preset !== 'lossless' && outBytes.byteLength >= bytes.byteLength) {
        const losslessBytes = await compressPdfLossless(bytes);
        if (losslessBytes.byteLength < outBytes.byteLength) {
          outBytes = losslessBytes;
        }
      }

      const filename = `${sanitizeBaseFilename(file.name, 'document')}-compressed.pdf`;
      const savedPct = Math.round(((file.size - outBytes.byteLength) / file.size) * 100);

      recordProcessingJob({
        toolSlug: tool.slug,
        toolName: tool.name,
        inputFilename: file.name,
        outputFilename: filename,
        inputBytes: file.size,
        outputBytes: outBytes.byteLength,
        pagesProcessed: pageCount,
      });

      setResult({
        bytes: outBytes,
        filename,
        originalBytes: file.size,
        compressedBytes: outBytes.byteLength,
        savedPct,
      });
      triggerDownload(outBytes, filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Compression failed.');
    } finally {
      setProcessing(false);
      setProgress(null);
    }
  };

  return (
    <ToolLayout tool={tool} navigate={navigate}>
      {!file ? (
        <PdfDropzone
          title="Drop a PDF to compress"
          subtitle="Optimize document structure with pdf-lib or re-encode embedded scans and graphics locally."
          buttonLabel="Select PDF File"
          onFilesSelected={loadFile}
          sampleTitle="PDFKit Pro — Sample Report for Compression"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* File Summary & Preview */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-zinc-200 bg-white p-6">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                <div className="w-40 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 mx-auto sm:mx-0">
                  {previewThumb ? (
                    <img
                      src={previewThumb}
                      alt={`First page of ${file.name}`}
                      className="w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-52 items-center justify-center font-mono text-xs text-zinc-400">
                      PDF
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-zinc-500">Loaded Document</p>
                  <h2 className="mt-1 truncate font-display text-lg font-bold text-zinc-950">
                    {file.name}
                  </h2>

                  <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-zinc-100 pt-4">
                    <div>
                      <dt className="text-xs text-zinc-500">Original Size</dt>
                      <dd className="mt-1 font-mono text-lg font-bold text-zinc-950 tabular-nums">
                        {formatBytes(file.size)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-zinc-500">Total Pages</dt>
                      <dd className="mt-1 font-mono text-lg font-bold text-zinc-950 tabular-nums">
                        {pageCount}
                      </dd>
                    </div>
                  </dl>

                  {result && (
                    <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                          Compressed Output
                        </span>
                        <span className="font-mono text-xs font-bold text-emerald-800 tabular-nums">
                          {result.savedPct > 0 ? `${result.savedPct}% smaller` : 'Optimized'}
                        </span>
                      </div>
                      <p className="mt-2 font-mono text-sm font-semibold text-emerald-950 tabular-nums">
                        {formatBytes(result.originalBytes)} → {formatBytes(result.compressedBytes)}
                      </p>
                      <button
                        type="button"
                        onClick={() => triggerDownload(result.bytes, result.filename)}
                        className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download {result.filename}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Preset Selection */}
          <aside className="lg:col-span-5">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-5">
              <h2 className="font-display text-base font-semibold text-zinc-950">
                Compression Level
              </h2>

              <div className="space-y-2.5">
                {(
                  [
                    {
                      id: 'lossless',
                      title: 'Lossless Structural (pdf-lib)',
                      desc: 'Keeps 100% crisp vector text & fonts while repacking object streams.',
                    },
                    {
                      id: 'balanced',
                      title: 'Balanced Compression (Recommended)',
                      desc: 'Re-encodes pages at 150 DPI / 72% JPEG quality for strong size reduction.',
                    },
                    {
                      id: 'maximum',
                      title: 'Maximum Compression',
                      desc: 'Compact 110 DPI / 52% JPEG encoding ideal for heavy scanned PDFs.',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPreset(opt.id);
                      setResult(null);
                    }}
                    className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                      preset === opt.id
                        ? 'border-blue-700 bg-blue-50/70'
                        : 'border-zinc-200 bg-white hover:border-zinc-300'
                    }`}
                  >
                    <p className="font-display text-sm font-semibold text-zinc-950">
                      {opt.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-600">{opt.desc}</p>
                  </button>
                ))}
              </div>

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={processing}
                onClick={handleCompress}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {progress
                      ? `Compressing page ${progress.done} of ${progress.total}...`
                      : 'Optimizing PDF...'}
                  </>
                ) : (
                  'Compress PDF'
                )}
              </button>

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
