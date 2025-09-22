# Implementation Details

## Authentication Flow

1. **User Initiation**
   - User clicks "Connect to Google Drive" button in GoogleDriveConnector component
   - Component calls GoogleDriveService.authorize()
   - Service sends IPC message to main process

2. **OAuth2 Flow**
   - Main process creates OAuth2 client using googleapis library
   - Generates authorization URL with configured scopes
   - Opens user's default browser to Google consent screen
   - Starts local HTTP server to receive callback

3. **Callback Handling**
   - Google redirects to localhost with authorization code
   - Local server extracts code from URL
   - Exchanges code for access token using google.auth.OAuth2.getToken()
   - Stores token for subsequent API calls

4. **Token Management**
   - Tokens are stored in memory (no persistence)
   - Access token is used for authenticated API calls
   - Error handling for expired or invalid tokens

## File Listing

1. **API Call**
   - GoogleDriveService.listFiles() calls window.electronAPI.listFiles()
   - Main process uses google.drive({ version: 'v3', auth: authClient })
   - Calls drive.files.list() with pageSize and fields parameters
   - Handles API response and errors

2. **Data Processing**
   - Maps file objects to extract names
   - Handles missing file names with "Unknown" placeholder
   - Returns structured data to renderer process

## IPC Communication

1. **Main to Renderer**
   - contextBridge in preload.ts exposes electronAPI globally
   - Methods: authorize(), listFiles()
   - Returns structured responses { success: boolean, data?: any, error?: string }

2. **Renderer to Main**
   - ipcRenderer.invoke() calls registered handlers
   - Async/await pattern for handling responses
   - Error boundaries for failed IPC calls

## Error Handling

1. **Authentication Errors**
   - Network issues during token exchange
   - Invalid authorization codes
   - Expired or revoked tokens

2. **API Errors**
   - Rate limiting
   - Insufficient permissions
   - Network connectivity issues

3. **Application Errors**
   - IPC communication failures
   - UI state management
   - User input validation

## Configuration

1. **Environment Variables**
   - Loaded via dotenv in main process
   - CLIENT_ID, CLIENT_SECRET, REDIRECT_URI
   - Fallback to hardcoded defaults

2. **Scopes**
   - Currently limited to 'https://www.googleapis.com/auth/drive.file'
   - Allows access to files created by the app
   - Can be expanded for broader access

## Build Process

1. **Electron Forge**
   - Uses Vite plugin for building
   - Separate builds for main, preload, and renderer processes
   - Platform-specific packaging (Squirrel, ZIP, DEB, RPM)

2. **Vite Configuration**
   - React plugin for JSX transformation
   - Path aliases for components and lib directories
   - External dependencies for Electron builds
   - ASAR packaging for distribution

## Refactored Structure

The application has been refactored to improve code organization:

1. **Components Directory**
   - Contains reusable UI components
   - GoogleDriveConnector for the main UI
   - CSS files for styling
   - Index file for easy imports

2. **Lib Directory**
   - Utility functions in utils.ts
   - Google Drive service wrapper in gdriveService.ts
   - Sync service in syncService.ts
   - Configuration files in config/gdrive.ts
   - Service modules in services/gdriveAuth.ts
   - Index file for easy imports

3. **Path Aliases**
   - @components for src/components
   - @lib for src/lib
   - @config for src/lib/config
   - @services for src/lib/services
   - Configured in tsconfig.json and vite.renderer.config.ts

4. **Type Safety**
   - Enhanced type definitions in forge.env.d.ts
   - Strict typing for IPC communication
   - Error handling with proper type guards

## Modular Architecture

The refactored codebase follows a modular architecture:

1. **Configuration Module** (@config/gdrive)
   - Centralized configuration management
   - Environment variable support
   - Type-safe configuration objects

2. **Service Modules** (@services/gdriveAuth)
   - Authentication logic
   - Token management
   - Google Drive API client creation

3. **Business Logic Modules** (@lib/syncService, @lib/gdriveService)
   - Sync functionality
   - File operations
   - Business rules implementation

4. **Utility Modules** (@lib/utils)
   - Helper functions
   - Common utilities
   - Reusable code snippets