import { Request, Response, NextFunction } from 'express';
import { getDatabase, dbGet } from '../config/database';
import { logger } from '../utils/logger';
import { refreshToken } from '../controllers/auth.controller';

export interface AuthRequest extends Request {
  companyId?: string;
  accessToken?: string;
}

// Token expiration buffer: refresh if token expires within 5 minutes
const TOKEN_EXPIRATION_BUFFER = 5 * 60; // 5 minutes in seconds

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const companyId = req.headers['x-company-id'] as string;
    
    if (!companyId) {
      return res.status(401).json({ error: 'Company ID required' });
    }

    const db = getDatabase();
    const currentTime = Math.floor(Date.now() / 1000);
    
    // Check for valid token (with buffer to prevent expiration during request)
    let token = await dbGet(
      db,
      'SELECT * FROM oauth_tokens WHERE company_id = ? AND expires_at > ?',
      [companyId, currentTime + TOKEN_EXPIRATION_BUFFER]
    );

    // If token is expired or about to expire, try to refresh it
    if (!token) {
      logger.info('Token expired or expiring soon, attempting refresh', { companyId });
      
      // Check if we have a refresh token
      const tokenRecord = await dbGet(
        db,
        'SELECT * FROM oauth_tokens WHERE company_id = ?',
        [companyId]
      );

      if (!tokenRecord) {
        logger.warn('No token found for company', { companyId });
        return res.status(401).json({ error: 'No authentication token found. Please reconnect to QuickBooks.' });
      }

      // Attempt to refresh the token
      const newAccessToken = await refreshToken(companyId);
      
      if (!newAccessToken) {
        logger.warn('Token refresh failed', { companyId });
        return res.status(401).json({ error: 'Token expired and refresh failed. Please reconnect to QuickBooks.' });
      }

      // Get the updated token from database
      token = await dbGet(
        db,
        'SELECT * FROM oauth_tokens WHERE company_id = ?',
        [companyId]
      );

      if (!token) {
        logger.error('Token not found after refresh', { companyId });
        return res.status(401).json({ error: 'Authentication error' });
      }
    }

    req.companyId = companyId;
    req.accessToken = token.access_token;
    next();
  } catch (error: any) {
    logger.error('Auth middleware error', error);
    res.status(500).json({ error: 'Authentication error' });
  }
};

