import { Request, Response } from 'express';
import axios from 'axios';
import { config } from '../config/config';
import { getDatabase, dbRun, dbGet } from '../config/database';
import { logger } from '../utils/logger';
import { isValidCompanyId, isValidOAuthState, sanitizeString } from '../utils/validation';
import { storeState, validateAndConsumeState } from '../utils/oauth-state';
import crypto from 'crypto';

const QBO_AUTH_BASE = 'https://appcenter.intuit.com/connect/oauth2';
const QBO_TOKEN_URL = 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';

export const connect = (req: Request, res: Response) => {
  const state = crypto.randomBytes(32).toString('hex');
  
  // Store state for validation in callback
  storeState(state);
  
  const params = new URLSearchParams({
    client_id: config.qbo.clientId,
    response_type: 'code',
    scope: 'com.intuit.quickbooks.accounting',
    redirect_uri: config.qbo.redirectUri,
    state: state,
  });

  const authUrl = `${QBO_AUTH_BASE}?${params.toString()}`;
  
  logger.info('Initiating OAuth connection', {
    redirectUri: config.qbo.redirectUri,
    clientId: config.qbo.clientId ? 'present' : 'missing',
    environment: config.qbo.environment,
    stateStored: true,
  });
  
  res.redirect(authUrl);
};

export const callback = async (req: Request, res: Response) => {
  try {
    const { code, realmId, state, error, error_description } = req.query;

    // Log what we received for debugging
    logger.info('OAuth callback received', { 
      hasCode: !!code, 
      hasRealmId: !!realmId, 
      hasState: !!state,
      hasError: !!error,
      queryParams: Object.keys(req.query),
      error,
      error_description
    });

    // Check for OAuth errors from QuickBooks
    if (error) {
      const errorStr = Array.isArray(error) ? error[0] : error;
      const errorDescStr = error_description ? (Array.isArray(error_description) ? error_description[0] : error_description) : undefined;
      const errorMsg = errorDescStr || errorStr || 'OAuth authorization failed';
      logger.error('OAuth error from QuickBooks', { error: errorStr, error_description: errorDescStr });
      res.redirect(`${config.frontend.url}/callback?error=${encodeURIComponent(String(errorMsg))}`);
      return;
    }

    // Validate OAuth state parameter
    if (state) {
      const stateStr = Array.isArray(state) ? state[0] : state;
      const sanitizedState = sanitizeString(stateStr);
      if (!isValidOAuthState(sanitizedState) || !validateAndConsumeState(sanitizedState)) {
        logger.warn('Invalid or expired OAuth state', { state: sanitizedState });
        res.redirect(`${config.frontend.url}/callback?error=${encodeURIComponent('Invalid or expired OAuth state. Please try connecting again.')}`);
        return;
      }
    } else {
      logger.warn('Missing OAuth state parameter');
      // Note: Some OAuth flows may not return state, so we'll log but continue
      // In production, you may want to make this stricter
    }

    if (!code || !realmId) {
      const allParams = Object.keys(req.query).length > 0 ? JSON.stringify(req.query) : 'none';
      logger.warn('Missing code or realmId in callback', { 
        code: code ? 'present' : 'missing',
        realmId: realmId ? 'present' : 'missing',
        allParams: allParams,
        url: req.url,
        expectedRedirectUri: config.qbo.redirectUri
      });
      
      // Provide more helpful error message
      let errorMsg = 'Missing authorization code or realm ID. ';
      errorMsg += 'This usually means the redirect URI in Intuit Developer Portal doesn\'t match: ';
      errorMsg += config.qbo.redirectUri;
      errorMsg += '. Please verify the redirect URI is exactly: ' + config.qbo.redirectUri;
      
      res.redirect(`${config.frontend.url}/callback?error=${encodeURIComponent(errorMsg)}`);
      return;
    }

    // Validate company ID format
    const sanitizedRealmId = sanitizeString(realmId as string);
    if (!isValidCompanyId(sanitizedRealmId)) {
      logger.warn('Invalid company ID format', { realmId: sanitizedRealmId });
      res.redirect(`${config.frontend.url}/callback?error=${encodeURIComponent('Invalid company ID format')}`);
      return;
    }

    // Sanitize code
    const sanitizedCode = sanitizeString(code as string);

    // Exchange code for tokens
    const tokenResponse = await axios.post(
      QBO_TOKEN_URL,
      new URLSearchParams({
        grant_type: 'authorization_code',
        code: sanitizedCode,
        redirect_uri: config.qbo.redirectUri,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${config.qbo.clientId}:${config.qbo.clientSecret}`).toString('base64')}`,
        },
      }
    );

    const { access_token, refresh_token, expires_in } = tokenResponse.data;
    const expiresAt = Math.floor(Date.now() / 1000) + expires_in;

    // Store tokens in database
    const db = getDatabase();
    await dbRun(
      db,
      `INSERT INTO oauth_tokens (company_id, access_token, refresh_token, expires_at, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(company_id) DO UPDATE SET
         access_token = excluded.access_token,
         refresh_token = excluded.refresh_token,
         expires_at = excluded.expires_at,
         updated_at = excluded.updated_at`,
      [sanitizedRealmId, access_token, refresh_token, expiresAt, Math.floor(Date.now() / 1000)]
    );

    logger.info('OAuth callback successful', { companyId: sanitizedRealmId });
    
    // Redirect to frontend with success parameters
    res.redirect(`${config.frontend.url}/callback?code=${encodeURIComponent(sanitizedCode)}&realmId=${encodeURIComponent(sanitizedRealmId)}`);
  } catch (error: any) {
    logger.error('OAuth callback error', error, { 
      code: error.response?.data?.error,
      description: error.response?.data?.error_description 
    });
    // Redirect to frontend with error
    const errorMessage = encodeURIComponent(error.response?.data?.error_description || error.message || 'Failed to complete OAuth flow');
    res.redirect(`${config.frontend.url}/callback?error=${errorMessage}`);
  }
};

