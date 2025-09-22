import React, { useState, useEffect } from 'react';
import { GoogleDriveConnector } from '@components';
import { GoogleDriveService } from '@lib';
import { formatError } from '@lib/utils';

const App: React.FC = () => {
  const [status, setStatus] = useState<string>('Select a folder to get started');
  const [files, setFiles] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [fileCount, setFileCount] = useState<number>(0);
  const [isInitializing, setIsInitializing] = useState<boolean>(false);

  const handleSelectFolder = async () => {
    try {
      setStatus('Selecting folder...');
      const result = await window.electronAPI.selectFolder();

      if (!result.success) {
        throw new Error(result.error);
      }

      const folderPath = result.folderPath!;
      setSelectedFolder(folderPath);

      // Scan folder for existing files
      setStatus('Scanning folder...');
      const scanResult = await window.electronAPI.scanFolder(folderPath);

      if (!scanResult.success) {
        throw new Error(scanResult.error);
      }

      setFileCount(scanResult.fileCount || 0);

      // Initialize sync service with selected folder
      setStatus('Initializing sync...');
      const initResult = await window.electronAPI.initializeSync(folderPath);

      if (!initResult.success) {
        throw new Error(initResult.error);
      }

      setStatus(`Folder selected - ${scanResult.fileCount || 0} files found. Ready to connect to Google Drive.`);
    } catch (error) {
      setStatus(`Folder selection failed: ${formatError(error)}`);
      setSelectedFolder(null);
      setFileCount(0);
    }
  };

  const handleConnect = async () => {
    try {
      if (!selectedFolder) {
        throw new Error('Please select a folder first');
      }

      setIsInitializing(true);
      setStatus('Authorizing with Google Drive...');

      const authResult = await GoogleDriveService.authorize();
      if (!authResult.success) {
        throw new Error(authResult.error);
      }

      setStatus('Connected! Performing initial sync of existing files...');

      // Wait a moment for initial sync to complete
      await new Promise(resolve => setTimeout(resolve, 2000));

      const listResult = await GoogleDriveService.listFiles();
      if (!listResult.success) {
        throw new Error(listResult.error);
      }

      setFiles(listResult.files);
      setStatus('Connected successfully - Auto sync enabled');
      setIsConnected(true);
      await updateLastSyncTime();
    } catch (error) {
      setStatus(`Connection failed: ${formatError(error)}`);
      setIsConnected(false);
    } finally {
      setIsInitializing(false);
    }
  };

  const handleSync = async () => {
    try {
      if (!selectedFolder) {
        throw new Error('No folder selected');
      }

      setIsInitializing(true);
      setStatus('Syncing...');

      const syncResult = await GoogleDriveService.manualSync();
      if (!syncResult.success) {
        throw new Error(syncResult.error);
      }

      setStatus('Sync completed successfully');
      await updateLastSyncTime();

      // Refresh the files list to show newly synced files
      const listResult = await GoogleDriveService.listFiles();
      if (listResult.success) {
        setFiles(listResult.files);
      }
    } catch (error) {
      setStatus(`Sync failed: ${formatError(error)}`);
    } finally {
      setIsInitializing(false);
    }
  };

  const updateLastSyncTime = async () => {
    try {
      const result = await GoogleDriveService.getLastSyncTime();
      if (result.success && result.lastSyncTime) {
        const date = new Date(result.lastSyncTime);
        setLastSynced(date.toLocaleString());
      }
    } catch (error) {
      console.error('Failed to get last sync time:', error);
    }
  };

  useEffect(() => {
    // Load last sync time on app start
    updateLastSyncTime();
  }, []);

  return (
    <GoogleDriveConnector
      onSelectFolder={handleSelectFolder}
      onConnect={handleConnect}
      onSync={handleSync}
      status={status}
      files={files}
      lastSynced={lastSynced}
      isConnected={isConnected}
      selectedFolder={selectedFolder}
      fileCount={fileCount}
      isInitializing={isInitializing}
    />
  );
};

export default App;