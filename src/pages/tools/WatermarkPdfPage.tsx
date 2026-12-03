import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Loader2 } from 'lucide-react';
import { PdfDropzone } from '../../components/PdfDropzone';
import { ToolLayout } from '../../components/ToolLayout';
import { useStagedFiles } from '../../context/StagedFileContext';
import { getToolBySlug } from '../../data/tools';
import { formatBytes, sanitizeBaseFilename, triggerDownload } from '../../lib/formatters';
import { recordProcessingJob } from '../../lib/historyStore';
import { WatermarkPosition, watermarkPdf } from '../../lib/pdfEngine';
import { getPdfMetadata, renderPdfThumbnails } from '../../lib/pdfRenderer';

const COLOR_SWATCHES = [
  { hex: '#334155', label: 'Slate' },
  { hex: '#DC2626', label: 'Crimson' },
  { hex: '#1D4ED8', label: 'Cobalt' },
  { hex: '#09090B', label: 'Charcoal' },
];

export function WatermarkPdfPage({ navigate }: { navigate: (to: string) => void }) {
  const tool = getToolBySlug('watermark')!;
  const { consumeStagedFiles } = useStagedFiles();

  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [previewThumb, setPreviewThumb] = useState<string | null>(null);

  const [text, setText] = useState('CONFIDENTIAL');
  const [fontSize, setFontSize] = useState(44);
  const [opacity, setOpacity] = useState(0.28);
  const [rotationDeg, setRotationDeg] = useState(-35);
  const [colorHex, setColorHex] = useState('#DC2626');
  const [position, setPosition] = useState<WatermarkPosition>('center-diagonal');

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
      const thumbs = await renderPdfThumbnails(buf, 360);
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

  const handleApplyWatermark = async () => {
    if (!bytes || !file) return;
    setError('');
    setProcessing(true);
    try {
      const outBytes = await watermarkPdf(bytes, {
        text,
        fontSize,
        opacity,
        rotationDeg,
        colorHex,
        position,
      });
      const filename = `${sanitizeBaseFilename(file.name, 'document')}-watermarked.pdf`;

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
      setError(err instanceof Error ? err.message : 'Failed to apply watermark.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolLayout tool={tool} navigate={navigate}>
      {!file ? (
        <PdfDropzone
          title="Drop a PDF to stamp a vector watermark"
          subtitle="Preview your watermark text, opacity, angle, and layout live over Page 1 before exporting."
          buttonLabel="Select PDF File"
          onFilesSelected={loadPdf}
          sampleTitle="PDFKit Pro — Sample Confidential Brief"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Live Page Preview */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-zinc-200 bg-white p-5">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3 mb-4">
                <div>
                  <p className="font-display text-sm font-semibold text-zinc-950">{file.name}</p>
                  <p className="font-mono text-xs text-zinc-500 tabular-nums">
                    Live preview (Page 1 of {pageCount})
                  </p>
                </div>
                <span className="font-mono text-xs text-zinc-500 tabular-nums">
                  {formatBytes(file.size)}
                </span>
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

                {/* Overlay Preview */}
                {text.trim() && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
                    {position === 'tiled' ? (
                      <div className="grid h-full w-full grid-cols-3 grid-rows-3 place-items-center">
                        {Array.from({ length: 9 }).map((_, idx) => (
                          <span
                            key={idx}
                            style={{
                              color: colorHex,
                              opacity,
                              fontSize: `${Math.max(10, Math.round(fontSize * 0.42))}px`,
                              transform: `rotate(${-rotationDeg}deg)`,
                            }}
                            className="font-display font-bold whitespace-nowrap"
                          >
                            {text}
                          </span>
                        ))}
                      </div>
                    ) : position === 'top-header' ? (
                      <div className="flex justify-center pt-5">
                        <span
                          style={{
                            color: colorHex,
                            opacity,
                            fontSize: `${Math.max(12, Math.round(fontSize * 0.48))}px`,
                          }}
                          className="font-display font-bold whitespace-nowrap"
                        >
                          {text}
                        </span>
                      </div>
                    ) : position === 'bottom-footer' ? (
                      <div className="flex h-full items-end justify-center pb-5">
                        <span
                          style={{
                            color: colorHex,
                            opacity,
                            fontSize: `${Math.max(12, Math.round(fontSize * 0.48))}px`,
                          }}
                          className="font-display font-bold whitespace-nowrap"
                        >
                          {text}
                        </span>
                      </div>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <span
                          style={{
                            color: colorHex,
                            opacity,
                            fontSize: `${Math.max(14, Math.round(fontSize * 0.55))}px`,
                            transform: `rotate(${-rotationDeg}deg)`,
                          }}
                          className="font-display font-bold whitespace-nowrap"
                        >
                          {text}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Watermark Configuration */}
          <aside className="lg:col-span-5">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-5">
              <h2 className="font-display text-base font-semibold text-zinc-950">
                Watermark Settings
              </h2>

              <div>
                <label htmlFor="wm-text" className="block text-xs font-semibold text-zinc-800">
                  Watermark Text
                </label>
                <input
                  id="wm-text"
                  type="text"
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setResult(null);
                  }}
                  placeholder="CONFIDENTIAL"
                  className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm text-zinc-950 focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-800">Placement</label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'center-diagonal', label: 'Center Diagonal' },
                      { id: 'tiled', label: 'Tiled 3×3 Grid' },
                      { id: 'top-header', label: 'Top Header' },
                      { id: 'bottom-footer', label: 'Bottom Footer' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPosition(opt.id);
                        setResult(null);
                      }}
                      className={`h-9 rounded-lg border text-xs font-semibold cursor-pointer ${
                        position === opt.id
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
                <label className="block text-xs font-semibold text-zinc-800">Ink Color</label>
                <div className="mt-1.5 grid grid-cols-4 gap-2">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => {
                        setColorHex(swatch.hex);
                        setResult(null);
                      }}
                      className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        colorHex === swatch.hex
                          ? 'border-blue-700 bg-blue-50 text-zinc-950'
                          : 'border-zinc-200 bg-white text-zinc-700'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      {swatch.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-zinc-800">
                    <span>Font Size</span>
                    <span className="font-mono tabular-nums">{fontSize}pt</span>
                  </div>
                  <input
                    type="range"
                    min={14}
                    max={84}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="mt-2 w-full accent-blue-700"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-zinc-800">
                    <span>Opacity</span>
                    <span className="font-mono tabular-nums">{Math.round(opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.9}
                    step={0.05}
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="mt-2 w-full accent-blue-700"
                  />
                </div>
              </div>

              {(position === 'center-diagonal' || position === 'tiled') && (
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-zinc-800">
                    <span>Rotation Angle</span>
                    <span className="font-mono tabular-nums">{rotationDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={-60}
                    max={60}
                    step={5}
                    value={rotationDeg}
                    onChange={(e) => setRotationDeg(Number(e.target.value))}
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
                disabled={processing}
                onClick={handleApplyWatermark}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Applying Watermark...
                  </>
                ) : (
                  `Watermark ${pageCount} Pages`
                )}
              </button>

              {result && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    Watermarked PDF ready ({formatBytes(result.bytes.byteLength)})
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
