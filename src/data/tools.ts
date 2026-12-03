export type ToolCategory = 'organize' | 'optimize' | 'convert' | 'edit';

export interface PdfToolDefinition {
  slug: string;
  path: string;
  name: string;
  shortDesc: string;
  longDesc: string;
  category: ToolCategory;
  categoryLabel: string;
  engineLabel: string;
  accepts: string;
  featured?: boolean;
}

export const PDF_TOOLS: PdfToolDefinition[] = [
  {
    slug: 'merge',
    path: '/tools/merge',
    name: 'Merge PDF',
    shortDesc: 'Combine multiple PDF documents into one ordered file.',
    longDesc: 'Upload two or more PDFs, reorder pages or documents visually, and export a single merged document.',
    category: 'organize',
    categoryLabel: 'Organize',
    engineLabel: 'pdf-lib · Multi-file',
    accepts: '.pdf,application/pdf',
    featured: true,
  },
  {
    slug: 'split',
    path: '/tools/split',
    name: 'Split PDF',
    shortDesc: 'Extract page ranges or burst every page into separate files.',
    longDesc: 'Pick specific pages from live thumbnails, extract ranges like 1-3, 5, or download every page in a ZIP archive.',
    category: 'organize',
    categoryLabel: 'Organize',
    engineLabel: 'pdf-lib · Range & ZIP',
    accepts: '.pdf,application/pdf',
    featured: true,
  },
  {
    slug: 'compress',
    path: '/tools/compress',
    name: 'Compress PDF',
    shortDesc: 'Shrink PDF file size via lossless or raster optimization.',
    longDesc: 'Reduce bloated PDFs using object-stream packing or configurable DPI re-encoding with real byte-savings metrics.',
    category: 'optimize',
    categoryLabel: 'Optimize',
    engineLabel: 'pdf-lib + Canvas',
    accepts: '.pdf,application/pdf',
    featured: true,
  },
  {
    slug: 'pdf-to-images',
    path: '/tools/pdf-to-images',
    name: 'PDF to Images',
    shortDesc: 'Render PDF pages as crisp PNG or JPG assets at up to 3x DPI.',
    longDesc: 'Convert every page or selected pages into high-resolution images with individual download or batch ZIP export.',
    category: 'convert',
    categoryLabel: 'Convert',
    engineLabel: 'pdfjs-dist · PNG / JPG',
    accepts: '.pdf,application/pdf',
  },
  {
    slug: 'images-to-pdf',
    path: '/tools/images-to-pdf',
    name: 'Images to PDF',
    shortDesc: 'Turn JPG, PNG, and WebP photos into a formatted PDF.',
    longDesc: 'Arrange multiple images, choose Fit, A4, or US Letter sizing with custom margins, and build a clean PDF.',
    category: 'convert',
    categoryLabel: 'Convert',
    engineLabel: 'pdf-lib · Layout Engine',
    accepts: 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',
  },
  {
    slug: 'rotate',
    path: '/tools/rotate',
    name: 'Rotate & Reorder',
    shortDesc: 'Rotate individual pages, change page order, or remove pages.',
    longDesc: 'Inspect live page thumbnails, rotate single pages or the entire file by 90° or 180°, reorder, and export.',
    category: 'organize',
    categoryLabel: 'Organize',
    engineLabel: 'pdf-lib · Page Matrix',
    accepts: '.pdf,application/pdf',
  },
  {
    slug: 'watermark',
    path: '/tools/watermark',
    name: 'Add Watermark',
    shortDesc: 'Stamp custom diagonal, tiled, or footer vector watermarks.',
    longDesc: 'Preview live text watermarks on your pages with full control over opacity, color, font size, and rotation.',
    category: 'edit',
    categoryLabel: 'Edit',
    engineLabel: 'pdf-lib · Vector Text',
    accepts: '.pdf,application/pdf',
  },
  {
    slug: 'page-numbers',
    path: '/tools/page-numbers',
    name: 'Add Page Numbers',
    shortDesc: 'Insert formatted page numbering across your document.',
    longDesc: 'Choose placement, numbering format (Page 1 of N, 1 / N), starting index, and skip-cover options.',
    category: 'edit',
    categoryLabel: 'Edit',
    engineLabel: 'pdf-lib · Typography',
    accepts: '.pdf,application/pdf',
  },
];

export function getToolBySlug(slug: string): PdfToolDefinition | undefined {
  return PDF_TOOLS.find((t) => t.slug === slug);
}
