/// <reference types="@electron-forge/plugin-vite/forge-vite-env" />

// Extend the global window interface
declare global {
  interface Window {
    electronAPI: {
      authorize: () => Promise<{ success: boolean; token?: string; error?: string }>;
      listFiles: () => Promise<{ success: boolean; files?: string[]; error?: string }>;
    };
  }
}

export {};