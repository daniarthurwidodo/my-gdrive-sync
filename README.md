# My GDrive Sync

A cross-platform desktop application built with Electron that allows users to connect to their Google Drive account and automatically sync files between a local folder and a Google Drive folder.

## Features

- Google Drive authentication via OAuth2
- Automatic creation of 'electron_sync' folder in both Google Drive and local storage
- Bidirectional file synchronization
- Real-time file watching for changes
- File listing from Google Drive
- Cross-platform support (Windows, macOS, Linux)
- Modern UI built with React and TypeScript

## Technology Stack

- **Framework**: Electron
- **UI Library**: React with TypeScript
- **Build Tool**: Vite
- **Authentication**: Google OAuth2
- **API**: Google Drive API v3
- **File Watching**: Chokidar

## Project Structure

```
my-gdrive-sync/
├── src/
│   ├── components/           # Reusable UI components
│   │   ├── GoogleDriveConnector.tsx
│   │   ├── GoogleDriveConnector.css
│   │   └── index.ts
│   ├── lib/                  # Utility functions, services, and configuration
│   │   ├── config/           # Configuration files
│   │   │   └── gdrive.ts
│   │   ├── services/         # Service modules
│   │   │   └── gdriveAuth.ts
│   │   ├── gdriveService.ts
│   │   ├── syncService.ts
│   │   ├── utils.ts
│   │   └── index.ts
│   ├── App.tsx
│   ├── main.ts
│   ├── preload.ts
│   └── renderer.tsx
├── .qwen/
│   ├── rules.md
│   ├── summary.md
│   ├── implementation.md
│   ├── agents.md
│   ├── specs.md
│   └── prd.md
├── forge.config.ts
├── vite.*.config.ts
├── package.json
└── tsconfig.json
```

## Development

### Prerequisites

- Node.js (version 14 or higher)
- npm (version 6 or higher)

### Installation

```bash
npm install
```

### Development

```bash
npm start
```

### Building

```bash
npm run package
npm run make
```

## How It Works

1. When you connect to Google Drive, the application automatically creates an 'electron_sync' folder in both your Google Drive and your local home directory
2. The application watches both folders for changes
3. When a file is added, modified, or deleted in either location, it is automatically synchronized to the other location
4. Conflict resolution is handled for simultaneous edits

## Configuration

The application uses the following environment variables:

- `CLIENT_ID` - Google API client ID
- `CLIENT_SECRET` - Google API client secret
- `REDIRECT_URI` - OAuth2 callback URI (default: http://localhost:3000/oauth2callback)

If not provided, defaults are used from the configuration file.

## License

MIT