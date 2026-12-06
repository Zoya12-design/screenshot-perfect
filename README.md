# CampusFinds

**CampusFinds** is a campus lost-and-found platform that helps students report missing belongings, post found items, browse campus listings, and manage ownership claims. It also includes verifier and administrator workflows for reviewing claims and keeping the campus item catalog organized.

## Live preview

https://screenshot-perfect-pink.vercel.app/

## Core features

- **Browse and search:** explore lost and found listings with filters, sorting, and pagination.
- **Report items:** submit lost-item and found-item reports with relevant details.
- **Ownership claims:** submit proof and track claim progress.
- **Student workspace:** manage personal reports, claims, notifications, and profile details.
- **Verifier dashboard:** review claim submissions and coordinate item handovers.
- **Admin dashboard:** manage users, catalog data, and flagged content.
- **Responsive interface:** layouts for desktop and mobile, with accessible focus states and reduced-motion support.

## Technology

| Area | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite |
| Routing | TanStack Router |
| Styling | Tailwind CSS 4, shadcn/ui, Radix UI |
| Backend integration | Supabase Auth, PostgreSQL, Realtime |
| Forms and validation | React Hook Form, Zod |
| Testing | Vitest, Testing Library |
| Code quality | ESLint, Prettier |

## Run locally

### Requirements

- Node.js 20 or newer (use a current LTS release)
- npm or Bun
- A Supabase project for authentication and database-backed features

### Setup

```bash
git clone https://github.com/Zoya12-design/screenshot-perfect.git
cd screenshot-perfect
npm install
```

Create a local environment file from the template:

```bash
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Add the appropriate Supabase project values to `.env`, then start the development server:

```bash
npm run dev
```

Vite prints the local development URL in the terminal (the configured port is 3000).

## Environment variables

The repository includes an `.env.example` template. Configure only the values required by your Supabase project:

- `VITE_SUPABASE_URL`: Supabase project URL exposed to the browser.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Supabase publishable/anon key intended for browser use.
- `VITE_SUPABASE_PROJECT_ID`: Supabase project identifier.
- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_PROJECT_ID`: server/tooling configuration where applicable.
- `SUPABASE_SERVICE_ROLE_KEY`: server-side secret only. Never prefix it with `VITE_`, commit it, or expose it in client-side code.

Keep real credentials in your local `.env` file or your deployment provider's environment-variable settings. Do not commit `.env`.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run build:dev` | Create a development-mode build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run test` | Run the Vitest test suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run format` | Format project files with Prettier |

## Project structure

```text
src/
  components/       Shared application, auth, and UI components
  hooks/            Reusable React hooks
  integrations/     Supabase client and integration setup
  lib/              Data helpers, queries, auth helpers, and utilities
  routes/           TanStack Router pages
  styles.css        Global design tokens and styles
  router.tsx        Router configuration
  server.ts         Server entry point
supabase/           Supabase project configuration and migrations
public/              Static public assets
.env.example         Environment variable template
```

## Important development notes

- The project is connected to Lovable. Commits pushed to the connected branch may sync back to its editor; avoid rewriting published Git history.
- Keep Supabase service-role credentials on the server and enforce authorization with database policies. A hidden UI control is not a security boundary.
- Some prototype workflows and role-selection behavior are documented as in-memory/demo behavior in `AGENTS.md`. Confirm persistence, role authorization, and database policies before using the project with real student data.
- Never use real student personal information in demo screenshots or sample records.

## Before production

- Configure all required environment variables in the hosting provider.
- Review Supabase Row Level Security (RLS) policies and role-based access.
- Enable leaked-password protection in Supabase Auth.
- Verify email/auth flows, claim review, notifications, and realtime updates.
- Test the production build and key flows on mobile and desktop.
- Use non-sensitive demo accounts and data for public demonstrations.

## Contributing

1. Create a feature branch.
2. Make a focused change.
3. Run `npm run lint`, `npm run test`, and `npm run build` where possible.
4. Open a pull request with a clear summary and testing notes.

---

Built as a campus-focused lost-and-found project.
