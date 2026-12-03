import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'codester-assets');

const FONT_BOLD = '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf';
const FONT_REG = '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf';
const FONT_MONO_BOLD = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';
const FONT_MONO = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf';

function runConvert(args) {
  execFileSync('convert', args, { stdio: 'inherit' });
}

function logoDrawCommands(ox, oy, boxSize) {
  const s = boxSize / 36;
  const x = (v) => (ox + v * s).toFixed(1);
  const y = (v) => (oy + v * s).toFixed(1);
  const r = (v) => (v * s).toFixed(1);

  return [
    '-fill', '#1D4ED8',
    '-draw', `roundrectangle ${x(0)},${y(0)} ${x(36)},${y(36)} ${r(8)},${r(8)}`,
    '-fill', '#FFFFFF',
    '-draw', `path 'M ${x(11)},${y(8.5)} L ${x(20.5)},${y(8.5)} L ${x(26)},${y(14)} L ${x(26)},${y(27.5)} Q ${x(26)},${y(29)} ${x(24.5)},${y(29)} L ${x(11)},${y(29)} Q ${x(9.5)},${y(29)} ${x(9.5)},${y(27.5)} L ${x(9.5)},${y(10)} Q ${x(9.5)},${y(8.5)} ${x(11)},${y(8.5)} Z'`,
    '-fill', '#DBEAFE',
    '-draw', `polygon ${x(20.5)},${y(8.5)} ${x(20.5)},${y(14)} ${x(26)},${y(14)}`,
    '-stroke', '#1D4ED8', '-strokewidth', String(Math.max(1.5, 2 * s)),
    '-draw', `stroke-linecap round line ${x(13.5)},${y(18.5)} ${x(22.5)},${y(18.5)} line ${x(13.5)},${y(22.5)} ${x(20)},${y(22.5)}`,
    '-stroke', 'none',
  ];
}

function buildNavHeaderArgs(w, activeTab) {
  const args = [
    '-fill', '#FFFFFF', '-draw', `rectangle 0,0 ${w},68`,
    '-fill', '#E4E4E7', '-draw', `rectangle 0,67 ${w},68`,
    ...logoDrawCommands(64, 18, 32),
    '-font', FONT_BOLD, '-pointsize', '20', '-fill', '#09090B',
    '-draw', `text 108,41 'PDFKit Pro'`,
  ];

  const tabs = [
    { label: 'Tools', x: 480, w: 38 },
    { label: 'Pricing', x: 565, w: 48 },
    { label: 'Dashboard', x: 660, w: 78 },
  ];

  for (const t of tabs) {
    const active = t.label === activeTab;
    args.push(
      '-font', FONT_BOLD, '-pointsize', '15', '-fill', active ? '#09090B' : '#52525B',
      '-draw', `text ${t.x},40 '${t.label}'`
    );
    if (active) {
      args.push('-fill', '#1D4ED8', '-draw', `rectangle ${t.x},48 ${t.x + t.w},50`);
    }
  }

  args.push(
    '-fill', '#1D4ED8', '-draw', `roundrectangle ${w - 184},16 ${w - 64},52 8,8`,
    '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#FFFFFF',
    '-draw', `text ${w - 163},39 'Get Started'`
  );

  return args;
}

