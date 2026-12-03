import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'codester-assets');
const OUT_ZIP = path.join(OUT_DIR, 'pdfkit-pro-source.zip');

const INCLUDED_ROOT_FILES = [
  '.gitignore',
  'README.md',
  'index.html',
  'package.json',
  'tsconfig.json',
  'vercel.json',
  'vite.config.ts',
];

const EXCLUDED_SRC_FILES = new Set([
  path.normalize('src/pages/CodesterKitPage.tsx'),
  path.normalize('src/lib/codesterCanvasAssets.ts'),
]);

function walkFiles(dirPath, relativeBase = '') {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const abs = path.join(dirPath, entry.name);
    const rel = relativeBase ? path.join(relativeBase, entry.name) : entry.name;
    if (entry.isDirectory()) {
      if (rel === path.normalize('src/assets') || rel.startsWith(path.normalize('src/assets/'))) {
        continue;
      }
      results.push(...walkFiles(abs, rel));
    } else if (entry.isFile()) {
      results.push({ abs, rel: path.normalize(rel) });
    }
  }
  return results;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const zip = new JSZip();
  const rootFolder = zip.folder('pdfkit-pro');

  for (const file of INCLUDED_ROOT_FILES) {
    const abs = path.join(ROOT, file);
    if (fs.existsSync(abs)) {
      rootFolder.file(file, fs.readFileSync(abs));
    }
  }

  const faviconPath = path.join(ROOT, 'public', 'favicon.svg');
  if (fs.existsSync(faviconPath)) {
    rootFolder.file('public/favicon.svg', fs.readFileSync(faviconPath));
  }

  const srcFiles = walkFiles(path.join(ROOT, 'src'), 'src');
  for (const { abs, rel } of srcFiles) {
    if (EXCLUDED_SRC_FILES.has(rel)) continue;
    let content = fs.readFileSync(abs, 'utf8');

    // Strip seller-only CodesterKit route from buyer App.tsx & Footer.tsx
    if (rel === path.normalize('src/App.tsx')) {
      content = content
        .replace("import { CodesterKitPage } from './pages/CodesterKitPage';\n", '')
        .replace("      case '/codester-kit':\n        return <CodesterKitPage navigate={navigate} />;\n", '');
    }
    if (rel === path.normalize('src/components/Footer.tsx')) {
      content = content.replace(
        /\s*<li>\s*<a\s+href="\/codester-kit"[\s\S]*?<\/a>\s*<\/li>/m,
        ''
      );
    }

    rootFolder.file(rel.replace(/\\/g, '/'), content);
  }

  const testDir = path.join(ROOT, 'tests');
  if (fs.existsSync(testDir)) {
    const testFiles = walkFiles(testDir, 'tests');
    for (const { abs, rel } of testFiles) {
      rootFolder.file(rel.replace(/\\/g, '/'), fs.readFileSync(abs));
    }
  }

  const zipBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  fs.writeFileSync(OUT_ZIP, zipBuffer);
  console.log(`Built ${OUT_ZIP} (${zipBuffer.byteLength} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
