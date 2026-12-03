import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  Share2,
} from 'lucide-react';

interface StaticAssetItem {
  id: string;
  title: string;
  filename: string;
  url: string;
  dimensions: string;
  usage: string;
  isImage: boolean;
  aspectClass?: string;
}

const ARCHIVE_ASSETS: StaticAssetItem[] = [
  {
    id: 'source-zip',
    title: 'Clean Buyer Source Code (.zip)',
    filename: 'pdfkit-pro-source.zip',
    url: '/codester-assets/pdfkit-pro-source.zip',
    dimensions: '70 KB · ZIP Archive',
    usage: 'Main Codester source deliverable (no node_modules, no dist, no seller kit files)',
    isImage: false,
  },
  {
    id: 'bundle-zip',
    title: 'Complete Codester Submission Bundle (.zip)',
    filename: 'pdfkit-pro-all-codester-assets.zip',
    url: '/codester-assets/pdfkit-pro-all-codester-assets.zip',
    dimensions: '1.4 MB · ZIP Archive',
    usage: 'All 8 images + pdfkit-pro-source.zip in one download',
    isImage: false,
  },
  {
    id: 'demo-video',
    title: 'Product Walkthrough Video (1920×1080 Full HD + Voiceover)',
    filename: 'pdfkit-pro-demo-video.mp4',
    url: '/codester-assets/pdfkit-pro-demo-video.mp4',
    dimensions: '2.4 MB · 44s 1080p H.264 + AAC Voice',
    usage: 'Full HD walkthrough with young-man narration & large synced captions',
    isImage: false,
  },
];

const VISUAL_ASSETS: StaticAssetItem[] = [
  {
    id: 'icon-200',
    title: 'Codester Item Icon (200×200)',
    filename: 'codester-icon-200x200.png',
    url: '/codester-assets/codester-icon-200x200.png',
    dimensions: '200 × 200 px · PNG',
    usage: 'Required Codester listing icon',
    isImage: true,
    aspectClass: 'aspect-square max-w-[140px]',
  },
  {
    id: 'icon-512',
    title: 'High-Res App Icon (512×512)',
    filename: 'codester-icon-512x512.png',
    url: '/codester-assets/codester-icon-512x512.png',
    dimensions: '512 × 512 px · PNG',
    usage: 'Retina icon / Social card',
    isImage: true,
    aspectClass: 'aspect-square max-w-[140px]',
  },
  {
    id: 'preview',
    title: 'Codester Preview Image (590×300)',
    filename: 'codester-preview-590x300.png',
    url: '/codester-assets/codester-preview-590x300.png',
    dimensions: '590 × 300 px · PNG',
    usage: 'Main Codester item preview thumbnail',
    isImage: true,
    aspectClass: 'aspect-[590/300]',
  },
  {
    id: 'shot-1',
    title: 'Screenshot 1 — Home & 8-Tool Grid',
    filename: 'screenshot-1-home-tools.png',
    url: '/codester-assets/screenshot-1-home-tools.png',
    dimensions: '1280 × 800 px · PNG',
    usage: 'Codester screenshot #1',
    isImage: true,
    aspectClass: 'aspect-[16/10]',
  },
  {
    id: 'shot-2',
    title: 'Screenshot 2 — Split & Page Editor',
    filename: 'screenshot-2-pdf-workspace.png',
    url: '/codester-assets/screenshot-2-pdf-workspace.png',
    dimensions: '1280 × 800 px · PNG',
    usage: 'Codester screenshot #2',
    isImage: true,
    aspectClass: 'aspect-[16/10]',
  },
  {
    id: 'shot-3',
    title: 'Screenshot 3 — Local Dashboard',
    filename: 'screenshot-3-dashboard.png',
    url: '/codester-assets/screenshot-3-dashboard.png',
    dimensions: '1280 × 800 px · PNG',
    usage: 'Codester screenshot #3',
    isImage: true,
    aspectClass: 'aspect-[16/10]',
  },
  {
    id: 'cover',
    title: 'Seller Profile Cover Banner',
    filename: 'seller-profile-cover-1200x400.png',
    url: '/codester-assets/seller-profile-cover-1200x400.png',
    dimensions: '1200 × 400 px · PNG',
    usage: 'Codester author profile cover',
    isImage: true,
    aspectClass: 'aspect-[3/1]',
  },
  {
    id: 'profile',
    title: 'Seller Profile Picture',
    filename: 'seller-profile-picture.jpg',
    url: '/codester-assets/seller-profile-picture.jpg',
    dimensions: '1024 × 1024 px · JPG',
    usage: 'Codester author avatar',
    isImage: true,
    aspectClass: 'aspect-square max-w-[160px]',
  },
];

