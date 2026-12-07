# MIRROR 2K27

A modern college symposium registration portal for managing event participation, team registrations, payment verification, and admin review workflows.

## Overview

MIRROR 2K27 is a full-stack event registration application designed for student participants to:

- browse symposium events and categories
- register for up to two events
- submit team details and participant information
- enter payment reference details
- review and confirm their registration before submission
- receive a generated registration reference for tracking

The project includes both a user-facing frontend and supporting backend/admin flows to process and manage submissions.

## Features

- event discovery landing page for the symposium
- registration form with validation
- max two-event selection limit per participant
- team-based event support for paired and group entries
- payment UTR validation and confirmation step
- payment screenshot upload with server-side OCR comparison against the entered UTR and calculated amount
- generated registration IDs and submission records
- admin-style access patterns for listing and review of registrations
- API contracts and backend-ready data model documentation

## Tech Stack

- Frontend: React, Vite, TanStack Router
- Styling: Tailwind CSS
- Backend: Express, Node.js
- Data tooling: MongoDB / Mongoose support, Supabase-ready integrations
- Validation: Zod
- Testing: Vitest

## Project Structure

```text
.
├── src/                 # Frontend app and routes
├── server/              # Backend server code
├── public/              # Static assets
├── supabase/            # Supabase integration files
├── drizzle/             # Database/schema assets
├── API_CONTRACTS.md     # API and data contract documentation
├── .env.example         # Environment variable template
├── package.json         # Scripts and project dependencies
├── README.md            # Project documentation
└── vite.config.ts       # Vite configuration
```

## Getting Started

### Prerequisites

- Node.js 22.12+
- npm or bun
- MongoDB running locally or a configured remote database

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment variables

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Required values include:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/mirror_2k27
FRONTEND_URL=http://localhost:5173
ADMIN_ACCESS_CODE=change-this-admin-passcode
VITE_API_BASE_URL=
```

### 3) Run the app

Run both the frontend and backend in separate terminals:

#### Frontend

```bash
npm run dev
```

This starts the Vite frontend, usually available at:

```text
http://localhost:5173
```

#### Backend

```bash
npm run server:dev
```

This starts the Express backend server, usually available on:

```text
http://localhost:5000
```

#### Production build

```bash
npm run build
```

You can also start the compiled backend directly with:

```bash
npm run server:start
```

## Deployment

The production frontend is hosted on Netlify, the Express API on Render, and registration data in MongoDB Atlas.

1. Create the Netlify site and note its `netlify.app` origin. The first build will stop until the API URL is configured.
2. Deploy the API using the repository-root `render.yaml` Blueprint. Set `MONGODB_URI` to the MongoDB Atlas connection string, `ADMIN_ACCESS_CODE` to a strong private value, and `FRONTEND_URL` to the Netlify site origin.
3. Set `VITE_API_BASE_URL` to the deployed API origin (scheme and hostname, no path) in Netlify's Production build environment. Set it for Deploy Previews too if you use them. Then redeploy; the URL is embedded at build time.
4. Keep `.env` local. Do not commit it or enter secrets into the frontend environment; `VITE_*` variables are included in browser code.

The API health check is available at `/api/health`. Production startup requires `MONGODB_URI`, `FRONTEND_URL`, and `ADMIN_ACCESS_CODE`.

### Deploy both services on Railway

Create two Railway services from this repository. Set each service's **Root Directory** to `buddy-on-demand-main`.

1. **API service**
   - Build command: `npm ci --include=dev && npm run server:build`
   - Start command: `npm run server:start`
   - Variables: `NODE_ENV=production`, `MONGODB_URI`, `ADMIN_ACCESS_CODE`, and a temporary `FRONTEND_URL` such as `https://placeholder.invalid`.
   - Generate a public domain for the API. Set the health check path to `/api/health`.
2. **Frontend service**
   - Build command: `npm ci --include=dev && npm run build`
   - Start command: `node .output/server/index.mjs`
   - Variables: `RAILWAY_BUILD=true` and `VITE_API_BASE_URL=https://<api-domain>`.
   - Generate a public domain for the frontend.
3. After the frontend domain is generated, set the API service's `FRONTEND_URL` to that exact public origin (scheme and hostname, no path), then redeploy the API.

Set `MONGODB_URI` only on the API service, using the Atlas database connection string. The frontend build embeds `VITE_API_BASE_URL`, so configure it before building or redeploying the frontend. Never put database credentials in frontend variables.

## Available Scripts

```bash
npm run dev              # start Vite frontend
npm run build            # production frontend build
npm run preview          # preview built frontend
npm run test             # run Vitest suite
npm run server:dev       # run Express backend in watch mode
npm run server:build     # compile backend TypeScript
npm run server:start     # run compiled backend server
npm run typecheck:server # type-check backend code
```

## Registration Flow

The application is structured around a participant registration flow that includes:

1. event selection
2. lead participant details
3. college and department information
4. team/member details for selected events
5. payment reference submission
6. payment screenshot upload and UTR/amount comparison
7. final confirmation and submission

The calculated fee and QR are shown only after the required participant and event details are complete. The backend accepts JPEG, PNG, or WebP payment screenshots up to 5 MB. OCR compares the screenshot's detected UTR and payment amount with the entered UTR and calculated fee. A ticket is issued only when both values match; otherwise the registration is saved for review and the user sees why no ticket was generated. OCR results (match, mismatch, or unreadable) and extracted payment date/time are shown to administrators as a review aid; payment remains pending until verified against trusted transaction records. Administrators can separately mark the payment verified or rejected from the dashboard. Images with matching OCR are discarded after processing; unreadable or mismatched screenshots are retained in MongoDB for up to 30 days and are available only through the admin-authenticated API. On first OCR use, the Node server needs outbound network access to download Tesseract's English language data, which is cached in the operating system's temporary directory.

The backend/API contracts for this flow are documented in [API_CONTRACTS.md](./API_CONTRACTS.md).

## Admin Access

Administrative functions are intended to be protected by a server-side access code and should be handled with care. The project includes a configured `ADMIN_ACCESS_CODE` environment variable and enforcement patterns for admin-only actions.

## Notes

This project was generated as a rapid application prototype and includes both frontend UX and backend-ready event registration logic. It is suitable for local development, iteration, and extension for a full event-management workflow.

## License

This project is provided as-is for development and educational use. Update this section if you intend to publish or distribute the project under a specific license.
