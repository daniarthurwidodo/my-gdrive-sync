import { ApiResponse } from '../utils';

export interface FileData {
  id: string;
  name: string;
}

export interface AuthResult {
  token: string;
}

export interface ListFilesResult {
  files: string[];
}

/**
 * Type-safe wrapper for Electron IPC calls
 */
export class GoogleDriveService {
  /**
   * Initiate Google Drive authentication flow
   */
  static async authorize(): Promise<ApiResponse<AuthResult>> {
    try {
      const result = await window.electronAPI.authorize();
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Authentication failed'
      };
    }
  }

  /**
   * List files from Google Drive
   */
  static async listFiles(): Promise<ApiResponse<ListFilesResult>> {
    try {
      const result = await window.electronAPI.listFiles();
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list files'
      };
    }
  }

  /**
   * Manually trigger sync operation
   */
  static async manualSync(): Promise<ApiResponse<{}>> {
    try {
      const result = await window.electronAPI.manualSync();
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sync'
      };
    }
  }

  /**
   * Get the last sync time
   */
  static async getLastSyncTime(): Promise<ApiResponse<{ lastSyncTime: string | null }>> {
    try {
      const result = await window.electronAPI.getLastSyncTime();
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get last sync time'
      };
    }
  }

  /**
   * Open folder selection dialog
   */
  static async selectFolder(): Promise<ApiResponse<{ folderPath: string }>> {
    try {
      const result = await window.electronAPI.selectFolder();
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to select folder'
      };
    }
  }

  /**
   * Scan folder for files
   */
  static async scanFolder(folderPath: string): Promise<ApiResponse<{ fileCount: number; files: string[] }>> {
    try {
      const result = await window.electronAPI.scanFolder(folderPath);
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to scan folder'
      };
    }
  }

  /**
   * Initialize sync service with folder
   */
  static async initializeSync(folderPath: string): Promise<ApiResponse<{}>> {
    try {
      const result = await window.electronAPI.initializeSync(folderPath);
      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to initialize sync'
      };
    }
  }
}