const LISTING_DESCRIPTION = `PDFKit Pro is a complete, 100% browser-based PDF Tools SaaS template built with React 19, Vite, Tailwind CSS v4, pdf-lib, and pdfjs-dist. Every document operation executes locally in the user's browser—requiring zero backend servers and zero paid API keys.

Included Tools (8 Working Pages):
1. Merge PDF — Reorder files, filter page ranges, and combine PDFs with live thumbnails.
2. Split PDF — Interactive thumbnail selection, page range expressions, or ZIP burst export.
3. Compress PDF — Lossless object-stream optimization and configurable DPI raster compression.
4. PDF to Images — High-DPI PNG/JPG rendering (up to 3x) with individual or ZIP export.
5. Images to PDF — Convert JPG, PNG, and WebP photos into formatted A4, Letter, or Fit PDFs.
6. Rotate & Reorder — Rotate individual pages or entire PDFs, reorder positions, or delete pages.
7. Add Watermark — Live-preview vector text watermarks with opacity, angle, color, and tiled grid modes.
8. Add Page Numbers — Custom numbering formats, margins, and skip-cover-page support.

Also includes Home Landing Page with Quick-Drop Workbench, searchable Tools Directory, Pricing Comparison Matrix, localStorage-backed Processing Dashboard, Vitest unit tests, and Vercel SPA deployment config.`;

