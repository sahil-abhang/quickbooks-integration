import dotenv from 'dotenv';

dotenv.config();

// Validate required environment variables
const requiredEnvVars = {
  QBO_CLIENT_ID: process.env.QBO_CLIENT_ID,
  QBO_CLIENT_SECRET: process.env.QBO_CLIENT_SECRET,
};

const missingVars = Object.entries(requiredEnvVars)
  .filter(([_, value]) => !value)
  .map(([key]) => key);

if (missingVars.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingVars.join(', ')}\n` +
    'Please set these variables in your .env file or environment.'
  );
}

export const config = {
  qbo: {
    clientId: process.env.QBO_CLIENT_ID!,
    clientSecret: process.env.QBO_CLIENT_SECRET!,
    redirectUri: process.env.QBO_REDIRECT_URI || 'http://localhost:3000/auth/callback',
    environment: process.env.QBO_ENVIRONMENT || 'sandbox',
    baseUrl: process.env.QBO_ENVIRONMENT === 'production' 
      ? 'https://appcenter.intuit.com' 
      : 'https://sandbox-quickbooks.api.intuit.com',
    authUrl: process.env.QBO_ENVIRONMENT === 'production'
      ? 'https://appcenter.intuit.com/connect/oauth2'
      : 'https://appcenter.intuit.com/connect/oauth2',
  },
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  database: {
    path: process.env.DATABASE_PATH || './qbo_integration.db',
  },
  dataService: {
    url: process.env.DATA_SERVICE_URL || 'http://localhost:8080',
  },
  frontend: {
    url: process.env.FRONTEND_URL || 'http://localhost:5173',
  },
};

