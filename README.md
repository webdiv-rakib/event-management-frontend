# Frontend Project Startup Template

Production-ready Next.js App Router boilerplate built to pair directly with the `project startup` Express + Prisma backend:

- **Framework:** Next.js 16 (App Router + Turbopack) + React 19 + TypeScript (strict)
- **Styling & UI:** Tailwind CSS v4 + `lucide-react` icons + `sonner` toast notifications
- **API Client:** Typed `apiRequest` wrapper (`src/lib/api.ts`) with single-flight `401` token refresh, HttpOnly cookie + Bearer support, and `FormData` handling
- **Auth & RBAC:** `AuthProvider` (`src/context/AuthContext.tsx`) + `ProtectedRoute` (`allowedRoles`) + optional Google Sign-In button (`GoogleLoginButton`)
- **Starter Pages:** Home (live backend `/health` indicator), Login, Register, Verify Email OTP, Forgot/Reset Password, Protected User Dashboard, and Admin User Management
- **Docker Ready:** Multi-stage `Dockerfile` (`output: "standalone"`)

---

## Directory Structure

```text
frontend startup/
├── public/                              # Put static assets (favicon, logo.png) here
├── src/
│   ├── app/
│   │   ├── globals.css                  # Tailwind v4 theme variables
│   │   ├── layout.tsx                   # Root layout, Geist fonts, AuthProvider, Navbar/Footer, Toaster
│   │   ├── page.tsx                     # Starter landing page + live backend /health check
│   │   ├── login/page.tsx               # Email/password login + optional Google Sign-In
│   │   ├── register/page.tsx            # Registration -> redirects to /verify-email
│   │   ├── verify-email/page.tsx        # 6-digit OTP verification + resend OTP
│   │   ├── forgot-password/page.tsx     # 2-step OTP password reset
│   │   ├── dashboard/page.tsx           # Protected profile & password settings
│   │   └── admin/page.tsx               # Admin-only user list & ACTIVE/BLOCKED status toggle
│   ├── components/
│   │   ├── auth/
│   │   │   ├── GoogleLoginButton.tsx    # Google Identity Services sign-in button
│   │   │   └── ProtectedRoute.tsx       # Client route & role guard
│   │   └── layout/
│   │       ├── Navbar.tsx               # Responsive top navigation + mobile drawer
│   │       └── Footer.tsx               # Minimal footer
│   ├── context/
│   │   └── AuthContext.tsx              # Global auth state & session helpers
│   ├── lib/
│   │   ├── api.ts                       # Typed fetch client + automatic refresh-token retry
│   │   └── format.ts                    # Class name & formatting helpers
│   └── types/
│       └── index.ts                     # User, Role, ApiResponse, PaginationMeta types
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## Quick Start for Any New Project

1. **Copy this folder** to your new project directory and install dependencies:
   ```bash
   cp -r "frontend startup" my-new-frontend
   cd my-new-frontend
   npm install
   ```
2. **Create `.env.local`** from `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
   Defaults work immediately with a local `project startup` backend on port `5000`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
   NEXT_PUBLIC_APP_NAME=MyApp
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=
   ```
3. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Available Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server on port `3000` |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm run lint` | Run ESLint (`eslint-config-next`) |
| `npm run build` | Create production standalone build (`next build`) |
| `npm run start` | Run production server |

---

## Pairing With the Backend Starter (`project startup`)

1. Start your backend (`project startup` copy) on `http://localhost:5000`.
2. Ensure `FRONTEND_URL=http://localhost:3000` is set in the backend `.env` so CORS and cookies work cleanly.
3. Add a Google OAuth Client ID to `NEXT_PUBLIC_GOOGLE_CLIENT_ID` whenever you want Google Sign-In enabled (if left blank, the Google button hides automatically).
