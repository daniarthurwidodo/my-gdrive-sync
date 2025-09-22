// Check if we're in a browser environment
const isBrowser = typeof window !== 'undefined';

// Function to get config values, ensuring dotenv is loaded
export const getGoogleDriveConfig = () => {
  // Log environment variables for debugging (only in main process)
  if (!isBrowser) {
    console.log('CLIENT_ID:', process.env.CLIENT_ID);
    console.log('CLIENT_SECRET:', process.env.CLIENT_SECRET);
    console.log('REDIRECT_URI:', process.env.REDIRECT_URI);
  }

  return {
    CLIENT_ID: !isBrowser && process.env.CLIENT_ID || 'sample-client-id.apps.googleusercontent.com',
    CLIENT_SECRET: !isBrowser && process.env.CLIENT_SECRET || 'sample-client-secret',
    REDIRECT_URI: !isBrowser && process.env.REDIRECT_URI || 'http://localhost:8081/oauth2callback',
    SCOPES: ['https://www.googleapis.com/auth/drive.file'],
  };
};