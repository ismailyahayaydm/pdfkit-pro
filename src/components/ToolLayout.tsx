import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { PDF_TOOLS, PdfToolDefinition } from '../data/tools';

interface ToolLayoutProps {
  tool: PdfToolDefinition;
  navigate: (to: string) => void;
  children: React.ReactNode;
}

export function ToolLayout({ tool, navigate, children }: ToolLayoutProps) {
  const otherTools = PDF_TOOLS.filter((t) => t.slug !== tool.slug).slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Breadcrumb & Tool Header */}
      <div className="mb-8 border-b border-zinc-200 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/tools')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-950 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            All Tools
          </button>

          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>{tool.categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{tool.engineLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Local Browser Processing</span>
          </div>
        </div>

        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          {tool.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm sm:text-base text-zinc-600">
          {tool.longDesc}
        </p>
      </div>

      {/* Main Interactive Tool Workspace */}
      <div>{children}</div>

      {/* Related Tools Bar */}
      <section className="mt-14 border-t border-zinc-200 pt-8">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="font-display text-base font-semibold text-zinc-950">
            Continue with another tool
          </h2>
          <button
            type="button"
            onClick={() => navigate('/tools')}
            className="text-sm font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
          >
            View all 8 tools
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {otherTools.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => navigate(item.path)}
              className="flex flex-col items-start rounded-xl border border-zinc-200 bg-white p-4 text-left transition-colors hover:border-blue-600 cursor-pointer"
            >
              <span className="text-xs text-zinc-500">{item.categoryLabel}</span>
              <span className="mt-1 font-display text-sm font-semibold text-zinc-950">
                {item.name}
              </span>
              <span className="mt-1 text-xs leading-relaxed text-zinc-600 line-clamp-2">
                {item.shortDesc}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
