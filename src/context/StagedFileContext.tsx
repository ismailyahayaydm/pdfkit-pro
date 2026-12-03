import React, { createContext, useContext, useState } from 'react';

interface StagedFileContextValue {
  stagedFiles: File[];
  setStagedFiles: (files: File[]) => void;
  consumeStagedFiles: () => File[];
}

const StagedFileContext = createContext<StagedFileContextValue | null>(null);

export function StagedFileProvider({ children }: { children: React.ReactNode }) {
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);

  const consumeStagedFiles = () => {
    const current = stagedFiles;
    if (current.length > 0) {
      setStagedFiles([]);
    }
    return current;
  };

  return (
    <StagedFileContext.Provider value={{ stagedFiles, setStagedFiles, consumeStagedFiles }}>
      {children}
    </StagedFileContext.Provider>
  );
}

export function useStagedFiles() {
  const ctx = useContext(StagedFileContext);
  if (!ctx) {
    throw new Error('useStagedFiles must be used inside StagedFileProvider');
  }
  return ctx;
}
