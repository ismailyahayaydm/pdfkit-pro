export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="8" fill="#1D4ED8" />
        <path
          d="M11 8.5h9.5L26 14v13.5a1.5 1.5 0 0 1-1.5 1.5h-13.5a1.5 1.5 0 0 1-1.5-1.5V10A1.5 1.5 0 0 1 11 8.5Z"
          fill="#FFFFFF"
        />
        <path d="M20.5 8.5V14H26" fill="#DBEAFE" />
        <path
          d="M13.5 18.5h9M13.5 22.5h6.5"
          stroke="#1D4ED8"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-zinc-950">
        PDFKit Pro
      </span>
    </span>
  );
}