function generatePreviewBanner() {
  const hiRes = path.join(OUT_DIR, '_preview_2x.png');
  const finalOut = path.join(OUT_DIR, 'codester-preview-590x300.png');
  const args = [
    '-size', '1180x600', 'xc:#FAFAFA',
    ...logoDrawCommands(64, 68, 44),
    '-font', FONT_BOLD, '-pointsize', '24', '-fill', '#09090B',
    '-draw', "text 120,98 'PDFKit Pro'",
    '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#1D4ED8',
    '-draw', "text 64,154 'REACT + VITE + TAILWIND CSS + PDF-LIB'",
    '-font', FONT_BOLD, '-pointsize', '44', '-fill', '#09090B',
    '-draw', "text 64,214 'All-in-One Browser'",
    '-draw', "text 64,266 'PDF Tools SaaS'",
    '-font', FONT_REG, '-pointsize', '19', '-fill', '#52525B',
    '-draw', "text 64,320 '8 working PDF engines running 100% locally.'",
    '-draw', "text 64,350 'Zero server uploads · Zero API keys required.'",

    // Left stat boxes
    '-fill', '#FFFFFF', '-stroke', '#E4E4E7', '-strokewidth', '1.5',
    '-draw', 'roundrectangle 64,404 276,490 12,12',
    '-draw', 'roundrectangle 294,404 506,490 12,12',
    '-stroke', 'none',
    '-font', FONT_BOLD, '-pointsize', '20', '-fill', '#09090B',
    '-draw', "text 82,440 '8 Tools'",
    '-draw', "text 312,440 '100% Client'",
    '-font', FONT_REG, '-pointsize', '14', '-fill', '#71717A',
    '-draw', "text 82,468 'Merge · Split · Compress'",
    '-draw', "text 312,468 'pdf-lib + pdfjs-dist'",

    // Right UI showcase card
    '-fill', '#FFFFFF', '-stroke', '#D4D4D8', '-strokewidth', '1.5',
    '-draw', 'roundrectangle 576,56 1124,544 16,16',
    '-stroke', 'none',
    '-fill', '#F4F4F5', '-draw', 'roundrectangle 596,76 1104,120 8,8',
    '-font', FONT_BOLD, '-pointsize', '15', '-fill', '#09090B',
    '-draw', "text 612,103 '8 Integrated PDF Engines'",
    '-font', FONT_MONO_BOLD, '-pointsize', '13', '-fill', '#1D4ED8',
    '-draw', "text 970,103 '0 KB Uploaded'",
  ];

  const tools = [
    ['Merge PDF', 'Combine & reorder'],
    ['Split PDF', 'Ranges & ZIP burst'],
    ['Compress PDF', 'Lossless & DPI'],
    ['PDF to Images', 'PNG / JPG up to 3x'],
    ['Images to PDF', 'A4 / Letter layout'],
    ['Rotate Pages', '90° matrix editor'],
    ['Watermark', 'Vector overlay'],
    ['Page Numbers', 'Skip-cover format'],
  ];

  tools.forEach(([title, sub], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = 596 + col * 258;
    const ty = 138 + row * 97;

    args.push(
      '-fill', idx === 0 ? '#EFF6FF' : '#FAFAFA',
      '-stroke', idx === 0 ? '#1D4ED8' : '#E4E4E7', '-strokewidth', '1.2',
      '-draw', `roundrectangle ${tx},${ty} ${tx + 244},${ty + 82} 10,10`,
      '-stroke', 'none',
      '-fill', '#1D4ED8', '-draw', `roundrectangle ${tx + 14},${ty + 22} ${tx + 48},${ty + 56} 7,7`,
      '-font', FONT_MONO_BOLD, '-pointsize', '13', '-fill', '#FFFFFF',
      '-draw', `text ${tx + 22},${ty + 44} '0${idx + 1}'`,
      '-font', FONT_BOLD, '-pointsize', '15', '-fill', '#09090B',
      '-draw', `text ${tx + 60},${ty + 37} '${title}'`,
      '-font', FONT_REG, '-pointsize', '13', '-fill', '#71717A',
      '-draw', `text ${tx + 60},${ty + 59} '${sub}'`
    );
  });

  args.push(hiRes);
  runConvert(args);
  runConvert([hiRes, '-resize', '590x300', finalOut]);
  fs.unlinkSync(hiRes);
}

