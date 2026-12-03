export interface ProcessingHistoryItem {
  id: string;
  toolSlug: string;
  toolName: string;
  inputFilename: string;
  outputFilename: string;
  inputBytes: number;
  outputBytes: number;
  pagesProcessed: number;
  createdAt: string;
}

const STORAGE_KEY = 'pdfkit_pro_history_v1';

export function getProcessingHistory(): ProcessingHistoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordProcessingJob(
  entry: Omit<ProcessingHistoryItem, 'id' | 'createdAt'>
): ProcessingHistoryItem {
  const newItem: ProcessingHistoryItem = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  try {
    const existing = getProcessingHistory();
    const updated = [newItem, ...existing].slice(0, 100);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues gracefully
  }
  return newItem;
}

export function deleteHistoryItem(id: string): ProcessingHistoryItem[] {
  const updated = getProcessingHistory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function clearProcessingHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
