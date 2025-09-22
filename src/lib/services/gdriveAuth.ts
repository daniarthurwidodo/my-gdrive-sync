import { google } from 'googleapis';
import { getGoogleDriveConfig } from '../config/gdrive';
import http from 'http';
import open from 'open';

let auth: google.auth.OAuth2 | null = null;
let token: string | null = null;

export const getAuth = () => {
  if (!auth) {
    const config = getGoogleDriveConfig();
    console.log('Creating OAuth2 client with config:', {
      clientId: config.CLIENT_ID,
      redirectUri: config.REDIRECT_URI
    });
    
    auth = new google.auth.OAuth2(
      config.CLIENT_ID,
      config.CLIENT_SECRET,
      config.REDIRECT_URI
    );
  }
  return auth;
};

export const authorize = async (): Promise<string> => {
  const authClient = getAuth();
  const config = getGoogleDriveConfig();
  
  if (token) {
    authClient.setCredentials({ access_token: token });
    return token;
  }

  const authUrl = authClient.generateAuthUrl({
    access_type: 'offline',
    scope: config.SCOPES,
  });

  console.log('Authorization URL:', authUrl);

  // Open browser automatically
  await open(authUrl);

  // Create local server for callback
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      console.log('Received request:', req.url);
      
      if (req.url?.startsWith('/oauth2callback')) {
        const code = req.url.split('code=')[1]?.split('&')[0];
        const decodedCode = code ? decodeURIComponent(code) : undefined;
        console.log('Authorization code:', decodedCode);
        
        if (decodedCode) {
          try {
            const { tokens } = await authClient.getToken(decodedCode);
            console.log('Tokens received:', tokens);
            
            token = tokens.access_token || null;
            if (token) {
              authClient.setCredentials(tokens);
              res.writeHead(200, { 'Content-Type': 'text/html' });
              res.end('<h1>Authorization successful! You can close this window.</h1>');
              server.close();
              resolve(token);
            } else {
              throw new Error('No access token received');
            }
          } catch (error) {
            console.error('Error getting token:', error);
            res.writeHead(500);
            res.end('Error during authorization');
            server.close();
            reject(error);
          }
        } else {
          res.writeHead(400);
          res.end('No authorization code received');
          server.close();
          reject(new Error('No authorization code received'));
        }
      } else {
        res.writeHead(404);
        res.end();
      }
    });

    const port = new URL(config.REDIRECT_URI).port || '8081';
    console.log('Starting server on port:', port);
    
    server.listen(parseInt(port), () => {
      console.log(`Listening for OAuth callback on ${config.REDIRECT_URI}`);
    });
    
    server.on('error', (error) => {
      console.error('Server error:', error);
      reject(error);
    });
  });
};

export const getDriveClient = () => {
  const authClient = getAuth();
  if (!authClient.credentials.access_token) {
    throw new Error('Not authorized');
  }
  return google.drive({ version: 'v3', auth: authClient });
};