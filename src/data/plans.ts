export interface PricingTier {
  id: 'free' | 'pro' | 'team';
  audience: string;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  summary: string;
  ctaLabel: string;
  highlighted?: boolean;
  specs: {
    label: string;
    value: string;
  }[];
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'free',
    audience: 'For individuals & everyday tasks',
    name: 'Community Free',
    monthlyPrice: 0,
    annualPrice: 0,
    summary: 'Complete access to all 8 browser-based PDF tools with local processing and zero account requirements.',
    ctaLabel: 'Launch Free Tools',
    specs: [
      { label: 'Included PDF Tools', value: 'All 8 Tools' },
      { label: 'Processing Location', value: '100% Local Browser' },
      { label: 'Max File Size', value: 'Browser Memory' },
      { label: 'Watermarks Added', value: 'None' },
      { label: 'Local History Log', value: 'Up to 100 jobs' },
    ],
  },
  {
    id: 'pro',
    audience: 'For consultants & power users',
    name: 'Pro Studio',
    monthlyPrice: 12,
    annualPrice: 9,
    summary: 'Built for high-volume workflows requiring batch presets, custom branding templates, and priority support.',
    ctaLabel: 'Select Pro Studio',
    highlighted: true,
    specs: [
      { label: 'Included PDF Tools', value: 'All 8 Tools + Presets' },
      { label: 'Processing Location', value: '100% Local Browser' },
      { label: 'Image Export DPI', value: 'Up to 3x Print' },
      { label: 'Saved Watermark Profiles', value: 'Unlimited' },
      { label: 'Commercial License', value: 'Single Seat' },
    ],
  },
  {
    id: 'team',
    audience: 'For agencies & legal teams',
    name: 'Team Workspace',
    monthlyPrice: 39,
    annualPrice: 29,
    summary: 'Standardize document workflows across your organization with shared watermark standards and multi-seat licensing.',
    ctaLabel: 'Select Team Workspace',
    specs: [
      { label: 'Included PDF Tools', value: 'All 8 Tools + Presets' },
      { label: 'Processing Location', value: 'Zero-Upload Local' },
      { label: 'Team Seats Included', value: 'Up to 15 Users' },
      { label: 'Custom Brand Logo & Theme', value: 'Included' },
      { label: 'Deployment Support', value: 'Dedicated Docs' },
    ],
  },
];

export const COMPARISON_ROWS = [
  {
    feature: 'Merge, Split, Rotate & Reorder',
    free: 'Unlimited',
    pro: 'Unlimited',
    team: 'Unlimited',
  },
  {
    feature: 'Lossless & Raster Compression',
    free: 'Standard + High',
    pro: 'Standard + High',
    team: 'Standard + High',
  },
  {
    feature: 'PDF to PNG / JPG Export',
    free: 'Up to 3x DPI',
    pro: 'Up to 3x DPI',
    team: 'Up to 3x DPI',
  },
  {
    feature: 'Batch ZIP Archives',
    free: 'Included',
    pro: 'Included',
    team: 'Included',
  },
  {
    feature: 'Zero-Upload Privacy Guarantee',
    free: '100% Local',
    pro: '100% Local',
    team: '100% Local',
  },
  {
    feature: 'White-Label Deployment Rights',
    free: 'Personal Use',
    pro: 'Single Brand',
    team: 'Multi-Client',
  },
];
