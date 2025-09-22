import fs from 'fs';
import path from 'path';
import { homedir } from 'os';
import chokidar from 'chokidar';
import crypto from 'crypto';
import { getDriveClient } from './gdriveAuth';

interface FileMetadata {
  lastModified: number;
  size: number;
  hash: string;
  lastSynced?: Date;
}

export class SyncService {
  private localSyncPath: string;
  private driveFolderId: string | null = null;
  private watcher: chokidar.FSWatcher | null = null;
  private syncInterval: NodeJS.Timeout | null = null;
  private lastSyncTime: Date | null = null;
  private syncedFiles: string[] = [];
  private autoSyncInterval: NodeJS.Timeout | null = null;
  private fileMetadata: Map<string, FileMetadata> = new Map();
  private metadataFilePath: string;

  constructor(localSyncPath?: string) {
    if (localSyncPath) {
      // Use provided path
      this.localSyncPath = localSyncPath;
    } else {
      // Fallback to desktop (for backward compatibility)
      this.localSyncPath = this.getDesktopSyncPath();
      this.ensureLocalSyncFolder();
    }

    this.metadataFilePath = path.join(this.localSyncPath, '.sync-metadata.json');
    this.loadMetadata();
  }

  /**
   * Get the desktop path for the sync folder across different platforms
   */
  private getDesktopSyncPath(): string {
    const homeDir = homedir();
    let desktopPath: string;

    switch (process.platform) {
      case 'win32':
        // Windows: Desktop folder
        desktopPath = path.join(homeDir, 'Desktop');
        break;
      case 'darwin':
        // macOS: Desktop folder
        desktopPath = path.join(homeDir, 'Desktop');
        break;
      case 'linux':
        // Linux: Desktop folder (most distributions use this)
        desktopPath = path.join(homeDir, 'Desktop');
        break;
      default:
        // Fallback to home directory for unknown platforms
        desktopPath = homeDir;
        break;
    }

    return path.join(desktopPath, 'electron_sync');
  }

  /**
   * Ensure the local sync folder exists
   */
  private ensureLocalSyncFolder(): void {
    if (!fs.existsSync(this.localSyncPath)) {
      fs.mkdirSync(this.localSyncPath, { recursive: true });
    }
  }

