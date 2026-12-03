import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { StagedFileProvider } from './context/StagedFileContext';
import { usePathname } from './lib/router';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { PricingPage } from './pages/PricingPage';
import { ToolsDirectoryPage } from './pages/ToolsDirectoryPage';
import { CompressPdfPage } from './pages/tools/CompressPdfPage';
import { ImagesToPdfPage } from './pages/tools/ImagesToPdfPage';
import { MergePdfPage } from './pages/tools/MergePdfPage';
import { PageNumbersPdfPage } from './pages/tools/PageNumbersPdfPage';
import { PdfToImagesPage } from './pages/tools/PdfToImagesPage';
import { RotatePdfPage } from './pages/tools/RotatePdfPage';
import { SplitPdfPage } from './pages/tools/SplitPdfPage';
import { WatermarkPdfPage } from './pages/tools/WatermarkPdfPage';
import { CodesterKitPage } from './pages/CodesterKitPage';

function AppRouter() {
  const { pathname, navigate } = usePathname();

  const renderPage = () => {
    switch (pathname) {
      case '/':
        return <HomePage navigate={navigate} />;
      case '/tools':
        return <ToolsDirectoryPage navigate={navigate} />;
      case '/tools/merge':
        return <MergePdfPage navigate={navigate} />;
      case '/tools/split':
        return <SplitPdfPage navigate={navigate} />;
      case '/tools/compress':
        return <CompressPdfPage navigate={navigate} />;
      case '/tools/pdf-to-images':
        return <PdfToImagesPage navigate={navigate} />;
      case '/tools/images-to-pdf':
        return <ImagesToPdfPage navigate={navigate} />;
      case '/tools/rotate':
        return <RotatePdfPage navigate={navigate} />;
      case '/tools/watermark':
        return <WatermarkPdfPage navigate={navigate} />;
      case '/tools/page-numbers':
        return <PageNumbersPdfPage navigate={navigate} />;
      case '/pricing':
        return <PricingPage navigate={navigate} />;
      case '/dashboard':
        return <DashboardPage navigate={navigate} />;
      case '/codester-kit':
        return <CodesterKitPage navigate={navigate} />;
      default:
        return (
          <div className="mx-auto max-w-2xl px-4 py-20 text-center">
            <p className="font-mono text-sm font-semibold text-blue-700">404</p>
            <h1 className="mt-2 font-display text-3xl font-bold text-zinc-950">
              Page not found
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              The route <span className="font-mono">{pathname}</span> does not match an active PDFKit Pro page.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-6 inline-flex h-10 items-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              Return Home
            </button>
          </div>
        );
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950">
      <Navbar pathname={pathname} navigate={navigate} />
      <main className="flex-1">{renderPage()}</main>
      <Footer navigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <StagedFileProvider>
      <AppRouter />
    </StagedFileProvider>
  );
}
