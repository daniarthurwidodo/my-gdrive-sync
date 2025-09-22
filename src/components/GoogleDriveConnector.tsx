import React from 'react';
import { FaGoogle, FaSync, FaFolder, FaFileAlt } from 'react-icons/fa';
import './GoogleDriveConnector.css';

interface GoogleDriveConnectorProps {
  onSelectFolder: () => Promise<void>;
  onConnect: () => Promise<void>;
  onSync: () => Promise<void>;
  status: string;
  files: string[];
  lastSynced: string | null;
  isConnected: boolean;
  selectedFolder: string | null;
  fileCount: number;
  isInitializing: boolean;
}

const GoogleDriveConnector: React.FC<GoogleDriveConnectorProps> = ({
  onSelectFolder,
  onConnect,
  onSync,
  status,
  files,
  lastSynced,
  isConnected,
  selectedFolder,
  fileCount,
  isInitializing
}) => {
  return (
    <div className="gdrive-connector">
      <h1>My GDrive Sync</h1>
      <p className="status">Status: {status}</p>

      {/* Folder Selection Section */}
      <div className="folder-section">
        <h3>Select Folder to Sync</h3>
        <div className="folder-selector">
          <button
            className="folder-button"
            onClick={onSelectFolder}
            disabled={isInitializing || isConnected}
          >
            <FaFolder />
            {selectedFolder ? 'Change Folder' : 'Browse for Folder'}
          </button>
        </div>

        {selectedFolder && (
          <div className="selected-folder">
            <p className="folder-path">
              <FaFolder />
              {selectedFolder}
            </p>
            <p className="file-count">
              <FaFileAlt />
              {fileCount} file{fileCount !== 1 ? 's' : ''} found
            </p>
          </div>
        )}
      </div>

      {/* Connection Section */}
      <div className="button-group">
        <button
          className="connect-button"
          onClick={onConnect}
          disabled={!selectedFolder || isConnected || isInitializing}
        >
          <FaGoogle />
          {isConnected ? 'Connected' : 'Connect to Google Drive'}
        </button>

        {isConnected && (
          <button
            className="sync-button"
            onClick={onSync}
            disabled={isInitializing}
          >
            <FaSync />
            Sync Now
          </button>
        )}
      </div>

      {lastSynced && (
        <p className="last-synced">Last synced: {lastSynced}</p>
      )}

      {files.length > 0 && (
        <div className="files-list">
          <h3>Recently Synced Files:</h3>
          <ul>
            {files.map((file, index) => (
              <li key={index}>{file}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default GoogleDriveConnector;