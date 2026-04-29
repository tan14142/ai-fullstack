# Implementation Roadmap

## Phase 1: Environment & Scaffolding [ ]

- [x] Initialize Monorepo with Yarn Workspaces.
- [x] Configure Docker Compose for PostgreSQL.
- [x] Setup Express + Sequelize scaffold in `packages/backend`.
- [x] Setup Vite + shadcn/ui.

## Phase 2: Backend Core [ ]

- [x] Create Sequelize migrations & models (User, Campaign, Recipient).
- [x] Implement JWT Auth Middleware + User routes.
- [x] Build Campaign CRUD with Zod validation.
- [x] Implement `/send` simulation and `/stats` logic.
- [x] Add 3 tests for business rules (e.g., "cannot delete sent campaign").

## Phase 3: Frontend Development [ ]

- [x] Setup Zustand store and API client (React Query).
- [x] Build Login/Register pages.
- [x] Build Campaign List view (Status badges + Pagination).
- [x] Build Campaign Creation (Recipient input + Body).
- [x] Build Detail View with stats visualization.

## Phase 4: Polish & Delivery [ ]

- [x] Finalize README.md with "How I Used Claude Code" section.
- [x] Verify Docker Compose setup for reviewer.
- [x] Seed script for demo data.
