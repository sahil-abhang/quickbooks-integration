# QBO Data Service

Golang service for fetching and processing QuickBooks Online reports.

## Quick Start

1. Install dependencies:
```bash
go mod download
```

2. Set environment variables (see SETUP_GUIDE.md)

3. Run the service:
```bash
go run cmd/server/main.go
```

4. Build for production:
```bash
go build -o qbo-data-service cmd/server/main.go
./qbo-data-service
```

## Project Structure

```
data-service/
├── cmd/
│   └── server/
│       └── main.go          # Service entry point
├── internal/
│   ├── database/
│   │   └── repository.go    # Database operations
│   ├── models/
│   │   └── report.go        # Data models
│   └── qbo/
│       ├── client.go        # QBO API client
│       └── reports.go       # Report fetching logic
├── go.mod
└── go.sum
```

## Supported Reports

- ProfitAndLoss
- BalanceSheet
- CashFlow
- TrialBalance
- CustomerSales
- VendorExpenses

## API Endpoints

- `POST /process/reports` - Process reports (internal, called by API service)
- `GET /health` - Health check

## Development

The service uses Go's standard library. For development with hot reloading, consider using tools like `air` or `realize`.

## Environment Variables

See main [README.md](../README.md) for environment variable reference.

