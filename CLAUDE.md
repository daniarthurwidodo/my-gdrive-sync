# CLAUDE.md - My GDrive Sync

## Project Overview
A cross-platform Electron application that syncs files between local folders and Google Drive using OAuth2 authentication and real-time file watching.

## Technology Stack
- **Framework**: Electron with TypeScript
- **UI**: React 19+ with CSS modules
- **Build**: Vite + Electron Forge
- **APIs**: Google Drive API v3, Google OAuth2
- **File Watching**: Chokidar
- **Linting**: ESLint with TypeScript rules

## Project Structure
```
src/
├── components/           # React UI components
│   ├── GoogleDriveConnector.tsx
│   ├── GoogleDriveConnector.css
│   └── index.ts
├── lib/                  # Core business logic
│   ├── config/           # Configuration management
│   │   └── gdrive.ts
│   ├── services/         # Service layer
│   │   └── gdriveAuth.ts
│   ├── gdriveService.ts  # Google Drive operations
│   ├── syncService.ts    # File synchronization
│   ├── utils.ts          # Utility functions
│   └── index.ts
├── App.tsx               # Main React app
├── main.ts               # Electron main process
├── preload.ts            # IPC bridge
└── renderer.tsx          # React renderer entry
```

## Commands

### Development
```bash
npm start                 # Start development server
npm run lint             # Run ESLint checks
npm run package          # Package app for distribution
npm run make             # Create distributables
```

### Build & Package
```bash
npm run package          # Package for current platform
npm run make             # Create platform installers
npm run publish          # Publish to distribution channels
```

## Key Components

### Authentication Flow
- OAuth2 with Google Drive API
- Local HTTP server for callback handling
- Token management (memory-based, non-persistent)
- Scopes: `https://www.googleapis.com/auth/drive.file`

### File Operations
- Automatic 'electron_sync' folder creation
- Bidirectional synchronization
- Real-time file watching with Chokidar
- Conflict resolution (planned)

### IPC Communication
- contextBridge for secure renderer-main communication
- Async/await pattern with structured responses
- Error boundaries and type safety

## Environment Variables
```
CLIENT_ID=your_google_client_id
CLIENT_SECRET=your_google_client_secret
REDIRECT_URI=http://localhost:3000/callback
```

## Development Guidelines

### Code Style
- TypeScript for all new code
- Functional React components with hooks
- ESLint configuration enforcement
- Path aliases: @components, @lib, @config, @services

### Service Architecture
- Separation of concerns with lib/ directory
- Service layer abstraction for complex operations
- Centralized configuration management
- Proper error handling with type safety

### Testing Notes
- **Important**: Do not run `npm start` - let user test manually
- Unit tests for new functionality
- Cross-platform compatibility validation

## Current Implementation Status
✅ Google OAuth2 authentication
✅ File listing from Google Drive
✅ Basic sync framework
✅ Error handling and type safety
✅ Modular architecture refactor

### Planned Features
- [ ] File upload functionality
- [ ] Google Drive change detection
- [ ] Conflict resolution
- [ ] Folder navigation
- [ ] File search capabilities
- [ ] Offline support

## Security Considerations
- No sensitive data in commits
- Environment variables for configuration
- OAuth2 best practices
- Input validation for all user data
- Secure IPC communication patterns

## Build Configuration
- Electron Forge with Vite plugin
- Platform-specific makers (Squirrel, ZIP, DEB, RPM)
- ASAR packaging for distribution
- Separate builds for main/preload/renderer processes