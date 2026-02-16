# Skill Tree

A gamified learning tracker that turns your study sessions into an RPG-style skill tree. Log what you learn through an AI-powered chat interface, earn XP, level up skills through mastery tiers, and visualize your knowledge as a radial skill graph.

## Features

- **AI Chat Interface** — Describe what you learned in natural language; the AI logs sessions, creates skills, and builds connections between them
- **XP & Mastery System** — Earn XP per session based on effort, duration, and streaks. Skills progress through 6 mastery levels: Novice → Apprentice → Intermediate → Advanced → Expert → Master
- **Radial Skill Graph** — D3.js-powered interactive visualization with category hubs, skill nodes, and relationship edges
- **Achievements** — 20 unlockable achievements across categories like streaks, exploration, and mastery
- **Streak Tracking** — Daily login streaks with bonus XP rewards
- **Dashboard** — Stats overview, activity charts, top skills, and suggestions

## Prerequisites

- [Bun](https://bun.sh) (v1.0+)
- [OpenRouter API Key](https://openrouter.ai) — for the AI chat feature

## Setup

```bash
git clone <repo-url>
cd skilltree

# Full setup: copies .env, installs deps, runs migrations
bun run setup
```

After setup, add your OpenRouter API key to `.env`:

```
OPENROUTER_API_KEY=your-key-here
```

## Usage

```bash
# Start both API server and frontend
bun run dev
```

- **Web UI**: http://localhost:5173
- **API**: http://localhost:3100

### Pages

| Route | Description |
|-------|-------------|
| `/` | Dashboard with stats, activity chart, top skills |
| `/log` | AI chat interface for logging learning sessions |
| `/tree` | Interactive radial skill tree graph |
| `/achievements` | Achievement grid with locked/unlocked states |

## Tech Stack

- **Runtime**: Bun
- **Database**: SQLite (via `bun:sqlite`)
- **Backend**: Express.js + Zod validation
- **Frontend**: React 19 + Vite + Tailwind CSS v4
- **Graph**: D3.js (force simulation with radial layout)
- **AI**: OpenRouter API (Gemini 2.5 Flash)

## Project Structure

```
skilltree/
├── packages/
│   ├── db/          # Database layer (SQLite, migrations, queries)
│   ├── server/      # Express API (routes, services, AI chat)
│   └── web/         # React frontend (dashboard, chat, graph)
├── data/            # SQLite database file (auto-created)
├── scripts/         # Setup and dev scripts
└── .env             # API keys (created from .env.example)
```

## Scripts

```bash
bun run setup        # Full setup: install, migrate, seed
bun run dev          # Start API + frontend concurrently
bun run db:migrate   # Run database migrations
bun run db:seed      # Run seed script (migrations only)
```
