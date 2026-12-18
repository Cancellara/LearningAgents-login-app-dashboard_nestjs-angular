# Login App Dashboard — NestJS + Angular

Full-stack login application with a dashboard, built with **NestJS** (backend) and **Angular** (frontend).

## Features

### Backend (NestJS)
- ✅ User registration with password hashing (scrypt via `@nestjs/authentication`)
- ✅ JWT-based authentication (access tokens + refresh tokens)
- ✅ Protected dashboard endpoint
- ✅ CORS enabled for Angular dev server
- ✅ Input validation with Zod schemas
- ✅ In-memory user store (easily replaceable with a real database)

### Frontend (Angular)
- ✅ Login page with form validation
- ✅ Registration page with form validation
- ✅ Protected dashboard with auth guard
- ✅ JWT HTTP interceptor (attaches tokens to API requests)
- ✅ Lazy-loaded route components
- ✅ Responsive UI with clean SCSS styling

## Architecture

```
login-app-dashboard_nestjs-angular/
├── backend/                 # NestJS API server
│   ├── src/
│   │   ├── auth/           # Authentication module
│   │   │   ├── auth.controller.ts    # POST /auth/register, /auth/login
│   │   │   ├── auth.schemas.ts       # Zod validation schemas
│   │   │   ├── auth.module.ts
│   │   │   ├── credentials.service.ts
│   │   │   ├── jwt-auth.provider.ts  # JWT bearer token provider
│   │   │   └── tokens.controller.ts  # POST /auth/token/refresh
│   │   ├── dashboard/      # Protected dashboard module
│   │   │   ├── dashboard.controller.ts  # GET /dashboard
│   │   │   └── dashboard.module.ts
│   │   ├── users/          # Users module
│   │   │   ├── user.ts
│   │   │   ├── users.repository.ts   # In-memory user store
│   │   │   └── users.module.ts
│   │   ├── app.module.ts
│   │   └── main.ts
│   └── .env                # JWT secret & port config
│
└── frontend/               # Angular SPA
    └── src/app/
        ├── services/
        │   └── auth.service.ts          # Auth API calls + token management
        ├── guards/
        │   └── auth.guard.ts            # Route protection
        ├── interceptors/
        │   └── auth.interceptor.ts      # JWT attachment to HTTP requests
        ├── pages/
        │   ├── login/                    # Login page component
        │   ├── register/                 # Registration page component
        │   └── dashboard/               # Dashboard page component
        ├── app.routes.ts                # Route definitions
        └── app.config.ts                # App configuration
```

## Getting Started

### Prerequisites
- Node.js >= 18
- npm

### Backend Setup

```bash
cd backend

# Install dependencies (already done)
npm install

# Start in development mode
npm run start:dev -- --env-file .env
```

The API runs on `http://localhost:3000` by default.

### Frontend Setup

```bash
cd frontend

# Install dependencies (already done)
npm install

# Start dev server
npm start
```

The Angular app runs on `http://localhost:4200`.

### API Endpoints

| Method | Endpoint            | Auth     | Description                |
|--------|---------------------|----------|----------------------------|
| POST   | `/auth/register`    | Public   | Register a new user        |
| POST   | `/auth/login`       | Public   | Login with email/password  |
| POST   | `/auth/token/refresh` | Public | Refresh an access token    |
| GET    | `/dashboard`        | Required | Get dashboard data         |

### Register & Login Example

```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","name":"John","password":"password123"}'

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Access dashboard (use the accessToken from login)
curl http://localhost:3000/dashboard \
  -H "Authorization: Bearer <your-access-token>"
```

## Configuration

### Backend (.env)

| Variable     | Description                    | Default |
|-------------|--------------------------------|---------|
| `JWT_SECRET` | Secret for signing JWT tokens  | Dev-only key (change in production!) |
| `PORT`       | API server port                | 3000    |

### Security Notes
- **Change the JWT secret** before deploying to production
- Passwords are hashed with **scrypt** (OWASP-recommended parameters)
- JWT access tokens expire after **1 hour**
- Refresh tokens enable silent token renewal

## Development

### Backend
```bash
npm run start:dev -- --env-file .env   # Dev server with watch
npm run build                           # Production build
npm test                                # Run unit tests
npm run test:e2e                        # Run e2e tests
```

### Frontend
```bash
npm start      # Dev server (http://localhost:4200)
npm run build  # Production build
npm test       # Run unit tests
```
