# QBO API Service

Node.js/TypeScript REST API service for QuickBooks Online integration.

## Quick Start

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file (see SETUP_GUIDE.md)

3. Start development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
npm start
```

## Project Structure

```
api-service/
├── src/
│   ├── config/          # Configuration files
│   │   ├── config.ts    # Environment config
│   │   └── database.ts  # Database connection
│   ├── controllers/     # Request handlers
│   │   ├── auth.controller.ts
│   │   └── reports.controller.ts
│   ├── middleware/      # Express middleware
│   │   └── auth.middleware.ts
│   ├── routes/          # Route definitions
│   │   ├── auth.routes.ts
│   │   └── reports.routes.ts
│   ├── utils/           # Utility functions
│   │   └── logger.ts
│   └── server.ts         # Application entry point
├── package.json
└── tsconfig.json
```

## API Endpoints

See main [README.md](../README.md) for complete API documentation.

## Development

The service uses `ts-node-dev` for hot reloading during development. Changes to TypeScript files will automatically restart the server.

## Environment Variables

See main [README.md](../README.md) for environment variable reference.