function generateScreenshotHome() {
  const out = path.join(OUT_DIR, 'screenshot-1-home-tools.png');
  const args = [
    '-size', '1280x800', 'xc:#FAFAFA',
    ...buildNavHeaderArgs(1280, 'Tools'),
    '-fill', '#FFFFFF', '-draw', 'rectangle 0,68 1280,457',
    '-fill', '#E4E4E7', '-draw', 'rectangle 0,457 1280,458',

    '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#1D4ED8',
    '-draw', "text 64,124 'Browser-Native PDF Suite · Zero Server Uploads'",
    '-font', FONT_BOLD, '-pointsize', '42', '-fill', '#09090B',
    '-draw', "text 64,180 'Every PDF Tool You Need.'",
    '-draw', "text 64,232 '100% Free, Secure & Fast.'",
    '-font', FONT_REG, '-pointsize', '17', '-fill', '#52525B',
    '-draw', "text 64,282 'Merge, split, compress, convert, rotate, watermark, and number PDF'",
    '-draw', "text 64,308 'documents directly in your browser. Files never leave your device.'",

    '-fill', '#1D4ED8', '-draw', 'roundrectangle 64,344 260,388 8,8',
    '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#FFFFFF',
    '-draw', "text 88,371 'Explore All 8 Tools  ->'",

    '-fill', '#FFFFFF', '-stroke', '#E4E4E7', '-strokewidth', '1.5',
    '-draw', 'roundrectangle 276,344 500,388 8,8',
    '-stroke', 'none', '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#09090B',
    '-draw', "text 296,371 'Open Workspace Dashboard'",

    // Right Quick Launch Panel
    '-fill', '#FAFAFA', '-stroke', '#E4E4E7', '-strokewidth', '1.5',
    '-draw', 'roundrectangle 756,102 1216,416 14,14',
    '-stroke', 'none', '-font', FONT_BOLD, '-pointsize', '17', '-fill', '#09090B',
    '-draw', "text 786,138 'Quick Document Launch'",
    '-font', FONT_REG, '-pointsize', '13', '-fill', '#71717A',
    '-draw', "text 786,160 'Load a PDF here and jump straight into any tool.'",

    '-fill', '#FFFFFF', '-stroke', '#CBD5E1', '-strokewidth', '1.5',
    '-draw', 'roundrectangle 786,182 1190,376 12,12',
    '-stroke', 'none',
    '-font', FONT_BOLD, '-pointsize', '16', '-fill', '#09090B',
    '-draw', "text 882,256 'Drop a PDF to get started'",
    '-font', FONT_REG, '-pointsize', '13', '-fill', '#71717A',
    '-draw', "text 852,282 'Or generate a sample 4-page PDF to test.'",
    '-fill', '#1D4ED8', '-draw', 'roundrectangle 856,306 972,342 8,8',
    '-font', FONT_BOLD, '-pointsize', '13', '-fill', '#FFFFFF',
    '-draw', "text 878,329 'Select PDF'",
    '-fill', '#FFFFFF', '-stroke', '#E4E4E7', '-strokewidth', '1.2',
    '-draw', 'roundrectangle 984,306 1126,342 8,8',
    '-stroke', 'none', '-font', FONT_BOLD, '-pointsize', '13', '-fill', '#27272A',
    '-draw', "text 1002,329 'Load Sample PDF'",

    '-font', FONT_BOLD, '-pointsize', '24', '-fill', '#09090B',
    '-draw', "text 64,512 'All 8 PDF Utilities'",
  ];

  const cards = [
    ['Merge PDF', 'Organize', 'Combine multiple PDFs in order.'],
    ['Split PDF', 'Organize', 'Extract ranges or burst to ZIP.'],
    ['Compress PDF', 'Optimize', 'Shrink size with lossless or DPI.'],
    ['PDF to Images', 'Convert', 'Export crisp PNG or JPG pages.'],
    ['Images to PDF', 'Convert', 'Build formatted A4/Letter PDFs.'],
    ['Rotate & Reorder', 'Organize', 'Rotate 90° and rearrange pages.'],
    ['Add Watermark', 'Edit', 'Stamp vector diagonal overlays.'],
    ['Add Page Numbers', 'Edit', 'Number pages & skip cover.'],
  ];

  cards.forEach(([title, cat, desc], idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const cx = 64 + col * 292;
    const cy = 538 + row * 124;

    args.push(
      '-fill', '#FFFFFF', '-stroke', '#E4E4E7', '-strokewidth', '1.2',
      '-draw', `roundrectangle ${cx},${cy} ${cx + 274},${cy + 108} 12,12`,
      '-stroke', 'none',
      '-font', FONT_BOLD, '-pointsize', '12', '-fill', '#1D4ED8',
      '-draw', `text ${cx + 18},${cy + 28} '${cat}'`,
      '-font', FONT_BOLD, '-pointsize', '16', '-fill', '#09090B',
      '-draw', `text ${cx + 18},${cy + 54} '${title}'`,
      '-font', FONT_REG, '-pointsize', '13', '-fill', '#52525B',
      '-draw', `text ${cx + 18},${cy + 80} '${desc}'`
    );
  });

  args.push(out);
  runConvert(args);
}

