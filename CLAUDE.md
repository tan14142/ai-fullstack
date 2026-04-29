# CLAUDE.md - Mini Campaign Manager Guidelines

## Project Overview

A full-stack MarTech tool for email campaign management.

- **Monorepo:** Yarn Workspaces (`/packages/backend`, `/packages/frontend`)
- **Backend:** Node.js, Express, PostgreSQL, Sequelize, Zod, JWT.
- **Frontend:** React (Vite), TypeScript, Zustand, React Query, shadcn.

## Tech Stack Rules

- **Backend:** Use Sequelize for models/migrations. Enforce business rules (draft-only edits) at the controller/service level.
- **Frontend:** Use Zustand for global state. Use React Query for all server-state/API calls.
- **Validation:** Use Zod for both API request validation and frontend form schemas.
- **Types:** Share TypeScript interfaces between frontend and backend where possible.

## Key Workflows & Commands

- **Install:** `yarn install`
- **Dev:** `yarn dev` (runs both packages)
- **Database:** `yarn workspace backend sequelize db:migrate`
- **Tests:** `yarn workspace backend test`
- **Build:** `yarn build`

## Code Style

- **Naming:** CamelCase for files/components, snake_case for DB columns.
- **Patterns:** Controller-Service-Repository pattern for Backend.
- **Errors:** Return structured JSON: `{ error: "Message", details: [] }`.