// Exchange OAuth code for tokens (called from frontend when QBO redirects directly to frontend)
export const exchangeCode = async (req: Request, res: Response) => {
  try {
    const { code, realmId, redirectUri, state } = req.body;

    if (!code || !realmId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing authorization code or realm ID' 
      });
    }

    // Validate OAuth state if provided
    if (state) {
      const sanitizedState = sanitizeString(state);
      if (!isValidOAuthState(sanitizedState) || !validateAndConsumeState(sanitizedState)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid or expired OAuth state'
        });
      }
    }

    // Validate company ID format
    const sanitizedRealmId = sanitizeString(realmId);
    if (!isValidCompanyId(sanitizedRealmId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid company ID format'
      });
    }

    // Sanitize code
    const sanitizedCode = sanitizeString(code);

    // The redirect URI must match EXACTLY what was registered in Intuit Developer Portal
    // If QuickBooks redirected to the frontend, that's the registered redirect URI
    // We must use that SAME URI for the token exchange
    const actualRedirectUri = redirectUri || `${config.frontend.url}/callback`;
    
    logger.info('Exchanging OAuth code', {
      hasRedirectUri: !!redirectUri,
      redirectUri: actualRedirectUri,
      configRedirectUri: config.qbo.redirectUri,
      companyId: sanitizedRealmId,
    });

    // Exchange code for tokens
    const tokenResponse = await axios.post(
      QBO_TOKEN_URL,
      new URLSearchParams({
        grant_type: 'authorization_code',
        code: sanitizedCode,
        redirect_uri: actualRedirectUri,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${config.qbo.clientId}:${config.qbo.clientSecret}`).toString('base64')}`,
        },
      }
    );

    const { access_token, refresh_token, expires_in } = tokenResponse.data;
    const expiresAt = Math.floor(Date.now() / 1000) + expires_in;

    // Store tokens in database
    const db = getDatabase();
    await dbRun(
      db,
      `INSERT INTO oauth_tokens (company_id, access_token, refresh_token, expires_at, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(company_id) DO UPDATE SET
         access_token = excluded.access_token,
         refresh_token = excluded.refresh_token,
         expires_at = excluded.expires_at,
         updated_at = excluded.updated_at`,
      [sanitizedRealmId, access_token, refresh_token, expiresAt, Math.floor(Date.now() / 1000)]
    );

    logger.info('OAuth code exchange successful', { companyId: sanitizedRealmId });
    
    res.json({ 
      success: true, 
      companyId: sanitizedRealmId,
      message: 'Successfully connected to QuickBooks' 
    });
  } catch (error: any) {
    const errorDetails = {
      code: error.response?.data?.error,
      description: error.response?.data?.error_description,
      status: error.response?.status,
      redirectUri: redirectUri || `${config.frontend.url}/callback`,
      configRedirectUri: config.qbo.redirectUri,
    };
    
    logger.error('OAuth code exchange error', error, errorDetails);
    
    // Provide more helpful error message
    let errorMessage = error.response?.data?.error_description || error.message || 'Failed to exchange OAuth code';
    
    if (error.response?.data?.error === 'invalid_grant' || error.response?.data?.error_description?.includes('redirect_uri')) {
      errorMessage = `Redirect URI mismatch. The redirect URI used in the token exchange (${redirectUri || config.frontend.url + '/callback'}) must match exactly what's registered in Intuit Developer Portal. Please verify your redirect URI settings.`;
    }
    
    res.status(error.response?.status || 500).json({ 
      success: false,
      error: errorMessage,
      details: errorDetails,
    });
  }
};

export const refreshToken = async (companyId: string): Promise<string | null> => {
  try {
    const db = getDatabase();
    const token = await dbGet(
      db,
      'SELECT refresh_token FROM oauth_tokens WHERE company_id = ?',
      [companyId]
    );

    if (!token) {
      return null;
    }

    const tokenResponse = await axios.post(
      QBO_TOKEN_URL,
      new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: token.refresh_token,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${Buffer.from(`${config.qbo.clientId}:${config.qbo.clientSecret}`).toString('base64')}`,
        },
      }
    );

    const { access_token, refresh_token, expires_in } = tokenResponse.data;
    const expiresAt = Math.floor(Date.now() / 1000) + expires_in;

    await dbRun(
      db,
      `UPDATE oauth_tokens 
       SET access_token = ?, refresh_token = ?, expires_at = ?, updated_at = ?
       WHERE company_id = ?`,
      [access_token, refresh_token, expiresAt, Math.floor(Date.now() / 1000), companyId]
    );

    logger.info('Token refreshed successfully', { companyId });
    return access_token;
  } catch (error: any) {
    logger.error('Token refresh error', error, { companyId });
    return null;
  }
};

