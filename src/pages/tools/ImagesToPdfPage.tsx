import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  Trash2,
} from 'lucide-react';
import { PdfDropzone } from '../../components/PdfDropzone';
import { ToolLayout } from '../../components/ToolLayout';
import { getToolBySlug } from '../../data/tools';
import { formatBytes, getErrorMessage, sanitizeBaseFilename, triggerDownload } from '../../lib/formatters';
import { recordProcessingJob } from '../../lib/historyStore';
import { imagesToPdf } from '../../lib/pdfEngine';
import { normalizeImageForPdf } from '../../lib/pdfRenderer';

interface StagedImageItem {
  id: string;
  file: File;
  bytes: Uint8Array;
  mimeType: 'image/jpeg' | 'image/png';
  width: number;
  height: number;
  previewUrl: string;
}

export function ImagesToPdfPage({ navigate }: { navigate: (to: string) => void }) {
  const tool = getToolBySlug('images-to-pdf')!;

  const [images, setImages] = useState<StagedImageItem[]>([]);
  const [pageSize, setPageSize] = useState<'fit' | 'a4' | 'letter'>('a4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [marginPt, setMarginPt] = useState<number>(24);
  const [outputName, setOutputName] = useState('converted-images');

  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ bytes: Uint8Array; filename: string } | null>(null);

  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const addImageFiles = async (files: File[]) => {
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const next: StagedImageItem[] = [];
      for (const file of files) {
        const normalized = await normalizeImageForPdf(file);
        previewUrlsRef.current.push(normalized.previewUrl);
        next.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          ...normalized,
        });
      }
      setImages((prev) => [...prev, ...next]);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load image.'));
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSampleImage = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(48, 48, canvas.width - 96, 12);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('PDFKit Pro — Sample Image Asset', 48, 125);
    ctx.fillStyle = '#475569';
    ctx.font = '22px sans-serif';
    ctx.fillText('960 × 640 PNG generated locally for Images to PDF testing.', 48, 175);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 220, canvas.width - 96, 350);

    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) return;
    const sampleFile = new File([blob], 'sample-slide.png', { type: 'image/png' });
    await addImageFiles([sampleFile]);
  };

  const moveImage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setResult(null);
  };

  const removeImage = (id: string) => {
    setImages((prev) => {
      const removed = prev.find((i) => i.id === id);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
    setResult(null);
  };

  const handleBuildPdf = async () => {
    if (images.length === 0) return;
    setError('');
    setProcessing(true);
    try {
      const pdfBytes = await imagesToPdf(
        images.map((img) => ({ bytes: img.bytes, mimeType: img.mimeType })),
        { pageSize, orientation, marginPt }
      );
      const filename = `${sanitizeBaseFilename(outputName, 'converted-images')}.pdf`;
      const inputBytes = images.reduce((sum, img) => sum + img.file.size, 0);

      recordProcessingJob({
        toolSlug: tool.slug,
        toolName: tool.name,
        inputFilename: `${images.length} image${images.length === 1 ? '' : 's'}`,
        outputFilename: filename,
        inputBytes,
        outputBytes: pdfBytes.byteLength,
        pagesProcessed: images.length,
      });

      setResult({ bytes: pdfBytes, filename });
      triggerDownload(pdfBytes, filename);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create PDF from images.'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolLayout tool={tool} navigate={navigate}>
      {images.length === 0 ? (
        <div className="space-y-4">
          <PdfDropzone
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            multiple
            allowSamplePdf={false}
            title="Drop JPG, PNG, or WebP images here"
            subtitle="Arrange multiple photos or scans and export a formatted multi-page PDF document."
            buttonLabel={loading ? 'Loading Images...' : 'Select Images'}
            onFilesSelected={addImageFiles}
          />
          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleLoadSampleImage}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <ImagePlus className="h-4 w-4 text-zinc-500" />
              Load Sample PNG Image
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4">
              <p className="text-sm text-zinc-700">
                <span className="font-mono font-semibold text-zinc-950 tabular-nums">{images.length}</span> image{images.length === 1 ? '' : 's'} ready
              </p>

              <label className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 cursor-pointer">
                <ImagePlus className="h-4 w-4 text-blue-700" />
                Add More Images
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  multiple
                  onChange={(e) => {
                    if (e.target.files) void addImageFiles(Array.from(e.target.files));
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-3">
              {images.map((img, idx) => (
                <div
                  key={img.id}
                  className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <img
                      src={img.previewUrl}
                      alt={img.file.name}
                      className="h-16 w-20 shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-zinc-950">
                        {idx + 1}. {img.file.name}
                      </p>
                      <p className="mt-1 font-mono text-xs text-zinc-500 tabular-nums">
                        {img.width}×{img.height} px · {formatBytes(img.file.size)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveImage(idx, -1)}
                      aria-label="Move image up"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => moveImage(idx, 1)}
                      aria-label="Move image down"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      aria-label={`Remove ${img.file.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-5">
              <h2 className="font-display text-base font-semibold text-zinc-950">
                Page Layout Settings
              </h2>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">Page Size</label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'fit', label: 'Fit Image' },
                      { id: 'a4', label: 'A4' },
                      { id: 'letter', label: 'Letter' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPageSize(opt.id)}
                      className={`h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                        pageSize === opt.id
                          ? 'border-blue-700 bg-blue-50 text-blue-800'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {pageSize !== 'fit' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-800">Orientation</label>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'portrait', label: 'Portrait' },
                        { id: 'landscape', label: 'Landscape' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOrientation(opt.id)}
                        className={`h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                          orientation === opt.id
                            ? 'border-blue-700 bg-blue-50 text-blue-800'
                            : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-800">Margin</label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[
                    { val: 0, label: 'None' },
                    { val: 24, label: 'Small' },
                    { val: 48, label: 'Wide' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setMarginPt(opt.val)}
                      className={`h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                        marginPt === opt.val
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
                <label htmlFor="img-pdf-name" className="block text-xs font-semibold text-zinc-800">
                  Output Filename
                </label>
                <div className="mt-1.5 flex items-center rounded-lg border border-zinc-200 focus-within:border-blue-700">
                  <input
                    id="img-pdf-name"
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
                disabled={processing}
                onClick={handleBuildPdf}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Building PDF...
                  </>
                ) : (
                  `Create PDF (${images.length} Page${images.length === 1 ? '' : 's'})`
                )}
              </button>

              {result && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    PDF created ({formatBytes(result.bytes.byteLength)})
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
                  images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
                  setImages([]);
                  setResult(null);
                }}
                className="w-full text-center text-xs font-medium text-zinc-500 hover:text-zinc-950 cursor-pointer"
              >
                Clear images
              </button>
            </div>
          </aside>
        </div>
      )}
    </ToolLayout>
  );
}