export function CodesterKitPage({ navigate }: { navigate: (to: string) => void }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState('');

  const getAbsoluteUrl = (path: string) =>
    typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setShareNote(`Copy manually: ${text}`);
    }
  };

  const handleShareSave = async (item: StaticAssetItem) => {
    setShareNote('');
    try {
      const res = await fetch(item.url);
      const blob = await res.blob();
      const file = new File([blob], item.filename, { type: blob.type || 'application/octet-stream' });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: item.title,
        });
        return;
      }

      // Fallback: open direct URL in new tab for browser native download
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } catch {
      setShareNote(`Open this direct link in Chrome to download: ${getAbsoluteUrl(item.url)}`);
    }
  };

  const allItems = [...ARCHIVE_ASSETS, ...VISUAL_ASSETS];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-blue-700">Marketplace Export Kit</p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-zinc-950">
            Codester Download Box
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600">
            If your mobile in-app preview blocks direct file downloads, tap <strong>Open URL</strong> or <strong>Copy Link</strong> to open in Chrome, or long-press any image below to save it.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex h-10 items-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 self-start sm:self-auto cursor-pointer"
        >
          Back to App
        </button>
      </div>

      {shareNote && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 break-all">
          {shareNote}
        </div>
      )}

      {/* Master Download Box */}
      <section className="mt-8 rounded-xl border border-blue-700 bg-white overflow-hidden">
        <div className="border-b border-zinc-200 bg-blue-50/60 px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-zinc-950">
              All Deliverable Files ({allItems.length} files hosted directly on HTTPS)
            </h2>
            <p className="text-xs text-zinc-600">
              Every file below has a static URL you can download, share, or open in Chrome.
            </p>
          </div>
          <a
            href="/codester-assets/pdfkit-pro-all-codester-assets.zip"
            download="pdfkit-pro-all-codester-assets.zip"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <FileArchive className="h-4 w-4" />
            Download Everything (.zip)
          </a>
        </div>

        <div className="divide-y divide-zinc-200">
          {allItems.map((item) => {
            const fullUrl = getAbsoluteUrl(item.url);
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-zinc-950">
                    {item.title}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-zinc-500">
                    {item.filename} · {item.dimensions}
                  </p>
                  <p className="mt-1 truncate font-mono text-[11px] text-blue-700">
                    {fullUrl}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={item.url}
                    download={item.filename}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open URL
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleShareSave(item)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Save/Share
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyText(item.id, fullUrl)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Link
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Video Walkthrough Preview & Narration Script */}
      <section className="mt-10 rounded-xl border border-zinc-200 bg-white p-6 space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-zinc-950">
              Full HD Demo Video (With Voiceover &amp; Big Captions)
            </h2>
            <p className="mt-1 text-xs text-zinc-600">
              44-second 1920×1080 H.264 MP4 featuring a clear young-man voiceover and large phrase-synced captions.
            </p>
          </div>
          <a
            href="/codester-assets/pdfkit-pro-demo-video.mp4"
            download="pdfkit-pro-demo-video.mp4"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download 1080p MP4
          </a>
        </div>

        <video
          src="/codester-assets/pdfkit-pro-demo-video.mp4"
          controls
          playsInline
          preload="metadata"
          className="w-full rounded-lg border border-zinc-200 bg-zinc-950 aspect-video"
        />

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-xs leading-relaxed text-zinc-800 space-y-2">
          <p className="font-semibold text-zinc-950">Included Voiceover Script:</p>
          <p><span className="font-mono font-semibold text-blue-700">[Intro]</span> &ldquo;Hey everyone, meet PDFKit Pro. An all-in-one PDF tools SaaS built with React, Vite, and Tailwind CSS.&rdquo;</p>
          <p><span className="font-mono font-semibold text-blue-700">[Home &amp; Tools]</span> &ldquo;Drop any PDF on the home screen, or pick from eight working tools: merge, split, compress, convert, rotate, watermark, and page numbers.&rdquo;</p>
          <p><span className="font-mono font-semibold text-blue-700">[Workspace]</span> &ldquo;Every tool renders live page thumbnails right in your browser using pdfjs-dist, and builds files locally with pdf-lib. Zero server uploads.&rdquo;</p>
          <p><span className="font-mono font-semibold text-blue-700">[Dashboard]</span> &ldquo;Completed jobs and file size savings are saved automatically inside your local workspace dashboard.&rdquo;</p>
          <p><span className="font-mono font-semibold text-blue-700">[Outro]</span> &ldquo;Clean TypeScript code with zero API keys required. Ready to customize and deploy in minutes.&rdquo;</p>
        </div>
      </section>

      {/* Visual Previews Grid */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-zinc-950">
          Visual Asset Previews (Long-press any image to save)
        </h2>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {VISUAL_ASSETS.map((asset) => (
            <div
              key={asset.id}
              className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-zinc-950">
                      {asset.title}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-zinc-500">
                      {asset.dimensions} · {asset.usage}
                    </p>
                  </div>
                  <a
                    href={asset.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3 text-xs font-semibold text-white hover:bg-zinc-800 shrink-0"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open
                  </a>
                </div>

                <div className="mt-4 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 p-3 flex items-center justify-center">
                  <img
                    src={asset.url}
                    alt={asset.title}
                    className={`w-full rounded object-contain ${asset.aspectClass ?? ''}`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Ready-to-Paste Codester Listing Copy */}
      <section className="mt-12 rounded-xl border border-zinc-200 bg-white p-6 space-y-5">
        <h2 className="font-display text-lg font-bold text-zinc-950">
          Ready-to-Paste Codester Listing Copy
        </h2>

        <div className="space-y-4">
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-700">Item Title</span>
              <button
                type="button"
                onClick={() =>
                  void copyText('title', 'PDFKit Pro - All-in-One Browser PDF Tools SaaS (React + Vite)')
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 cursor-pointer"
              >
                {copiedId === 'title' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedId === 'title' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-1.5 text-sm font-medium text-zinc-950">
              PDFKit Pro - All-in-One Browser PDF Tools SaaS (React + Vite)
            </p>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-700">Tags (comma-separated)</span>
              <button
                type="button"
                onClick={() =>
                  void copyText(
                    'tags',
                    'pdf tools, pdf editor, merge pdf, split pdf, compress pdf, react, vite, tailwind css, saas, pdf-lib'
                  )
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 cursor-pointer"
              >
                {copiedId === 'tags' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedId === 'tags' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="mt-1.5 font-mono text-xs text-zinc-800">
              pdf tools, pdf editor, merge pdf, split pdf, compress pdf, react, vite, tailwind css, saas, pdf-lib
            </p>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-700">Full Description</span>
              <button
                type="button"
                onClick={() => void copyText('desc', LISTING_DESCRIPTION)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 cursor-pointer"
              >
                {copiedId === 'desc' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedId === 'desc' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-zinc-800">
              {LISTING_DESCRIPTION}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
