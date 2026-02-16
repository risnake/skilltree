# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun install              # Install all workspace dependencies
bun run setup            # Full setup: install, migrate, seed
bun run dev              # Start API (port 3100) + frontend (port 5173) via concurrently
bun run db:migrate       # Run SQL migrations
bun run db:seed          # Run seed script (migrations only, no preset data)
```

Run individual packages:
```bash
bun packages/server/src/app.ts           # Start API server only
cd packages/web && bunx vite             # Start frontend only
cd packages/web && bunx vite build       # Production build frontend
```

## Architecture

Bun workspaces monorepo with three packages. Bun runs TypeScript directly — no build step needed for `packages/db` or `packages/server`.

### packages/db — Database Layer
Uses `bun:sqlite` (not better-sqlite3). Singleton connection in `connection.ts` auto-discovers the workspace root to locate `data/skilltree.db`. All query functions in `queries/index.ts` call `getDb()` internally — consumers just import and call them directly (no db handle passing).

**Schema**: 8 tables + 2 views. `user_stats` is a single-row denormalized table (id=1) refreshed via `refreshUserStats()` after mutations. `skill_details` and `recent_activity` are convenience views.

**Migrations**: SQL files in `src/migrations/`, tracked in `_migrations` table. Numbered prefix for ordering (e.g., `001_initial.sql`).

### packages/server — Express API
Routes in `src/routes/`, each a default-exported Express Router. Request validation via Zod schemas in `src/schemas/`.

**Core flow** (`POST /api/logs`): NLP parse input → find/create skill → process streak → calculate XP → create log → update skill XP/mastery → refresh stats → check achievements → return compound response.

**Services** in `src/services/`:
- `xp-calculator.ts` — XP formula: `floor((10*effort + durationBonus + newSkillBonus) * masteryDiminish + streakBonus)`
- `mastery.ts` — 6 levels (Novice/0, Apprentice/100, Intermediate/350, Advanced/800, Expert/1500, Master/3000 XP)
- `nlp-categorizer.ts` — Regex-based extraction of skill name, duration, effort from natural language
- `achievement-engine.ts` — Checks 20 achievements against current stats, auto-earns newly met ones
- `streak-tracker.ts` — Date-based streak logic (extend/break/create)
- `skill-suggester.ts` — 5 suggestion types: prerequisite gaps, stale skills, related unstarted, near-level-up, underexplored categories

### packages/web — React Frontend
React 19 + Vite + Tailwind CSS v4 + D3.js. Vite proxies `/api` to `localhost:3100`. Data fetching via React Query hooks in `src/hooks/useSkillTree.ts`.

**D3 graph** (`components/graph/SkillTreeGraph.tsx`): D3 manages the SVG DOM directly (not React-rendered). Force simulation with drag, zoom, hover-highlight, and click-to-detail-panel. Nodes sized by XP, colored by mastery level, with category-colored rings.

**Pages**: `/` (dashboard), `/tree` (D3 graph), `/log` (chat-style input with XP animation), `/achievements` (grid with locked/unlocked states).

## Slash Commands

- `/skilltree:log <input>` — Log a learning session via API
- `/skilltree:status` — Display dashboard stats
- `/skilltree:tree` — Open graph in browser + text summary

## Key Patterns

- **Workspace imports**: Server imports from `@skilltree/db` which resolves to `packages/db/src/index.ts` directly (no compiled dist)
- **DB path resolution**: `connection.ts` walks up directories looking for a `package.json` with `workspaces` to find the project root, then uses `data/skilltree.db`
- **Player level**: `floor(1 + sqrt(totalXP / 100))`
- **Single-user**: No auth — single `user_stats` row, single `user_achievements` table
