# Project Context for Qwen Code

## Project Overview

This is an Electron application called "My GDrive Sync" that allows users to connect to their Google Drive account and view their files. The application is built with:

- **Electron** - For creating cross-platform desktop applications
- **React** - For building the user interface
- **TypeScript** - For type-safe JavaScript development
- **Vite** - For fast development and building
- **Google APIs** - For Google Drive integration

## Additional Documentation

For more detailed information, see the files in the `.qwen` directory:
- [rules.md](.qwen/rules.md) - Development guidelines and best practices
- [summary.md](.qwen/summary.md) - High-level project overview and status
- [implementation.md](.qwen/implementation.md) - Technical implementation details
- [agents.md](.qwen/agents.md) - Information about development agents
- [specs.md](.qwen/specs.md) - Detailed project specifications
- [prd.md](.qwen/prd.md) - Product Requirements Document

## Project Structure

```
my-gdrive-sync/
├── .qwen/
│   ├── rules.md               # Development guidelines
│   ├── summary.md             # Project overview
│   ├── implementation.md      # Technical details
│   ├── agents.md              # Development agents information
│   ├── specs.md               # Detailed project specifications
│   └── prd.md                 # Product Requirements Document
├── src/
│   ├── components/            # Reusable UI components
│   │   ├── GoogleDriveConnector.tsx
│   │   ├── GoogleDriveConnector.css
│   │   └── index.ts
│   ├── lib/                   # Utility functions, services, and configuration
│   │   ├── config/            # Configuration files
│   │   │   └── gdrive.ts
│   │   ├── services/          # Service modules
│   │   │   └── gdriveAuth.ts
│   │   ├── gdriveService.ts
│   │   ├── syncService.ts
│   │   ├── utils.ts
│   │   └── index.ts
│   ├── App.tsx                # Main React component
│   ├── main.ts                # Electron main process
│   ├── preload.ts             # Electron preload script
│   └── renderer.tsx           # Renderer process entry point
├── forge.config.ts            # Electron Forge configuration
├── vite.*.config.ts           # Vite configuration files
├── package.json               # Project dependencies and scripts
└── tsconfig.json              # TypeScript configuration
```

## Key Features

1. **Google Drive Authentication** - OAuth2 flow to connect to Google Drive
2. **File Listing** - Display recent files from Google Drive
3. **Electron Desktop App** - Cross-platform desktop application

## Development Commands

- `npm start` - Start the application in development mode
- `npm run package` - Package the application
- `npm run make` - Create distributable installers
- `npm run lint` - Run ESLint for code quality checks

## Architecture

The application follows Electron's main/renderer process architecture:

1. **Main Process** (`src/main.ts`):
   - Creates and manages the application window
   - Handles Google Drive authentication via IPC
   - Manages communication with Google Drive API

2. **Renderer Process** (`src/App.tsx`):
   - React-based user interface
   - Communicates with main process via IPC through preload script
   - Displays Google Drive files

3. **Preload Script** (`src/preload.ts`):
   - Exposes safe IPC methods to the renderer process
   - Bridges communication between main and renderer processes

## Google Drive Integration

The application uses OAuth2 to authenticate with Google Drive:

1. User clicks "Connect to Google Drive" button
2. Application opens browser to Google OAuth2 consent screen
3. User grants permission to access Google Drive
4. Google redirects to localhost callback with authorization code
5. Application exchanges code for access token
6. Application uses access token to list files from Google Drive

## Configuration

The Google Drive API configuration is in `src/lib/config/gdrive.ts`:
- Client ID and Secret for Google API
- Redirect URI for OAuth2 callback
- Scopes for Google Drive access

## Environment Variables

The application uses dotenv to load environment variables:
- `CLIENT_ID` - Google API client ID
- `CLIENT_SECRET` - Google API client secret
- `REDIRECT_URI` - OAuth2 callback URI

If not provided, defaults are used from the configuration file.