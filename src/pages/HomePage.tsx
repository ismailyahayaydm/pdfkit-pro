import { useState } from 'react';
import {
  ArrowRight,
  Combine,
  FileImage,
  Hash,
  Images,
  Minimize2,
  RotateCw,
  Scissors,
  ShieldCheck,
  Stamp,
} from 'lucide-react';
import { PdfDropzone } from '../components/PdfDropzone';
import { useStagedFiles } from '../context/StagedFileContext';
import { PRICING_TIERS } from '../data/plans';
import { PDF_TOOLS, ToolCategory } from '../data/tools';
import { formatBytes } from '../lib/formatters';

interface HomePageProps {
  navigate: (to: string) => void;
}

const TOOL_ICONS: Record<string, typeof Combine> = {
  merge: Combine,
  split: Scissors,
  compress: Minimize2,
  'pdf-to-images': FileImage,
  'images-to-pdf': Images,
  rotate: RotateCw,
  watermark: Stamp,
  'page-numbers': Hash,
};

const QUICK_LAUNCH_TARGETS = [
  { slug: 'compress', label: 'Compress PDF' },
  { slug: 'split', label: 'Split Pages' },
  { slug: 'rotate', label: 'Rotate & Reorder' },
  { slug: 'watermark', label: 'Add Watermark' },
  { slug: 'page-numbers', label: 'Add Page Numbers' },
  { slug: 'pdf-to-images', label: 'PDF to Images' },
  { slug: 'merge', label: 'Merge PDF' },
];

