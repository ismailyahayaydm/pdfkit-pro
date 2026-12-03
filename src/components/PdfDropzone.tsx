import React, { useRef, useState } from 'react';
import { FilePlus2, Upload } from 'lucide-react';
import { createSamplePdf } from '../lib/pdfEngine';

interface PdfDropzoneProps {
  accept?: string;
  multiple?: boolean;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  onFilesSelected: (files: File[]) => void;
  allowSamplePdf?: boolean;
  sampleTitle?: string;
  compact?: boolean;
}

export function PdfDropzone({
  accept = '.pdf,application/pdf',
  multiple = false,
  title = 'Drop your PDF file here',
  subtitle = 'Processed locally in your browser. Files never leave your device.',
  buttonLabel = 'Choose File',
  onFilesSelected,
  allowSamplePdf = true,
  sampleTitle,
  compact = false,
}: PdfDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [generatingSample, setGeneratingSample] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    onFilesSelected(multiple ? files : [files[0]]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleLoadSample = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setGeneratingSample(true);
    try {
      const pdfBytes = await createSamplePdf(sampleTitle ?? 'PDFKit Pro — Sample Document', 4);
      const file = new File([new Uint8Array(pdfBytes)], 'sample-quarterly-report.pdf', {
        type: 'application/pdf',
      });
      onFilesSelected([file]);
    } finally {
      setGeneratingSample(false);
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`group relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors cursor-pointer ${
        compact ? 'px-5 py-7' : 'px-6 py-12 sm:py-16'
      } ${
        isDragging
          ? 'border-blue-700 bg-blue-50/70'
          : 'border-zinc-300 bg-white hover:border-blue-600 hover:bg-zinc-50/80'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />

      <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-blue-700 transition-transform duration-150 group-hover:scale-105">
        <Upload className="h-5 w-5" />
      </div>

      <p className="mt-4 font-display text-base sm:text-lg font-semibold text-zinc-950 text-center">
        {title}
      </p>
      <p className="mt-1.5 max-w-md text-center text-sm text-zinc-600">
        {subtitle}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <span className="inline-flex h-10 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition-colors group-hover:bg-blue-800 whitespace-nowrap">
          {buttonLabel}
        </span>

        {allowSamplePdf && (
          <button
            type="button"
            disabled={generatingSample}
            onClick={handleLoadSample}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <FilePlus2 className="h-4 w-4 text-zinc-500" />
            {generatingSample ? 'Generating...' : 'Load Sample PDF'}
          </button>
        )}
      </div>
    </div>
  );
}
