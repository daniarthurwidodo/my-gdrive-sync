import { contextBridge, ipcRenderer } from 'electron';

// Define the API interface
interface ElectronAPI {
  selectFolder: () => Promise<{ success: boolean; folderPath?: string; error?: string }>;
  scanFolder: (folderPath: string) => Promise<{ success: boolean; fileCount?: number; files?: string[]; error?: string }>;
  initializeSync: (folderPath: string) => Promise<{ success: boolean; error?: string }>;
  authorize: () => Promise<{ success: boolean; token?: string; error?: string }>;
  listFiles: () => Promise<{ success: boolean; files?: string[]; error?: string }>;
  manualSync: () => Promise<{ success: boolean; error?: string }>;
  getLastSyncTime: () => Promise<{ success: boolean; lastSyncTime?: string; error?: string }>;
}

// Create the API object
const api: ElectronAPI = {
  selectFolder: () => ipcRenderer.invoke('selectFolder'),
  scanFolder: (folderPath: string) => ipcRenderer.invoke('scanFolder', folderPath),
  initializeSync: (folderPath: string) => ipcRenderer.invoke('initializeSync', folderPath),
  authorize: () => ipcRenderer.invoke('authorize'),
  listFiles: () => ipcRenderer.invoke('listFiles'),
  manualSync: () => ipcRenderer.invoke('manualSync'),
  getLastSyncTime: () => ipcRenderer.invoke('getLastSyncTime'),
};

// Expose the API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', api);

// Export the type for use in TypeScript files
export type { ElectronAPI };