export function HomePage({ navigate }: HomePageProps) {
  const { setStagedFiles } = useStagedFiles();
  const [quickFile, setQuickFile] = useState<File | null>(null);
  const [activeCategory, setActiveCategory] = useState<'all' | ToolCategory>('all');

  const filteredTools =
    activeCategory === 'all'
      ? PDF_TOOLS
      : PDF_TOOLS.filter((tool) => tool.category === activeCategory);

  const handleQuickRoute = (slug: string) => {
    if (quickFile) {
      setStagedFiles([quickFile]);
    }
    navigate(`/tools/${slug}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-sm font-medium text-blue-700">
                Browser-Native PDF Suite · Zero Server Uploads
              </p>
              <h1
                className="mt-3 font-display font-extrabold tracking-tight text-zinc-950"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', lineHeight: 1.08, textWrap: 'balance' }}
              >
                Every PDF Tool You Need. 100% Free, Secure & Fast.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg">
                Merge, split, compress, convert, rotate, watermark, and number PDF documents directly in your browser. Your files stay on your device from start to download.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/tools')}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
                >
                  Explore All 8 Tools
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex h-11 items-center rounded-lg border border-zinc-200 bg-white px-5 text-sm font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 whitespace-nowrap cursor-pointer"
                >
                  Open Workspace Dashboard
                </button>
              </div>
            </div>

            {/* Interactive Quick-Drop Workbench */}
            <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-5 sm:p-6 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-zinc-200">
                  <div>
                    <h2 className="font-display text-base font-semibold text-zinc-950">
                      Quick Document Launch
                    </h2>
                    <p className="text-xs text-zinc-600">
                      Load a PDF here and jump straight into any tool.
                    </p>
                  </div>
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                </div>

                <div className="mt-4">
                  {!quickFile ? (
                    <PdfDropzone
                      compact
                      title="Drop a PDF to get started"
                      subtitle="Or generate a sample 4-page PDF to test immediately."
                      buttonLabel="Select PDF"
                      onFilesSelected={(files) => setQuickFile(files[0] ?? null)}
                    />
                  ) : (
                    <div className="rounded-xl border border-zinc-200 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-zinc-950">
                            {quickFile.name}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-zinc-500 tabular-nums">
                            {formatBytes(quickFile.size)} · Ready for local processing
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setQuickFile(null)}
                          className="text-xs font-medium text-zinc-500 hover:text-zinc-950 shrink-0 cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>

                      <p className="mt-4 text-xs font-medium text-zinc-700">
                        Choose an action for this file:
                      </p>
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        {QUICK_LAUNCH_TARGETS.map((target) => (
                          <button
                            key={target.slug}
                            type="button"
                            onClick={() => handleQuickRoute(target.slug)}
                            className="flex h-9 items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs font-medium text-zinc-900 transition-colors hover:border-blue-700 hover:bg-blue-50 hover:text-blue-800 cursor-pointer"
                          >
                            <span className="truncate">{target.label}</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <p className="mt-4 text-xs text-zinc-500">
                Runs on pdf-lib & pdfjs-dist WebAssembly in your browser memory.
              </p>
            </div>
          </div>

          {/* 4-Column Proof Strip below Hero */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-zinc-200 pt-8 lg:grid-cols-4">
            <div>
              <p className="font-mono text-2xl font-bold text-zinc-950 tabular-nums">0 KB</p>
              <p className="mt-1 text-sm text-zinc-600">Uploaded to external servers</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-zinc-950 tabular-nums">8 Tools</p>
              <p className="mt-1 text-sm text-zinc-600">Full working browser utilities</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-zinc-950 tabular-nums">300 DPI</p>
              <p className="mt-1 text-sm text-zinc-600">High-resolution image rendering</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-zinc-950 tabular-nums">100%</p>
              <p className="mt-1 text-sm text-zinc-600">Private client-side execution</p>
            </div>
          </div>
        </div>
      </section>

      {/* 8-Tool Bento & Filterable Grid */}
      <section id="tools" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              All 8 PDF Utilities
            </h2>
            <p className="mt-2 max-w-xl text-sm sm:text-base text-zinc-600">
              Each tool opens an isolated workspace with live page previews, custom options, and instant binary export.
            </p>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter tools by category"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-white p-1"
          >
            {(
              [
                { id: 'all', label: 'All (8)' },
                { id: 'organize', label: 'Organize' },
                { id: 'optimize', label: 'Optimize' },
                { id: 'convert', label: 'Convert' },
                { id: 'edit', label: 'Edit' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeCategory === tab.id}
                onClick={() => setActiveCategory(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeCategory === tab.id
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredTools.map((tool) => {
            const Icon = TOOL_ICONS[tool.slug] ?? Combine;
            return (
              <a
                key={tool.slug}
                href={tool.path}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(tool.path);
                }}
                className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-blue-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-blue-700 transition-colors group-hover:bg-blue-700 group-hover:text-white group-hover:border-blue-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs text-zinc-500">
                      {tool.categoryLabel}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-base font-semibold text-zinc-950 group-hover:text-blue-700 transition-colors">
                    {tool.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                    {tool.shortDesc}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3.5 text-xs">
                  <span className="font-mono text-zinc-500">{tool.engineLabel}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                    Open
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Architecture / Mechanism Section */}
      <section className="border-y border-zinc-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              How local browser processing protects sensitive files
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-zinc-600">
              Traditional online PDF converters transmit your contracts, invoices, and IDs to remote cloud queues. PDFKit Pro executes every byte transformation inside your local JavaScript runtime.
            </p>
          </div>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            <div className="border-t border-zinc-200 pt-5">
              <p className="font-display text-sm font-bold text-blue-700">01. Read in Local Memory</p>
              <h3 className="mt-2 font-display text-lg font-semibold text-zinc-950">
                Zero network file transfer
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                Selected files are read via the browser File API as an ArrayBuffer. No HTTP multipart upload ever leaves your machine.
              </p>
            </div>

            <div className="border-t border-zinc-200 pt-5">
              <p className="font-display text-sm font-bold text-blue-700">02. Render & Transform</p>
              <h3 className="mt-2 font-display text-lg font-semibold text-zinc-950">
                Canvas previews & vector edits
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                Mozilla&apos;s pdfjs-dist renders crisp thumbnails for visual selection while pdf-lib manipulates pages, fonts, rotations, and streams.
              </p>
            </div>

            <div className="border-t border-zinc-200 pt-5">
              <p className="font-display text-sm font-bold text-blue-700">03. Instant Binary Export</p>
              <h3 className="mt-2 font-display text-lg font-semibold text-zinc-950">
                Direct Blob download & audit log
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                Finished PDFs or ZIP bundles download immediately through a local object URL and log byte savings to your local Dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Summary Section */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              Simple, transparent licensing
            </h2>
            <p className="mt-2 max-w-xl text-sm sm:text-base text-zinc-600">
              Start free with all 8 browser tools unlocked, or deploy Pro and Team configurations for commercial workflows.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/pricing')}
            className="inline-flex h-10 items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
          >
            Compare full plan matrix
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {PRICING_TIERS.map((tier) => (
            <div
              key={tier.id}
              className={`flex flex-col justify-between rounded-xl border p-6 bg-white ${
                tier.highlighted ? 'border-blue-700' : 'border-zinc-200'
              }`}
            >
              <div>
                <p className="text-xs font-medium text-zinc-500">{tier.audience}</p>
                <h3 className="mt-1 font-display text-lg font-bold text-zinc-950">
                  {tier.name}
                </h3>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="font-mono text-3xl font-bold text-zinc-950 tabular-nums">
                    ${tier.monthlyPrice}
                  </span>
                  <span className="text-sm text-zinc-500">/month</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                  {tier.summary}
                </p>
              </div>

              <div className="mt-6 border-t border-zinc-100 pt-5">
                <dl className="space-y-2.5 text-xs">
                  {tier.specs.slice(0, 3).map((spec) => (
                    <div key={spec.label} className="flex items-center justify-between gap-3">
                      <dt className="text-zinc-500">{spec.label}</dt>
                      <dd className="font-medium text-zinc-900 tabular-nums">{spec.value}</dd>
                    </div>
                  ))}
                </dl>

                <button
                  type="button"
                  onClick={() => navigate(tier.id === 'free' ? '/tools' : '/pricing')}
                  className={`mt-6 flex h-10 w-full items-center justify-center rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    tier.highlighted
                      ? 'bg-blue-700 text-white hover:bg-blue-800'
                      : 'border border-zinc-200 bg-zinc-50 text-zinc-900 hover:bg-zinc-100'
                  }`}
                >
                  {tier.ctaLabel}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
