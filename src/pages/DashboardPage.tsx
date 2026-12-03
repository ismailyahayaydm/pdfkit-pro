import { useState } from 'react';
import { ArrowRight, Search, Trash2 } from 'lucide-react';
import { PDF_TOOLS } from '../data/tools';
import { formatBytes, formatRelativeTime } from '../lib/formatters';
import {
  clearProcessingHistory,
  deleteHistoryItem,
  getProcessingHistory,
  ProcessingHistoryItem,
} from '../lib/historyStore';

interface DashboardPageProps {
  navigate: (to: string) => void;
}

export function DashboardPage({ navigate }: DashboardPageProps) {
  const [history, setHistory] = useState<ProcessingHistoryItem[]>(() => getProcessingHistory());
  const [search, setSearch] = useState('');
  const [toolFilter, setToolFilter] = useState<string>('all');

  const totalJobs = history.length;
  const totalPages = history.reduce((sum, item) => sum + item.pagesProcessed, 0);
  const totalInputBytes = history.reduce((sum, item) => sum + item.inputBytes, 0);
  const totalOutputBytes = history.reduce((sum, item) => sum + item.outputBytes, 0);
  const netSavedBytes = Math.max(0, totalInputBytes - totalOutputBytes);

  const filteredHistory = history.filter((item) => {
    const matchesTool = toolFilter === 'all' || item.toolSlug === toolFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.inputFilename.toLowerCase().includes(q) ||
      item.outputFilename.toLowerCase().includes(q) ||
      item.toolName.toLowerCase().includes(q);
    return matchesTool && matchesQuery;
  });

  const handleDeleteRow = (id: string) => {
    setHistory(deleteHistoryItem(id));
  };

  const handleClearAll = () => {
    clearProcessingHistory();
    setHistory([]);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-blue-700">Local Workspace</p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-zinc-950">
            Processing Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600">
            Activity metrics stored strictly in your browser&apos;s localStorage. Clear anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {history.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50 hover:text-red-600 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Clear History
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/tools/merge')}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            New PDF Job
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Summary KPI Grid */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-500">Completed Jobs</p>
          <p className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
            {totalJobs}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-500">Pages Processed</p>
          <p className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
            {totalPages}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-500">Local Volume Processed</p>
          <p className="mt-2 font-mono text-2xl font-bold text-zinc-950 tabular-nums">
            {formatBytes(totalInputBytes)}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium text-zinc-500">Net Bytes Saved</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {formatBytes(netSavedBytes)}
          </p>
        </div>
      </div>

      {/* Quick Launch Tools Strip */}
      <section className="mt-10">
        <h2 className="font-display text-base font-semibold text-zinc-950">
          Quick launch a tool
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {PDF_TOOLS.map((tool) => (
            <button
              key={tool.slug}
              type="button"
              onClick={() => navigate(tool.path)}
              className="flex h-11 items-center justify-center rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-800 transition-colors hover:border-blue-700 hover:text-blue-700 truncate cursor-pointer"
            >
              {tool.name}
            </button>
          ))}
        </div>
      </section>

      {/* Processing History Log */}
      <section className="mt-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="font-display text-lg font-semibold text-zinc-950">
            Recent Local Operations
          </h2>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by filename..."
                aria-label="Filter processing history"
                className="h-9 w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 text-xs text-zinc-950 placeholder:text-zinc-400 focus:border-blue-700 focus:outline-none sm:w-56"
              />
            </div>

            <select
              value={toolFilter}
              onChange={(e) => setToolFilter(e.target.value)}
              aria-label="Filter by tool"
              className="h-9 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 focus:border-blue-700 focus:outline-none"
            >
              <option value="all">All Tools</option>
              {PDF_TOOLS.map((tool) => (
                <option key={tool.slug} value={tool.slug}>
                  {tool.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-10 text-center">
            <p className="font-display text-base font-semibold text-zinc-950">
              No local PDF jobs recorded yet
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-600">
              Process your first document using Merge, Split, Compress, or any of the 8 PDF tools to view real size comparisons and page totals here.
            </p>
            <button
              type="button"
              onClick={() => navigate('/tools/compress')}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              Try Compress PDF
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-8 text-center">
            <p className="text-sm text-zinc-600">No history entries match your current filter.</p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                  <th className="px-4 py-3">Tool</th>
                  <th className="px-4 py-3">Output File</th>
                  <th className="px-4 py-3 text-right">Pages</th>
                  <th className="px-4 py-3 text-right">Input</th>
                  <th className="px-4 py-3 text-right">Output</th>
                  <th className="px-4 py-3 text-right">When</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/tools/${item.toolSlug}`)}
                        className="font-medium text-blue-700 hover:underline cursor-pointer"
                      >
                        {item.toolName}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-[220px] truncate font-medium text-zinc-950">
                        {item.outputFilename}
                      </p>
                      <p className="max-w-[220px] truncate text-xs text-zinc-500">
                        from {item.inputFilename}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-zinc-700 tabular-nums">
                      {item.pagesProcessed}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-zinc-700 tabular-nums">
                      {formatBytes(item.inputBytes)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-medium text-zinc-950 tabular-nums">
                      {formatBytes(item.outputBytes)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-zinc-500 tabular-nums">
                      {formatRelativeTime(item.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(item.id)}
                        aria-label={`Remove ${item.outputFilename} from history`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
