# QuickBooks Online Integration

A multi-service application for integrating with QuickBooks Online (QBO) to fetch and store the top 6 financial reports. Built with Node.js/TypeScript for the API service and Golang for data processing.

## Architecture

- **Frontend (React/TypeScript)**: Modern web interface with clean, professional design for managing QBO integration
- **API Service (Node.js/TypeScript)**: Handles OAuth authentication, provides REST API endpoints, and orchestrates report synchronization
- **Data Service (Golang)**: Fetches reports from QBO API and stores them in the database
- **Database**: SQLite (development) or PostgreSQL (production) for storing OAuth tokens and report data

## Supported Reports

1. **Profit and Loss** (`ProfitAndLoss`)
2. **Balance Sheet** (`BalanceSheet`)
3. **Cash Flow Statement** (`CashFlow`)
4. **Trial Balance** (`TrialBalance`)
5. **Customer Sales** (`CustomerSales`)
6. **Vendor Expenses** (`VendorExpenses`)

## Prerequisites

- Node.js 18+ and npm
- Go 1.21+
- QuickBooks Online Developer Account
- QBO App credentials (Client ID and Client Secret)

## QuickBooks Developer Account Setup

1. Go to [Intuit Developer Portal](https://developer.intuit.com/)
2. Sign in or create an account
3. Create a new app:
   - Click "Create an app"
   - Select "QuickBooks Online"
   - Choose "Sandbox" for development or "Production" for live data
4. Configure OAuth settings:
   - Add redirect URI: `http://localhost:3000/auth/callback` (for development)
   - Note your **Client ID** and **Client Secret**
5. Grant necessary scopes:
   - `com.intuit.quickbooks.accounting` (required for reports)

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd qbo-integration
```

### 2. Set Up API Service

```bash
cd api-service
npm install
```

Create a `.env` file in the `api-service` directory:

```env
# QuickBooks OAuth Configuration
QBO_CLIENT_ID=your_client_id_here
QBO_CLIENT_SECRET=your_client_secret_here
QBO_REDIRECT_URI=http://localhost:3000/auth/callback
QBO_ENVIRONMENT=sandbox

# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DATABASE_PATH=./qbo_integration.db

# Golang Data Service
DATA_SERVICE_URL=http://localhost:8080

# Frontend URL (for OAuth redirects)
FRONTEND_URL=http://localhost:5173
```

### 3. Set Up Data Service

```bash
cd data-service
go mod download
```

The data service uses the same environment variables. You can set them in your shell or create a `.env` file (you may need a tool like `godotenv`):

```bash
export PORT=8080
export DATABASE_PATH=./qbo_integration.db
export QBO_ENVIRONMENT=sandbox
```

### 4. Set Up Frontend

```bash
cd frontend
npm install
```

The frontend will run on port 5173 by default and proxy API requests to the API service.

## Running the Application

### Start the Data Service (Golang)

```bash
cd data-service
go run cmd/server/main.go
```

The service will start on port 8080 by default.

### Start the API Service (Node.js)

In a separate terminal:

```bash
cd api-service
npm run dev
```

The API service will start on port 3000 by default.

### Start the Frontend (React)

In a separate terminal:

```bash
cd frontend
npm run dev
```

The frontend will start on port 5173 by default. Open `http://localhost:5173` in your browser to access the application.

## Usage

### Using the Web Interface (Recommended)

1. **Start all services** (see Running the Application above)
2. **Open the frontend** at `http://localhost:5173`
3. **Connect QuickBooks**: Click "Connect QuickBooks" to initiate OAuth flow
4. **Authorize**: Complete the QuickBooks authorization in the popup/redirect
5. **View Reports**: Browse and view your financial reports from the dashboard
6. **Sync Reports**: Click "Sync Reports" to fetch the latest data from QuickBooks

### Using the API Directly

#### 1. Connect to QuickBooks

Initiate the OAuth flow by visiting:

```
http://localhost:3000/auth/connect
```

This will redirect you to QuickBooks to authorize the application. After authorization, you'll be redirected back to the callback URL, and the tokens will be stored in the database.

#### 2. Sync Reports

To fetch all reports from QuickBooks:

```bash
curl -X POST http://localhost:3000/reports/sync \
  -H "Content-Type: application/json" \
  -H "x-company-id: YOUR_COMPANY_ID"
```

The `x-company-id` header should contain the company ID (realmId) returned during OAuth callback.

#### 3. Retrieve Reports

Get a specific report:

```bash
curl http://localhost:3000/reports/ProfitAndLoss \
  -H "x-company-id: YOUR_COMPANY_ID"
```

List all reports:

```bash
curl http://localhost:3000/reports \
  -H "x-company-id: YOUR_COMPANY_ID"
```

Get a report for a specific date:

```bash
curl "http://localhost:3000/reports/ProfitAndLoss?date=2024-01-01" \
  -H "x-company-id: YOUR_COMPANY_ID"
```

## API Endpoints

### Authentication

- `GET /auth/connect` - Initiate OAuth flow
- `GET /auth/callback` - OAuth callback handler

### Reports

- `POST /reports/sync` - Trigger report synchronization
  - Headers: `x-company-id` (required)
- `GET /reports` - List all reports
  - Headers: `x-company-id` (required)
  - Query params: `type` (optional) - Filter by report type
- `GET /reports/:type` - Get a specific report
  - Headers: `x-company-id` (required)
  - Query params: `date` (optional) - Filter by date

### Health Check

- `GET /health` - Service health status

## Data Service Endpoints

- `POST /process/reports` - Process reports (called by API service)
  - Body: `{ "company_id": "...", "access_token": "...", "report_types": [...] }`
- `GET /health` - Service health status

## Database Schema

### oauth_tokens
Stores OAuth access and refresh tokens for each company.

- `id` - Primary key
- `company_id` - QuickBooks company ID (unique)
- `access_token` - OAuth access token
- `refresh_token` - OAuth refresh token
- `expires_at` - Token expiration timestamp
- `created_at` - Record creation timestamp
- `updated_at` - Record update timestamp

### reports
Stores fetched report data.

- `id` - Primary key
- `company_id` - QuickBooks company ID
- `report_type` - Type of report (e.g., "ProfitAndLoss")
- `report_date` - Date of the report
- `data_json` - JSON data of the report
- `created_at` - Record creation timestamp

### report_runs
Tracks report synchronization runs.

- `id` - Primary key
- `company_id` - QuickBooks company ID
- `status` - Run status ("processing", "completed", "failed")
- `started_at` - Run start timestamp
- `completed_at` - Run completion timestamp
- `error_message` - Error message if failed

## Environment Variables

### API Service

| Variable | Description | Default |
|----------|-------------|---------|
| `QBO_CLIENT_ID` | QuickBooks Client ID | Required |
| `QBO_CLIENT_SECRET` | QuickBooks Client Secret | Required |
| `QBO_REDIRECT_URI` | OAuth redirect URI | `http://localhost:3000/auth/callback` |
| `QBO_ENVIRONMENT` | Environment (sandbox/production) | `sandbox` |
| `PORT` | API server port | `3000` |
| `NODE_ENV` | Node environment | `development` |
| `DATABASE_PATH` | SQLite database path | `./qbo_integration.db` |
| `DATA_SERVICE_URL` | Golang data service URL | `http://localhost:8080` |

### Data Service

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Data service port | `8080` |
| `DATABASE_PATH` | SQLite database path | `./qbo_integration.db` |
| `QBO_ENVIRONMENT` | Environment (sandbox/production) | `sandbox` |

## Development

### Building the API Service

```bash
cd api-service
npm run build
npm start
```

### Building the Data Service

```bash
cd data-service
go build -o qbo-data-service cmd/server/main.go
./qbo-data-service
```

## Production Deployment

### Database

For production, use PostgreSQL instead of SQLite:

1. Update the database connection in both services
2. Run the PostgreSQL schema from `shared/database/postgres_schema.sql`
3. Update environment variables to use PostgreSQL connection string

### Security Considerations

- Store OAuth credentials securely (use environment variables or secret management)
- Use HTTPS in production
- Implement rate limiting
- Add request validation
- Use proper CORS configuration
- Store database credentials securely

## Troubleshooting

### OAuth Errors

- Verify your Client ID and Client Secret are correct
- Ensure the redirect URI matches exactly what's configured in Intuit Developer Portal
- Check that you're using the correct environment (sandbox vs production)

### Report Fetching Errors

- Verify the access token is valid and not expired
- Check that the company ID (realmId) is correct
- Ensure the data service is running and accessible
- Check logs for detailed error messages

### Database Errors

- Ensure the database file path is writable
- Check that the schema was initialized correctly
- Verify database permissions

## License

MIT

## Support

For issues and questions, please refer to:
- [QuickBooks API Documentation](https://developer.intuit.com/app/developer/qbo/docs)
- [Intuit Developer Support](https://help.developer.intuit.com/)

