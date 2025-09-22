import { app, BrowserWindow, dialog } from 'electron';
import dotenv from 'dotenv';
dotenv.config();
import path from 'node:path';
import fs from 'fs';
import { ipcMain } from 'electron';
import { authorize, getDriveClient } from './lib/services/gdriveAuth';
import { SyncService } from './lib/services/syncService';
import started from 'electron-squirrel-startup';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

// Create sync service instance (without auto-initialization)
let syncService: SyncService | null = null;

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
webPreferences: {
  preload: path.join(__dirname, 'preload.js'),
  nodeIntegration: false,
  contextIsolation: true,
},
  });

  // and load the index.html of the app.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  // Open the DevTools.
  mainWindow.webContents.openDevTools();
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', createWindow);

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  // Stop watching for file changes
  if (syncService) {
    syncService.stopWatching();
  }

  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC handlers
ipcMain.handle('selectFolder', async () => {
  try {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Select folder to sync with Google Drive'
    });

    if (result.canceled || !result.filePaths.length) {
      return { success: false, error: 'No folder selected' };
    }

    const selectedPath = result.filePaths[0];

    // Validate folder accessibility
    try {
      fs.accessSync(selectedPath, fs.constants.R_OK | fs.constants.W_OK);
    } catch (error) {
      return { success: false, error: 'Selected folder is not accessible or writable' };
    }

    return { success: true, folderPath: selectedPath };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
});

ipcMain.handle('scanFolder', async (event, folderPath: string) => {
  try {
    const files = fs.readdirSync(folderPath);
    const fileCount = files.filter(file => {
      const filePath = path.join(folderPath, file);
      const stats = fs.statSync(filePath);
      return stats.isFile() && file !== '.sync-metadata.json';
    }).length;

    return { success: true, fileCount, files: files.slice(0, 10) }; // Return first 10 files for preview
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to scan folder' };
  }
});

ipcMain.handle('initializeSync', async (event, folderPath: string) => {
  try {
    // Initialize sync service with selected folder
    syncService = new SyncService(folderPath);
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Failed to initialize sync' };
  }
});

ipcMain.handle('authorize', async () => {
  try {
    if (!syncService) {
      throw new Error('Sync service not initialized. Please select a folder first.');
    }

    const token = await authorize();

    // After successful authorization, create sync folder and start watching
    await syncService.createDriveSyncFolder();

    // Perform initial sync of existing files
    await syncService.initialSync();

    syncService.startWatching();
    syncService.startAutoSync();

    return { success: true, token };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Authorization failed' };
  }
});

ipcMain.handle('listFiles', async () => {
  try {
    if (!syncService) {
      return { success: false, error: 'Sync service not initialized' };
    }
    const files = syncService.getSyncedFiles();
    return { success: true, files };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
});

ipcMain.handle('manualSync', async () => {
  try {
    if (!syncService) {
      return { success: false, error: 'Sync service not initialized' };
    }
    await syncService.manualSync();
    return { success: true };
  } catch (error) {
    console.error('Manual sync error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
});

ipcMain.handle('getLastSyncTime', async () => {
  try {
    if (!syncService) {
      return { success: false, error: 'Sync service not initialized' };
    }
    const lastSyncTime = syncService.getLastSyncTime();
    return {
      success: true,
      lastSyncTime: lastSyncTime ? lastSyncTime.toISOString() : null
    };
  } catch (error) {
    console.error('Get last sync time error:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
