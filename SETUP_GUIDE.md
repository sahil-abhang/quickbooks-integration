# QuickBooks Online Integration Setup Guide

This guide walks you through setting up your QuickBooks Online integration from scratch.

## Step 1: Create Intuit Developer Account

1. Visit [https://developer.intuit.com/](https://developer.intuit.com/)
2. Click "Sign In" or "Create Account"
3. Complete the registration process

## Step 2: Create a QuickBooks App

1. After logging in, navigate to "My Apps" in the dashboard
2. Click "Create an app" or "Get started"
3. Select "QuickBooks Online" as the product
4. Choose your environment:
   - **Sandbox**: For development and testing (recommended to start)
   - **Production**: For live production use

## Step 3: Configure OAuth Settings

1. In your app settings, find the "Keys" or "Credentials" section
2. Note your **Client ID** and **Client Secret** (you'll need these later)
3. Navigate to "Redirect URIs" or "OAuth 2.0" settings
4. Add a redirect URI. Try one of these options if you get a "unique valid redirect URI" error:

   **Option 1 (Recommended for development):**
   ```
   http://localhost:3000/auth/callback
   ```

   **Option 2 (If Option 1 is already taken):**
   ```
   http://127.0.0.1:3000/auth/callback
   ```

   **Option 3 (More specific path):**
   ```
   http://localhost:3000/api/auth/callback
   ```

   **Option 4 (Custom path):**
   ```
   http://localhost:3000/qbo/callback
   ```

   **Important Notes:**
   - The redirect URI must be **exactly** the same in both QuickBooks Developer Portal and your `.env` file
   - If you get "Please enter a unique valid redirect URI", try a different option above
   - Make sure there are no trailing slashes
   - For production, use your actual production domain (e.g., `https://yourdomain.com/auth/callback`)

## Step 4: Set Required Scopes

1. In your app settings, find "Scopes" or "Permissions"
2. Ensure the following scope is enabled:
   - `com.intuit.quickbooks.accounting` - Required for accessing reports

## Step 5: Configure Environment Variables

### API Service Configuration

Create a `.env` file in the `api-service` directory:

```env
QBO_CLIENT_ID=your_client_id_from_step_3
QBO_CLIENT_SECRET=your_client_secret_from_step_3
QBO_REDIRECT_URI=http://localhost:3000/auth/callback
QBO_ENVIRONMENT=sandbox
PORT=3000
NODE_ENV=development
DATABASE_PATH=./qbo_integration.db
DATA_SERVICE_URL=http://localhost:8080
```

Replace `your_client_id_from_step_3` and `your_client_secret_from_step_3` with your actual credentials.

### Data Service Configuration

Set environment variables for the data service:

**Linux/Mac:**
```bash
export PORT=8080
export DATABASE_PATH=./qbo_integration.db
export QBO_ENVIRONMENT=sandbox
```

**Windows (PowerShell):**
```powershell
$env:PORT=8080
$env:DATABASE_PATH="./qbo_integration.db"
$env:QBO_ENVIRONMENT="sandbox"
```

## Step 6: Install Dependencies

### API Service

```bash
cd api-service
npm install
```

### Data Service

```bash
cd data-service
go mod download
```

## Step 7: Start the Services

### Terminal 1 - Data Service

```bash
cd data-service
go run cmd/server/main.go
```

You should see:
```
Data service starting on port 8080
Environment: sandbox (sandbox: true)
```

### Terminal 2 - API Service

```bash
cd api-service
npm run dev
```

You should see:
```
API Service started on port 3000
Environment: development
```

## Step 8: Connect to QuickBooks

1. Open your browser and navigate to:
   ```
   http://localhost:3000/auth/connect
   ```

2. You'll be redirected to QuickBooks login page
3. Sign in with your QuickBooks Online credentials
4. Authorize the application
5. You'll be redirected back to the callback URL
6. The response will include your `companyId` - **save this value!**

Example response:
```json
{
  "success": true,
  "companyId": "1234567890",
  "message": "Successfully connected to QuickBooks"
}
```

## Step 9: Sync Reports

Use the `companyId` from Step 8 to sync reports:

```bash
curl -X POST http://localhost:3000/reports/sync \
  -H "Content-Type: application/json" \
  -H "x-company-id: 9341455687850365"
```

Replace `YOUR_COMPANY_ID_HERE` with the companyId from Step 8.

## Step 10: Retrieve Reports

Get a specific report:

```bash
curl http://localhost:3000/reports/ProfitAndLoss \
  -H "x-company-id: 9341455687850365"
```

List all reports:

```bash
curl http://localhost:3000/reports \
  -H "x-company-id: 9341455687850365"
```

## Troubleshooting

### "Invalid redirect URI" or "Please enter a unique valid redirect URI" Error

- **The redirect URI is already registered**: Try using a different URI format (see Step 3 for alternatives)
- **Format mismatch**: Ensure the redirect URI in your `.env` file **exactly** matches what's configured in Intuit Developer Portal (case-sensitive, no trailing slashes)
- **Protocol mismatch**: Check for http vs https mismatches
- **Port mismatch**: Ensure the port number matches (3000 in both places)
- **Path mismatch**: The path must be identical (e.g., `/auth/callback` vs `/api/auth/callback`)
- **Try alternatives**: If `http://localhost:3000/auth/callback` doesn't work, try:
  - `http://127.0.0.1:3000/auth/callback`
  - `http://localhost:3000/api/auth/callback`
  - `http://localhost:3000/qbo/callback`

### Error After OAuth Redirect to Frontend (localhost:5173/callback)

**Symptoms:** After authorizing in QuickBooks, you're redirected to `http://localhost:5173/callback?code=...&realmId=...` and see an error.

**Cause:** The redirect URI in Intuit Developer Portal is set to the frontend URL (`http://localhost:5173/callback`) instead of the backend URL (`http://localhost:3000/auth/callback`).

**Solution - Option 1 (Recommended):** Update Intuit Developer Portal to use the backend URL:
1. Go to your app in [Intuit Developer Portal](https://developer.intuit.com/)
2. Navigate to "Keys" or "OAuth 2.0" settings
3. Update the redirect URI to: `http://localhost:3000/auth/callback`
4. Make sure your `api-service/.env` file has: `QBO_REDIRECT_URI=http://localhost:3000/auth/callback`
5. Restart your API service
6. Try connecting again at `http://localhost:3000/auth/connect`

**Solution - Option 2:** If you want to use the frontend URL as the redirect URI:
1. Update Intuit Developer Portal redirect URI to: `http://localhost:5173/callback`
2. Update your `api-service/.env` file to: `QBO_REDIRECT_URI=http://localhost:5173/callback`
3. Restart your API service
4. The frontend will automatically handle the OAuth callback and exchange the code

**Note:** The redirect URI must match **exactly** in both places (Intuit Developer Portal and your `.env` file), including:
- Protocol (http vs https)
- Port number
- Path
- No trailing slashes

### "Invalid client credentials" Error

- Verify your Client ID and Client Secret are correct
- Ensure you're using the credentials from the correct environment (sandbox vs production)

### "Company ID not found" Error

- Make sure you completed the OAuth flow and received a companyId
- Check the database to see if tokens were stored: `SELECT * FROM oauth_tokens;`

### Reports Not Syncing

- Verify the data service is running on port 8080
- Check the data service logs for errors
- Ensure the access token hasn't expired (tokens expire after 1 hour)

### Database Errors

- Ensure the database file path is writable
- Check that the schema was initialized (you should see "Database schema initialized" in logs)
- Try deleting the database file and restarting to reinitialize

## Next Steps

- Review the main [README.md](README.md) for API documentation
- Customize report date ranges in `data-service/internal/qbo/reports.go`
- Add additional report types as needed
- Set up production deployment with PostgreSQL

## Production Checklist

Before going to production:

- [ ] Switch `QBO_ENVIRONMENT` to `production`
- [ ] Update redirect URI to production URL
- [ ] Use PostgreSQL instead of SQLite
- [ ] Set up HTTPS
- [ ] Configure proper CORS settings
- [ ] Implement rate limiting
- [ ] Set up monitoring and alerting
- [ ] Secure environment variables
- [ ] Set up automated backups

