import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler.js';
import categoriesRouter from './routes/categories.js';
import skillsRouter from './routes/skills.js';
import logsRouter from './routes/logs.js';
import graphRouter from './routes/graph.js';
import statsRouter from './routes/stats.js';
import achievementsRouter from './routes/achievements.js';
import streaksRouter from './routes/streaks.js';
import suggestionsRouter from './routes/suggestions.js';
import chatRouter from './routes/chat.js';

// Load .env from workspace root
function loadEnv() {
  let dir = import.meta.dirname;
  for (let i = 0; i < 10; i++) {
    const envPath = path.join(dir, '.env');
    const pkgPath = path.join(dir, 'package.json');
    if (fs.existsSync(envPath) && fs.existsSync(pkgPath)) {
      try {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        if (pkg.workspaces) {
          const lines = fs.readFileSync(envPath, 'utf8').split('\n');
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eqIdx = trimmed.indexOf('=');
            if (eqIdx > 0) {
              const key = trimmed.slice(0, eqIdx).trim();
              const value = trimmed.slice(eqIdx + 1).trim();
              if (!process.env[key]) {
                process.env[key] = value;
              }
            }
          }
          break;
        }
      } catch { /* skip */ }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
}
loadEnv();

const app = express();
const PORT = process.env.PORT || 3100;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/categories', categoriesRouter);
app.use('/api/skills', skillsRouter);
app.use('/api/logs', logsRouter);
app.use('/api/graph', graphRouter);
app.use('/api/stats', statsRouter);
app.use('/api/achievements', achievementsRouter);
app.use('/api/streaks', streaksRouter);
app.use('/api/suggestions', suggestionsRouter);
app.use('/api/chat', chatRouter);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🌳 Skill Tree API running on http://localhost:${PORT}`);
});

export default app;