function generateScreenshotWorkspace() {
  const out = path.join(OUT_DIR, 'screenshot-2-pdf-workspace.png');
  const args = [
    '-size', '1280x800', 'xc:#FAFAFA',
    ...buildNavHeaderArgs(1280, 'Tools'),
    '-font', FONT_REG, '-pointsize', '14', '-fill', '#52525B',
    '-draw', "text 64,108 '<- All Tools'",
    '-font', FONT_BOLD, '-pointsize', '30', '-fill', '#09090B',
    '-draw', "text 64,148 'Split PDF — Visual Page Extractor'",
    '-font', FONT_REG, '-pointsize', '15', '-fill', '#52525B',
    '-draw', "text 64,176 'Click page thumbnails to extract custom pages or split every page into a ZIP archive.'",
    '-fill', '#E4E4E7', '-draw', 'rectangle 64,198 1216,199',

    '-fill', '#FFFFFF', '-stroke', '#E4E4E7', '-strokewidth', '1.2',
    '-draw', 'roundrectangle 64,220 812,286 12,12',
    '-stroke', 'none',
    '-font', FONT_BOLD, '-pointsize', '15', '-fill', '#09090B',
    '-draw', "text 86,249 'quarterly-financial-report-2026.pdf'",
    '-font', FONT_MONO, '-pointsize', '13', '-fill', '#71717A',
    '-draw', "text 86,270 '8 pages · 1.4 MB'",
  ];

  const selectedSet = new Set([0, 1, 3, 5]);
  for (let i = 0; i < 8; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const px = 64 + col * 190;
    const py = 304 + row * 230;
    const isSel = selectedSet.has(i);

    args.push(
      '-fill', '#FFFFFF',
      '-stroke', isSel ? '#1D4ED8' : '#E4E4E7',
      '-strokewidth', isSel ? '2.5' : '1.2',
      '-draw', `roundrectangle ${px},${py} ${px + 176},${py + 214} 12,12`,
      '-stroke', 'none',
      '-fill', '#F4F4F5', '-draw', `roundrectangle ${px + 12},${py + 12} ${px + 164},${py + 174} 6,6`,
      '-fill', '#FFFFFF', '-draw', `rectangle ${px + 24},${py + 22} ${px + 152},${py + 164}`,
      '-fill', '#1D4ED8', '-draw', `rectangle ${px + 34},${py + 34} ${px + 102},${py + 39}`,
      '-fill', '#CBD5E1',
      '-draw', `rectangle ${px + 34},${py + 52} ${px + 142},${py + 57}`,
      '-draw', `rectangle ${px + 34},${py + 66} ${px + 142},${py + 71}`,
      '-draw', `rectangle ${px + 34},${py + 80} ${px + 142},${py + 85}`,
      '-draw', `rectangle ${px + 34},${py + 94} ${px + 114},${py + 99}`,
      '-font', FONT_MONO_BOLD, '-pointsize', '12', '-fill', '#09090B',
      '-draw', `text ${px + 14},${py + 198} 'Page ${i + 1}'`
    );

    if (isSel) {
      args.push(
        '-font', FONT_BOLD, '-pointsize', '12', '-fill', '#1D4ED8',
        '-draw', `text ${px + 108},${py + 198} 'Selected'`
      );
    }
  }

  // Right sidebar
  args.push(
    '-fill', '#FFFFFF', '-stroke', '#E4E4E7', '-strokewidth', '1.2',
    '-draw', 'roundrectangle 840,220 1216,644 14,14',
    '-stroke', 'none',
    '-font', FONT_BOLD, '-pointsize', '17', '-fill', '#09090B',
    '-draw', "text 866,258 'Split Mode'"
  );

  const modes = ['Click Pages', 'Page Range', 'Every Page (ZIP)', 'Fixed Interval'];
  modes.forEach((m, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const mx = 866 + col * 168;
    const my = 278 + row * 48;
    const active = idx === 0;
    args.push(
      '-fill', active ? '#EFF6FF' : '#FFFFFF',
      '-stroke', active ? '#1D4ED8' : '#E4E4E7', '-strokewidth', '1.2',
      '-draw', `roundrectangle ${mx},${my} ${mx + 156},${my + 38} 8,8`,
      '-stroke', 'none',
      '-font', FONT_BOLD, '-pointsize', '13', '-fill', active ? '#1E40AF' : '#3F3F46',
      '-draw', `text ${mx + 14},${my + 24} '${m}'`
    );
  });

  args.push(
    '-font', FONT_REG, '-pointsize', '13', '-fill', '#52525B',
    '-draw', "text 866,404 'Selected 4 of 8 pages. Click thumbnails'",
    '-draw', "text 866,424 'on the left to toggle inclusion.'",
    '-fill', '#1D4ED8', '-draw', 'roundrectangle 866,452 1190,498 8,8',
    '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#FFFFFF',
    '-draw', "text 948,480 'Extract Selected Pages'",

    '-fill', '#ECFDF5', '-stroke', '#A7F3D0', '-strokewidth', '1.2',
    '-draw', 'roundrectangle 866,518 1190,614 10,10',
    '-stroke', 'none',
    '-font', FONT_BOLD, '-pointsize', '13', '-fill', '#065F46',
    '-draw', "text 884,545 'Split complete'",
    '-font', FONT_MONO, '-pointsize', '12', '-fill', '#065F46',
    '-draw', "text 884,566 'Extracted 4 pages · 682 KB'",
    '-fill', '#047857', '-draw', 'roundrectangle 884,578 1172,604 6,6',
    '-font', FONT_BOLD, '-pointsize', '12', '-fill', '#FFFFFF',
    '-draw', "text 936,595 'Download report-extracted.pdf'",
    out
  );

  runConvert(args);
}

