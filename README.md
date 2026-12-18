# CareerTrack

A full-stack job and internship application tracking platform built with React,
Node.js, Express.js, and PostgreSQL.

CareerTrack is a full-stack application for students and recent graduates to
organise internship and job applications. It is being built as a dashboard
where users can manage application details, follow status changes, and keep
their career search in one place.

## Current implementation

### Implemented

- React single-page frontend built with Vite.
- Express REST API backed by PostgreSQL.
- User registration and login with bcrypt password hashing.
- JWT authentication and a protected dashboard route.
- Authenticated application API for create, read, update, and delete.
- Application search by company or job title, status/type filters, and
  pagination.
- Per-user application isolation enforced by the API.
- Application status history, recorded when an application is created or its
  status changes.
- Dashboard application management with create, edit, delete, status updates,
  search, status/type filters, and pagination.
- PostgreSQL schema for users, applications, and status history.

### Still in progress

- Dashboard charts and dedicated interview/deadline views are future additions.
- CSV export and interview notes are future additions.

## Technologies

- **Frontend:** React, JavaScript, Vite, CSS, Axios, React Router DOM
- **Backend:** Node.js, Express.js, PostgreSQL, `pg`, bcryptjs, JSON Web Tokens

## Project structure

```text
careertrack/
├── backend/
│   ├── src/
│   │   ├── config/          # PostgreSQL pool and JWT configuration
│   │   ├── controllers/     # Authentication and application handlers
│   │   ├── db/              # PostgreSQL schema
│   │   ├── middleware/      # JWT authentication
│   │   ├── routes/          # Express API routes
│   │   └── utils/           # Validation and request helpers
│   ├── .env.example         # Safe environment-variable template
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/             # Axios API client
    │   ├── components/      # Shared route components
    │   ├── context/         # Authentication session state
    │   └── pages/           # Authentication and dashboard pages
    ├── package.json
    └── vite.config.js
```

## Prerequisites

- Node.js 20 or later and npm
- PostgreSQL running locally or a reachable PostgreSQL instance
- A PostgreSQL database named `careertrack`

## Installation

From the project root, install each app's dependencies:

```powershell
npm install --prefix backend
npm install --prefix frontend
```

Create the backend environment file from the template:

```powershell
Copy-Item backend\.env.example backend\.env
```

Edit `backend\.env` locally and set:

- `DATABASE_URL` to the connection URL for your PostgreSQL `careertrack`
  database.
- `JWT_SECRET` to a private, randomly generated value of at least 32 characters.

Never commit or share `backend\.env`. It is excluded by `.gitignore`.

For a **new, empty database**, apply the schema once from the project root:

```powershell
psql -U postgres -d careertrack -f backend\src\db\schema.sql
```

Alternatively, open `backend\src\db\schema.sql` in pgAdmin's Query Tool for the
`careertrack` database and execute it. Do not rerun the schema on a database
where these tables already exist.

## Run locally

Start the backend in one PowerShell terminal:

```powershell
cd backend
npm run dev
```

Start the frontend in a second terminal:

```powershell
cd frontend
npm run dev
```

Open the Vite URL shown in the frontend terminal (normally
`http://localhost:5173`). Check the backend and database connection at
`http://localhost:5000/api/health`.

## API overview

- `POST /api/auth/register` — create an account
- `POST /api/auth/login` — sign in
- `GET /api/auth/me` — get the authenticated user
- `/api/applications` — authenticated application CRUD; supports search, status
  and type filters, and pagination
- `GET /api/applications/:id` — application details and status history

All application endpoints require a bearer token. The API scopes application
queries to the authenticated user.
