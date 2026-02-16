# Dynamic Skill Tree - Implementation Plan

## Context
Build a personal learning tracker that works like an RPG skill tree. Log what you learn daily via Claude Code commands or a web UI, and see your progress as an interactive force-directed graph with full gamification (XP, mastery levels, streaks, achievements).

## Tech Stack
- **Database**: SQLite (via `better-sqlite3`)
- **Backend**: Node.js + Express + TypeScript (port 3100)
- **Frontend**: React 19 + Vite + Tailwind CSS v4 + D3.js force-directed graph (port 5173)
- **CLI**: Claude Code slash commands (`/skilltree:log`, `/skilltree:status`, `/skilltree:tree`)
- **Monorepo**: npm workspaces (`packages/db`, `packages/server`, `packages/web`)

## Project Structure
```
skilltree/
├── package.json                 # Root workspace config
├── tsconfig.base.json
├── .gitignore
├── CLAUDE.md
├── data/                        # SQLite DB (gitignored)
├── packages/
│   ├── db/                      # Shared database layer
│   │   └── src/
│   │       ├── connection.ts    # SQLite connection
│   │       ├── migrate.ts       # Migration runner
│   │       ├── seed.ts          # Seed data
│   │       ├── models/          # TypeScript interfaces
│   │       ├── migrations/      # SQL migrations
│   │       └── queries/         # Prepared query functions
│   ├── server/                  # Express API
│   │   └── src/
│   │       ├── app.ts           # Express app
│   │       ├── routes/          # REST endpoints
│   │       ├── services/        # XP calc, achievements, streaks, NLP, suggestions
│   │       ├── middleware/      # Error handling, validation
│   │       └── schemas/         # Zod request validation
│   └── web/                     # React + D3 frontend
│       └── src/
│           ├── components/
│           │   ├── graph/       # D3 force-directed skill tree
│           │   ├── dashboard/   # Stats, streaks, XP, achievements
│           │   ├── log/         # Chat-style input + confirmation
│           │   └── layout/      # App shell, sidebar, header
│           ├── api/             # Fetch wrappers
│           ├── hooks/           # React Query hooks
│           └── lib/             # Mastery levels, XP utilities
├── .claude/commands/skilltree/  # Slash commands
│   ├── log.md                   # /skilltree:log
│   ├── status.md                # /skilltree:status
│   └── tree.md                  # /skilltree:tree
└── scripts/
    ├── dev.sh                   # Start all dev servers
    └── setup.sh                 # Install + migrate + seed
```

## Database Schema (6 tables + 1 stats table + 2 views)

| Table | Purpose |
|-------|---------|
| `categories` | Top-level groupings (Programming, Math, Design, etc.) - 15 seeded |
| `skills` | Skill nodes with XP, mastery level, log count |
| `skill_edges` | Relationships: prerequisite, related, parent_child |
| `learning_logs` | Individual learning sessions with effort, duration, XP |
| `achievements` | 20 achievement definitions with JSON conditions |
| `user_achievements` | Earned achievements |
| `streaks` | Streak tracking (active + historical) |
| `user_stats` | Denormalized single-row dashboard stats for fast queries |

## Gamification System

**XP Formula**: `base(10*effort) + duration_bonus(cap 30) + new_skill(+25) * mastery_diminish * streak_bonus`
- Typical: 25-75 XP per session

**Mastery Levels**: Novice(0) -> Apprentice(100) -> Intermediate(350) -> Advanced(800) -> Expert(1500) -> Master(3000)

**Player Level**: `floor(1 + sqrt(totalXP / 100))`

**20 Achievements** across 6 categories: General, Exploration, Mastery, Streak, Dedication, Time (hidden)

**Suggestions Engine**: Recommends skills based on prerequisite gaps, stale skills, related unstarted skills, near-level-up candidates, underexplored categories

## API Endpoints (8 route groups)

- `GET/POST /api/categories` - CRUD categories
- `GET/POST /api/skills` - CRUD skills + edges
- `POST /api/logs` - **Primary**: Log a learning session (accepts natural language via `natural_input` field)
- `GET /api/graph` - Full node+edge data for D3 visualization
- `GET /api/stats` - Dashboard data, activity charts, top skills, category breakdown
- `GET /api/achievements` - All/earned/progress
- `GET /api/streaks` - Current streak, calendar heatmap
- `GET /api/suggestions` - Recommended next skills

## Frontend Pages

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | DashboardPage | XP counter, streak, top skills, recent activity, achievements |
| `/tree` | SkillTreePage | Interactive D3 force-directed graph with click-to-detail |
| `/log` | LogPage | Chat-style input -> parse -> confirm -> save with XP animation |
| `/achievements` | AchievementsPage | Achievement grid with locked/unlocked states |

**D3 Graph**: Nodes sized by XP, colored by mastery level, clustered by category. Edges styled by type (prerequisite=solid+arrow, related=dashed, parent_child=thick). Drag, zoom, hover-highlight, click-to-panel.

## Agent Team Breakdown (4 agents in parallel)

### Agent A: Database & Core Services
- Root package.json, tsconfig.base.json
- `packages/db/` - connection, migrations, seed, models, queries
- `packages/server/src/services/` - xp-calculator, achievement-engine, streak-tracker, skill-suggester, nlp-categorizer
- Shared TypeScript types
- **No dependencies** - starts immediately

### Agent B: Backend API Server
- `packages/server/` - Express app, middleware, Zod schemas, all 8 route files
- Wires Agent A's queries and services into routes
- **Depends on**: Agent A (DB queries + services)

### Agent C: Frontend (React + D3)
- `packages/web/` - Vite config, React Router, all components, hooks, API clients, styles
- D3 force-directed graph (most complex component)
- Dashboard, chat input, achievements
- **Can build in parallel** against known API shapes, connects to real API later

### Agent D: CLI & Project Config
- `.claude/commands/skilltree/` - 3 slash commands
- `.gitignore`, CLAUDE.md, scripts/dev.sh, scripts/setup.sh
- Integration testing once API is running
- **Can build in parallel**, tests once API is up

### Execution Timeline
```
T0: All 4 agents start simultaneously
    A: DB schema + services    B: Express scaffold + stubs
    C: React + D3 components   D: Slash commands + config

T1: Agent A completes -> Agent B wires real logic
T2: Agent B completes -> Agents C & D test against real API
T3: All complete -> full integration
```

## Verification
1. Run `npm run setup` - should install, migrate, seed successfully
2. Run `npm run dev` - server on 3100, frontend on 5173
3. `curl -X POST http://localhost:3100/api/logs -H "Content-Type: application/json" -d '{"natural_input":"Studied linear algebra for 30 minutes"}'` - should return XP, skill, streak data
4. Open `http://localhost:5173` - should show dashboard with data
5. Open `http://localhost:5173/tree` - should show interactive D3 graph
6. Use `/skilltree:log studied Python decorators` in Claude Code - should log and return formatted results