function generateScreenshotDashboard() {
  const out = path.join(OUT_DIR, 'screenshot-3-dashboard.png');
  const args = [
    '-size', '1280x800', 'xc:#FAFAFA',
    ...buildNavHeaderArgs(1280, 'Dashboard'),
    '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#1D4ED8',
    '-draw', "text 64,114 'Local Workspace'",
    '-font', FONT_BOLD, '-pointsize', '32', '-fill', '#09090B',
    '-draw', "text 64,152 'Processing Dashboard'",
    '-font', FONT_REG, '-pointsize', '14', '-fill', '#52525B',
    '-draw', "text 64,178 'Activity metrics stored strictly in your browser localStorage.'",
  ];

  const kpis = [
    ['Completed Jobs', '24', '#09090B'],
    ['Pages Processed', '186', '#09090B'],
    ['Local Volume Processed', '42.8 MB', '#09090B'],
    ['Net Bytes Saved', '18.4 MB', '#047857'],
  ];

  kpis.forEach(([label, val, color], idx) => {
    const kx = 64 + idx * 292;
    const ky = 210;
    args.push(
      '-fill', '#FFFFFF', '-stroke', '#E4E4E7', '-strokewidth', '1.2',
      '-draw', `roundrectangle ${kx},${ky} ${kx + 274},${ky + 102} 12,12`,
      '-stroke', 'none',
      '-font', FONT_REG, '-pointsize', '13', '-fill', '#71717A',
      '-draw', `text ${kx + 20},${ky + 34} '${label}'`,
      '-font', FONT_MONO_BOLD, '-pointsize', '28', '-fill', color,
      '-draw', `text ${kx + 20},${ky + 76} '${val}'`
    );
  });

  args.push(
    '-font', FONT_BOLD, '-pointsize', '18', '-fill', '#09090B',
    '-draw', "text 64,358 'Recent Local Operations'",
    '-fill', '#FFFFFF', '-stroke', '#E4E4E7', '-strokewidth', '1.2',
    '-draw', 'roundrectangle 64,378 1216,738 12,12',
    '-stroke', 'none',
    '-fill', '#F4F4F5', '-draw', 'rectangle 65,379 1215,423',
    '-font', FONT_BOLD, '-pointsize', '13', '-fill', '#52525B',
    '-draw', "text 88,406 'Tool'",
    '-draw', "text 280,406 'Output File'",
    '-draw', "text 690,406 'Pages'",
    '-draw', "text 820,406 'Input'",
    '-draw', "text 960,406 'Output'",
    '-draw', "text 1100,406 'When'"
  );

  const rows = [
    ['Compress PDF', 'annual-report-compressed.pdf', '24', '8.4 MB', '2.1 MB', '2m ago'],
    ['Merge PDF', 'client-onboarding-pack.pdf', '18', '4.2 MB', '4.1 MB', '14m ago'],
    ['Split PDF', 'q4-invoices-pages.zip', '12', '3.1 MB', '3.0 MB', '1h ago'],
    ['Add Watermark', 'nda-agreement-watermarked.pdf', '6', '920 KB', '932 KB', '3h ago'],
    ['Images to PDF', 'receipts-march-2026.pdf', '9', '6.8 MB', '2.4 MB', '5h ago'],
  ];

  rows.forEach((row, idx) => {
    const ry = 423 + idx * 62;
    args.push(
      '-fill', '#E4E4E7', '-draw', `rectangle 64,${ry} 1216,${ry + 1}`,
      '-font', FONT_BOLD, '-pointsize', '14', '-fill', '#1D4ED8',
      '-draw', `text 88,${ry + 36} '${row[0]}'`,
      '-fill', '#09090B',
      '-draw', `text 280,${ry + 36} '${row[1]}'`,
      '-font', FONT_MONO, '-pointsize', '13', '-fill', '#3F3F46',
      '-draw', `text 698,${ry + 36} '${row[2]}'`,
      '-draw', `text 820,${ry + 36} '${row[3]}'`,
      '-fill', '#09090B',
      '-draw', `text 960,${ry + 36} '${row[4]}'`,
      '-fill', '#71717A',
      '-draw', `text 1100,${ry + 36} '${row[5]}'`
    );
  });

  args.push(out);
  runConvert(args);
}

