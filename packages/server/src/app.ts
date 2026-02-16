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
