# QBO Integration Frontend

Modern React frontend for the QuickBooks Online integration, built with a clean, professional design inspired by boxtalk.ai.

## Features

- **Clean, Modern UI**: White background with blue/black accents matching boxtalk.ai aesthetic
- **OAuth Integration**: Seamless QuickBooks Online connection flow
- **Report Management**: View and sync all 6 supported financial reports
- **Responsive Design**: Works beautifully on desktop, tablet, and mobile devices
- **Real-time Updates**: Sync reports and view latest data

## Tech Stack

- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **React Router** for navigation
- **Axios** for API communication
- **Lucide React** for icons

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- API service running on `http://localhost:3000`

### Installation

```bash
cd frontend
npm install
```

### Development

```bash
npm run dev
```

The frontend will start on `http://localhost:5173` and proxy API requests to `http://localhost:3000`.

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## Environment Variables

Create a `.env` file in the `frontend` directory:

```env
VITE_API_URL=http://localhost:3000/api
```

If not set, it defaults to `/api` which works with the Vite proxy configuration.

## Project Structure

```
frontend/
├── src/
│   ├── components/      # Reusable UI components
│   │   └── Layout.tsx   # Main layout with navigation
│   ├── contexts/        # React contexts
│   │   └── AuthContext.tsx  # Authentication state
│   ├── pages/           # Page components
│   │   ├── Dashboard.tsx
│   │   ├── Connect.tsx
│   │   ├── Callback.tsx
│   │   ├── Reports.tsx
│   │   └── ReportDetail.tsx
│   ├── services/        # API services
│   │   └── api.ts       # API client and types
│   ├── App.tsx          # Main app component
│   ├── main.tsx         # Entry point
│   └── index.css        # Global styles
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

## Features Overview

### Dashboard
- Overview of all available report types
- Quick access to connect QuickBooks
- Visual cards for each report type

### Reports List
- View all synced reports
- Sync button to fetch latest data
- Filter and search capabilities
- Direct links to detailed views

### Report Detail
- Full report data display
- Hierarchical data rendering
- Date filtering
- Refresh functionality

## Design Philosophy

The frontend follows boxtalk.ai's design principles:
- **Clean**: Minimal, uncluttered interface
- **Professional**: Business-appropriate styling
- **Modern**: Contemporary UI patterns
- **Accessible**: Clear typography and contrast
- **Responsive**: Works on all screen sizes

## API Integration

The frontend communicates with the API service through:
- `/api/auth/connect` - Initiate OAuth flow
- `/api/auth/callback` - Handle OAuth callback
- `/api/reports/sync` - Sync all reports
- `/api/reports` - List all reports
- `/api/reports/:type` - Get specific report

All requests include the `x-company-id` header when authenticated.