  /**
   * Create the sync folder in Google Drive
   */
  async createDriveSyncFolder(): Promise<string> {
    try {
      const drive = getDriveClient();
      
      // Check if folder already exists
      const response = await drive.files.list({
        q: "name='electron_sync' and mimeType='application/vnd.google-apps.folder'",
        fields: 'files(id, name)',
      });

      if (response.data.files && response.data.files.length > 0) {
        this.driveFolderId = response.data.files[0].id || null;
        return this.driveFolderId;
      }

      // Create new folder
      const fileMetadata = {
        name: 'electron_sync',
        mimeType: 'application/vnd.google-apps.folder',
      };

      const createResponse = await drive.files.create({
        requestBody: fileMetadata,
        fields: 'id',
      });

      this.driveFolderId = createResponse.data.id || null;
      return this.driveFolderId;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Upload a file to Google Drive (only if changed)
   */
  private async uploadFileToDrive(filePath: string): Promise<boolean> {
    if (!this.driveFolderId) {
      throw new Error('Google Drive folder not created');
    }

    try {
      const fileName = path.basename(filePath);
      const fileExt = path.extname(filePath).toLowerCase();

      console.log(`Processing file: ${fileName} (extension: ${fileExt})`);

      // Skip metadata file
      if (fileName === '.sync-metadata.json') {
        console.log('Skipping metadata file');
        return false;
      }

      // Get current file metadata
      const currentMetadata = this.getFileMetadata(filePath);
      console.log(`File metadata for ${fileName}:`, {
        size: currentMetadata.size,
        lastModified: new Date(currentMetadata.lastModified).toISOString(),
        hash: currentMetadata.hash.substring(0, 8) + '...'
      });

      // Check if file has changed
      if (!this.hasFileChanged(fileName, currentMetadata)) {
        console.log(`File ${fileName} hasn't changed, skipping upload`);
        return false;
      }

      console.log(`File ${fileName} has changed, uploading to Google Drive`);

      const drive = getDriveClient();

      // Check if file already exists in Drive
      const existingFiles = await drive.files.list({
        q: `name='${fileName}' and '${this.driveFolderId}' in parents`,
        fields: 'files(id, name)',
      });

      const media = {
        mimeType: this.getMimeType(filePath),
        body: fs.createReadStream(filePath),
      };

      const fileMetadata = {
        name: fileName,
        parents: [this.driveFolderId],
      };

      if (existingFiles.data.files && existingFiles.data.files.length > 0) {
        // Update existing file - don't include parents in update
        const fileId = existingFiles.data.files[0].id;
        await drive.files.update({
          fileId: fileId,
          requestBody: { name: fileName }, // Only update name, not parents
          media: media,
        });
      } else {
        // Upload new file
        await drive.files.create({
          requestBody: fileMetadata,
          media: media,
        });
      }

      // Update metadata after successful upload
      this.updateFileMetadata(fileName, currentMetadata);
      return true;
    } catch (error) {
      // Error handling is done at a higher level
      throw error;
    }
  }

  /**
   * Get MIME type for a file
   */
  private getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes: { [key: string]: string } = {
      '.txt': 'text/plain',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.ppt': 'application/vnd.ms-powerpoint',
      '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.mp3': 'audio/mpeg',
      '.mp4': 'video/mp4',
      '.mcd': 'application/octet-stream', // MicroCAD drawing files
      '.dwg': 'application/octet-stream', // AutoCAD drawing files
      '.dxf': 'application/octet-stream', // Drawing exchange format
    };

    return mimeTypes[ext] || 'application/octet-stream';
  }

  /**
   * Start watching for file changes
   */
  startWatching(): void {
    // Watch local folder for changes with enhanced options for better .mcd detection
    this.watcher = chokidar.watch(this.localSyncPath, {
      ignored: /(^|[\/\\])\../, // ignore dotfiles (but not .mcd files)
      persistent: true,
      ignoreInitial: true,
      usePolling: process.platform === 'win32', // Use polling on Windows for better reliability
      interval: 1000, // Poll every second if using polling
      binaryInterval: 1000, // Poll binary files every second
      ignorePermissionErrors: false,
      depth: 0, // Only watch files in the root folder
    });

    console.log(`Starting file watcher for: ${this.localSyncPath} (polling: ${process.platform === 'win32'})`);

    this.watcher
      .on('add', (filePath) => {
        console.log(`File added: ${filePath}`);
        this.handleLocalFileAdd(filePath);
      })
      .on('change', (filePath) => {
        console.log(`File changed: ${filePath}`);
        this.handleLocalFileChange(filePath);
      })
      .on('unlink', (filePath) => {
        console.log(`File deleted: ${filePath}`);
        this.handleLocalFileDelete(filePath);
      })
      .on('error', (error) => {
        console.error('File watcher error:', error);
      })
      .on('ready', () => {
        console.log('File watcher is ready and monitoring for changes');
      });

    // Poll Google Drive for changes periodically
    this.syncInterval = setInterval(() => {
      this.checkDriveChanges();
    }, 30000); // Check every 30 seconds

    // Additional polling for change detection as backup (especially for binary files like .mcd)
    this.startPollingForChanges();
  }

  /**
   * Start additional polling for file changes (backup for file watcher)
   */
  private startPollingForChanges(): void {
    setInterval(async () => {
      try {
        if (!this.driveFolderId) return;

        const files = fs.readdirSync(this.localSyncPath);

        for (const file of files) {
          const filePath = path.join(this.localSyncPath, file);
          const stats = fs.statSync(filePath);

          if (stats.isFile() && file !== '.sync-metadata.json') {
            const currentMetadata = this.getFileMetadata(filePath);

            if (this.hasFileChanged(file, currentMetadata)) {
              console.log(`Polling detected change in: ${file}`);
              await this.handleLocalFileChange(filePath);
            }
          }
        }
      } catch (error) {
        console.error('Error during polling for changes:', error);
      }
    }, 5000); // Poll every 5 seconds
  }

  /**
   * Stop watching for file changes
   */
  stopWatching(): void {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }

    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }

    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
      this.autoSyncInterval = null;
    }
  }

  /**
   * Handle local file addition
   */
  private async handleLocalFileAdd(filePath: string): Promise<void> {
    const wasUploaded = await this.uploadFileToDrive(filePath);
    if (wasUploaded) {
      this.addToSyncedFiles(path.basename(filePath));
      this.updateLastSyncTime();
    }
  }

  /**
   * Handle local file change
   */
  private async handleLocalFileChange(filePath: string): Promise<void> {
    const wasUploaded = await this.uploadFileToDrive(filePath);
    if (wasUploaded) {
      this.addToSyncedFiles(path.basename(filePath));
      this.updateLastSyncTime();
    }
  }

  /**
   * Handle local file deletion
   */
  private async handleLocalFileDelete(filePath: string): Promise<void> {
    // TODO: Delete file from Google Drive
    // For now, we're not using the filePath parameter
    void filePath;
  }

  /**
   * Check for changes in Google Drive
   */
  private async checkDriveChanges(): Promise<void> {
    if (!this.driveFolderId) {
      return;
    }

    // TODO: Implement Google Drive change detection
  }

  /**
   * Get the local sync path
   */
  getLocalSyncPath(): string {
    return this.localSyncPath;
  }

  /**
   * Get the Google Drive folder ID
   */
  getDriveFolderId(): string | null {
    return this.driveFolderId;
  }

  /**
   * Update the last sync time
   */
  private updateLastSyncTime(): void {
    this.lastSyncTime = new Date();
  }

  /**
   * Get the last sync time
   */
  getLastSyncTime(): Date | null {
    return this.lastSyncTime;
  }

  /**
   * Calculate file hash for change detection
   */
  private calculateFileHash(filePath: string): string {
    const fileBuffer = fs.readFileSync(filePath);
    const hashSum = crypto.createHash('sha256');
    hashSum.update(fileBuffer);
    return hashSum.digest('hex');
  }

  /**
   * Get file metadata
   */
  private getFileMetadata(filePath: string): FileMetadata {
    const stats = fs.statSync(filePath);
    const hash = this.calculateFileHash(filePath);

    return {
      lastModified: stats.mtime.getTime(),
      size: stats.size,
      hash: hash
    };
  }

  /**
   * Check if file has changed since last sync
   */
  private hasFileChanged(fileName: string, currentMetadata: FileMetadata): boolean {
    const storedMetadata = this.fileMetadata.get(fileName);

    if (!storedMetadata) {
      console.log(`${fileName} is a new file (no stored metadata)`);
      return true;
    }

    const hashChanged = storedMetadata.hash !== currentMetadata.hash;
    const sizeChanged = storedMetadata.size !== currentMetadata.size;
    const timestampChanged = storedMetadata.lastModified !== currentMetadata.lastModified;

    console.log(`Change detection for ${fileName}:`, {
      hashChanged,
      sizeChanged,
      timestampChanged,
      storedHash: storedMetadata.hash.substring(0, 8) + '...',
      currentHash: currentMetadata.hash.substring(0, 8) + '...',
      storedSize: storedMetadata.size,
      currentSize: currentMetadata.size,
      storedTimestamp: new Date(storedMetadata.lastModified).toISOString(),
      currentTimestamp: new Date(currentMetadata.lastModified).toISOString()
    });

    // Check if file has been modified based on hash, size, or timestamp
    return hashChanged || sizeChanged || timestampChanged;
  }

  /**
   * Update file metadata after successful sync
   */
  private updateFileMetadata(fileName: string, metadata: FileMetadata): void {
    metadata.lastSynced = new Date();
    this.fileMetadata.set(fileName, metadata);
    this.saveMetadata();
  }

  /**
   * Load metadata from disk
   */
  private loadMetadata(): void {
    try {
      if (fs.existsSync(this.metadataFilePath)) {
        const data = fs.readFileSync(this.metadataFilePath, 'utf8');
        const parsed = JSON.parse(data);

        // Convert plain object back to Map and restore Date objects
        for (const [key, value] of Object.entries(parsed)) {
          const metadata = value as any;
          if (metadata.lastSynced) {
            metadata.lastSynced = new Date(metadata.lastSynced);
          }
          this.fileMetadata.set(key, metadata);
        }
      }
    } catch (error) {
      console.error('Failed to load metadata:', error);
      this.fileMetadata.clear();
    }
  }

  /**
   * Save metadata to disk
   */
  private saveMetadata(): void {
    try {
      // Convert Map to plain object for JSON serialization
      const dataToSave = Object.fromEntries(this.fileMetadata);
      fs.writeFileSync(this.metadataFilePath, JSON.stringify(dataToSave, null, 2));
    } catch (error) {
      console.error('Failed to save metadata:', error);
    }
  }

  /**
   * Add file to synced files list
   */
  private addToSyncedFiles(fileName: string): void {
    // Keep only the last 10 synced files
    if (!this.syncedFiles.includes(fileName)) {
      this.syncedFiles.unshift(fileName);
      if (this.syncedFiles.length > 10) {
        this.syncedFiles = this.syncedFiles.slice(0, 10);
      }
    } else {
      // Move existing file to front
      this.syncedFiles = this.syncedFiles.filter(f => f !== fileName);
      this.syncedFiles.unshift(fileName);
    }
  }

  /**
   * Get synced files list
   */
  getSyncedFiles(): string[] {
    return [...this.syncedFiles];
  }

  /**
   * Start automatic sync
   */
  startAutoSync(): void {
    // Auto sync every 5 minutes
    this.autoSyncInterval = setInterval(async () => {
      try {
        await this.manualSync();
      } catch (error) {
        console.error('Auto sync failed:', error);
      }
    }, 5 * 60 * 1000); // 5 minutes
  }

  /**
   * Initial sync of all existing files in the folder
   */
  async initialSync(): Promise<void> {
    if (!this.driveFolderId) {
      throw new Error('Google Drive folder not created');
    }

    try {
      console.log('Starting initial sync of existing files...');
      const files = fs.readdirSync(this.localSyncPath);
      const syncedInThisSession: string[] = [];
      let uploadedCount = 0;

      for (const file of files) {
        const filePath = path.join(this.localSyncPath, file);
        const stats = fs.statSync(filePath);

        if (stats.isFile() && file !== '.sync-metadata.json') {
          console.log(`Uploading existing file: ${file}`);

          // For initial sync, force upload all files (treat as new)
          const currentMetadata = this.getFileMetadata(filePath);
          await this.forceUploadFileToDrive(filePath);
          this.updateFileMetadata(file, currentMetadata);

          syncedInThisSession.push(file);
          uploadedCount++;
        }
      }

      // Update synced files list
      syncedInThisSession.forEach(file => this.addToSyncedFiles(file));

      if (uploadedCount > 0) {
        this.updateLastSyncTime();
        console.log(`Initial sync completed: ${uploadedCount} files uploaded to Google Drive`);
      } else {
        console.log('Initial sync completed: No files found to upload');
      }
    } catch (error) {
      console.error('Initial sync failed:', error);
      throw error;
    }
  }

  /**
   * Force upload a file to Google Drive (bypasses change detection)
   */
  private async forceUploadFileToDrive(filePath: string): Promise<void> {
    if (!this.driveFolderId) {
      throw new Error('Google Drive folder not created');
    }

    try {
      const fileName = path.basename(filePath);
      const drive = getDriveClient();

      // Check if file already exists in Drive
      const existingFiles = await drive.files.list({
        q: `name='${fileName}' and '${this.driveFolderId}' in parents`,
        fields: 'files(id, name)',
      });

      const media = {
        mimeType: this.getMimeType(filePath),
        body: fs.createReadStream(filePath),
      };

      const fileMetadata = {
        name: fileName,
        parents: [this.driveFolderId],
      };

      if (existingFiles.data.files && existingFiles.data.files.length > 0) {
        // Update existing file
        const fileId = existingFiles.data.files[0].id;
        await drive.files.update({
          fileId: fileId,
          requestBody: { name: fileName },
          media: media,
        });
        console.log(`Updated existing file in Google Drive: ${fileName}`);
      } else {
        // Upload new file
        await drive.files.create({
          requestBody: fileMetadata,
          media: media,
        });
        console.log(`Uploaded new file to Google Drive: ${fileName}`);
      }
    } catch (error) {
      console.error(`Failed to upload ${path.basename(filePath)}:`, error);
      throw error;
    }
  }

  /**
   * Manually trigger a sync operation
   */
  async manualSync(): Promise<void> {
    if (!this.driveFolderId) {
      throw new Error('Google Drive folder not created');
    }

    try {
      // Sync all files in the local directory to Google Drive
      const files = fs.readdirSync(this.localSyncPath);
      const syncedInThisSession: string[] = [];
      let changedFilesCount = 0;

      for (const file of files) {
        const filePath = path.join(this.localSyncPath, file);
        const stats = fs.statSync(filePath);

        if (stats.isFile()) {
          const wasUploaded = await this.uploadFileToDrive(filePath);
          if (wasUploaded) {
            syncedInThisSession.push(file);
            changedFilesCount++;
          }
        }
      }

      // Update synced files list with files that were actually synced
      syncedInThisSession.forEach(file => this.addToSyncedFiles(file));

      this.updateLastSyncTime();
      if (changedFilesCount > 0) {
        console.log(`Manual sync completed: ${changedFilesCount} files uploaded`);
      } else {
        console.log('Manual sync completed: No changes detected');
      }
    } catch (error) {
      throw error;
    }
  }
}