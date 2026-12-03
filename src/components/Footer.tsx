import { PDF_TOOLS } from '../data/tools';
import { BrandMark } from './BrandMark';

interface FooterProps {
  navigate: (to: string) => void;
}

export function Footer({ navigate }: FooterProps) {
  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandMark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-600">
              Precision PDF utilities engineered to run 100% locally inside your browser. Your documents never touch an external server.
            </p>
            <p className="mt-4 text-xs text-zinc-500">
              Zero server uploads · Open browser standards · Chrome, Firefox & Safari ready
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-zinc-950">PDF Tools</h3>
            <ul className="mt-3 space-y-2">
              {PDF_TOOLS.slice(0, 4).map((tool) => (
                <li key={tool.slug}>
                  <a
                    href={tool.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(tool.path);
                    }}
                    className="text-sm text-zinc-600 hover:text-zinc-950 transition-colors"
                  >
                    {tool.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-zinc-950">More & Product</h3>
            <ul className="mt-3 space-y-2">
              {PDF_TOOLS.slice(4).map((tool) => (
                <li key={tool.slug}>
                  <a
                    href={tool.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(tool.path);
                    }}
                    className="text-sm text-zinc-600 hover:text-zinc-950 transition-colors"
                  >
                    {tool.name}
                  </a>
                </li>
              ))}
              <li className="pt-2 border-t border-zinc-100">
                <a
                  href="/pricing"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/pricing');
                  }}
                  className="text-sm text-zinc-600 hover:text-zinc-950 transition-colors"
                >
                  Pricing Plans
                </a>
              </li>
              <li>
                <a
                  href="/dashboard"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/dashboard');
                  }}
                  className="text-sm text-zinc-600 hover:text-zinc-950 transition-colors"
                >
                  Workspace Dashboard
                </a>
              </li>
              <li>
                <a
                  href="/codester-kit"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/codester-kit');
                  }}
                  className="text-sm text-blue-700 hover:text-blue-800 transition-colors"
                >
                  Marketplace Kit &amp; ZIP
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-zinc-200 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} PDFKit Pro. All client-side processing occurs exclusively on your device.</p>
          <p className="font-mono tabular-nums">8 Browser Engines · Local Memory Execution</p>
        </div>
      </div>
    </footer>
  );
}
