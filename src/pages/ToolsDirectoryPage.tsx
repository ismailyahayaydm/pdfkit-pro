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
  Search,
  Stamp,
} from 'lucide-react';
import { PDF_TOOLS, ToolCategory } from '../data/tools';

interface ToolsDirectoryPageProps {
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

export function ToolsDirectoryPage({ navigate }: ToolsDirectoryPageProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ToolCategory>('all');

  const visibleTools = PDF_TOOLS.filter((tool) => {
    const matchesCat = category === 'all' || tool.category === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      tool.name.toLowerCase().includes(q) ||
      tool.shortDesc.toLowerCase().includes(q) ||
      tool.categoryLabel.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="border-b border-zinc-200 pb-8">
        <p className="text-sm font-medium text-blue-700">Tool Directory</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
          8 Browser-Based PDF Engines
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm sm:text-base text-zinc-600">
          Select any tool below to open its interactive editor. Every operation executes locally in browser memory using pdf-lib and pdfjs-dist.
        </p>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools (e.g., split, watermark)..."
              aria-label="Search PDF tools"
              className="h-10 w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter tools by category"
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-white p-1"
          >
            {(
              [
                { id: 'all', label: 'All Tools' },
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
                aria-selected={category === tab.id}
                onClick={() => setCategory(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  category === tab.id
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {visibleTools.length === 0 ? (
        <div className="mt-10 rounded-xl border border-zinc-200 bg-white p-10 text-center">
          <p className="font-display text-base font-semibold text-zinc-950">
            No matching tools found
          </p>
          <p className="mt-1 text-sm text-zinc-600">
            Clear your search filter to see all 8 available PDF tools.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleTools.map((tool) => {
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
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-blue-700 transition-colors group-hover:bg-blue-700 group-hover:text-white group-hover:border-blue-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs text-zinc-500">{tool.categoryLabel}</span>
                  </div>
                  <h2 className="mt-4 font-display text-base font-semibold text-zinc-950 group-hover:text-blue-700 transition-colors">
                    {tool.name}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                    {tool.longDesc}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3.5 text-xs">
                  <span className="font-mono text-zinc-500">{tool.engineLabel}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                    Launch
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