function generateSellerCover() {
  const out = path.join(OUT_DIR, 'seller-profile-cover-1200x400.png');
  const args = ['-size', '1200x400', 'xc:#0F172A', '-stroke', 'rgba(255,255,255,0.06)', '-strokewidth', '1'];

  for (let x = 0; x <= 1200; x += 48) {
    args.push('-draw', `line ${x},0 ${x},400`);
  }
  for (let y = 0; y <= 400; y += 48) {
    args.push('-draw', `line 0,${y} 1200,${y}`);
  }

  args.push(
    '-stroke', '#334155', '-strokewidth', '1.5', '-fill', '#1E293B',
    '-draw', 'roundrectangle 878,98 1098,358 14,14',
    '-stroke', 'none', '-fill', '#1D4ED8',
    '-draw', 'roundrectangle 830,62 1050,322 14,14',
    '-fill', '#FFFFFF', '-draw', 'roundrectangle 856,90 1024,104 4,4',
    '-fill', '#93C5FD',
    '-draw', 'roundrectangle 856,120 986,129 4,4',
    '-draw', 'roundrectangle 856,140 1008,149 4,4',
    '-draw', 'roundrectangle 856,160 968,169 4,4',
    ...logoDrawCommands(72, 92, 42),
    '-font', FONT_BOLD, '-pointsize', '22', '-fill', '#FFFFFF',
    '-draw', "text 126,121 'PDFKit Pro Studio'",
    '-font', FONT_BOLD, '-pointsize', '38', '-fill', '#F8FAFC',
    '-draw', "text 72,200 'Browser-First Web Utilities'",
    '-font', FONT_REG, '-pointsize', '18', '-fill', '#94A3B8',
    '-draw', "text 72,244 'Clean React, Vite & Tailwind CSS templates engineered for zero-backend speed.'",
    '-font', FONT_MONO, '-pointsize', '14', '-fill', '#60A5FA',
    '-draw', "text 72,304 'React 19 · TypeScript · Tailwind v4 · Client-Side Processing'",
    out
  );

  runConvert(args);
}

async function buildBundleZip() {
  const zip = new JSZip();
  const files = [
    'codester-icon-200x200.png',
    'codester-icon-512x512.png',
    'codester-preview-590x300.png',
    'screenshot-1-home-tools.png',
    'screenshot-2-pdf-workspace.png',
    'screenshot-3-dashboard.png',
    'seller-profile-cover-1200x400.png',
    'seller-profile-picture.jpg',
    'pdfkit-pro-source.zip',
  ];

  for (const fname of files) {
    const abs = path.join(OUT_DIR, fname);
    if (fs.existsSync(abs)) {
      zip.file(fname, fs.readFileSync(abs));
    }
  }

  const buf = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });
  fs.writeFileSync(path.join(OUT_DIR, 'pdfkit-pro-all-codester-assets.zip'), buf);
  console.log('Generated all static Codester assets and master bundle ZIP!');
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const srcPortrait = path.join(ROOT, 'src', 'assets', 'images', 'codester_profile_picture_1796329901670.jpg');
  const dstPortrait = path.join(OUT_DIR, 'seller-profile-picture.jpg');
  if (fs.existsSync(srcPortrait)) {
    fs.copyFileSync(srcPortrait, dstPortrait);
  }
  generatePreviewBanner();
  generateScreenshotHome();
  generateScreenshotWorkspace();
  generateScreenshotDashboard();
  generateSellerCover();
  await buildBundleZip();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
