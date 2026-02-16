import { getDb } from '../connection.js';
import type {
  Category,
  Skill,
  SkillDetail,
  SkillEdge,
  LearningLog,
  Achievement,
  UserAchievement,
  Streak,
  UserStats,
  ChatMessage,
} from '../models/index.js';

// ─── Categories ──────────────────────────────────────────────

export function getAllCategories(): Category[] {
  return getDb().prepare('SELECT * FROM categories ORDER BY name').all() as Category[];
}

export function getCategoryByName(name: string): Category | undefined {
  return getDb().prepare('SELECT * FROM categories WHERE name = ?').get(name) as Category | undefined;
}

export function createCategory(name: string, color: string, icon: string): Category {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO categories (name, color, icon) VALUES (?, ?, ?)'
  ).run(name, color, icon);
  return db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid) as Category;
}

// ─── Skills ──────────────────────────────────────────────────

export function getAllSkills(): Skill[] {
  return getDb().prepare('SELECT * FROM skills ORDER BY name').all() as Skill[];
}

export function getSkillByName(name: string): Skill | undefined {
  return getDb().prepare('SELECT * FROM skills WHERE name = ?').get(name) as Skill | undefined;
}

export function getSkillById(id: number): Skill | undefined {
  return getDb().prepare('SELECT * FROM skills WHERE id = ?').get(id) as Skill | undefined;
}

export function createSkill(name: string, categoryId: number, description: string = ''): Skill {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO skills (name, category_id, description) VALUES (?, ?, ?)'
  ).run(name, categoryId, description);
  return db.prepare('SELECT * FROM skills WHERE id = ?').get(result.lastInsertRowid) as Skill;
}

export function updateSkillXP(id: number, xpToAdd: number, newMasteryLevel: number): void {
  getDb().prepare(`
    UPDATE skills SET
      total_xp = total_xp + ?,
      mastery_level = ?,
      log_count = log_count + 1,
      first_logged_at = COALESCE(first_logged_at, datetime('now')),
      last_logged_at = datetime('now')
    WHERE id = ?
  `).run(xpToAdd, newMasteryLevel, id);
}

export function getSkillDetails(): SkillDetail[] {
  return getDb().prepare('SELECT * FROM skill_details ORDER BY total_xp DESC').all() as SkillDetail[];
}

export function getSkillsByCategory(categoryId: number): Skill[] {
  return getDb().prepare('SELECT * FROM skills WHERE category_id = ? ORDER BY name').all(categoryId) as Skill[];
}

// ─── Edges ───────────────────────────────────────────────────

export function getAllEdges(): SkillEdge[] {
  return getDb().prepare('SELECT * FROM skill_edges').all() as SkillEdge[];
}

export function createEdge(sourceId: number, targetId: number, type: string): SkillEdge {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO skill_edges (source_skill_id, target_skill_id, edge_type) VALUES (?, ?, ?)'
  ).run(sourceId, targetId, type);
  return db.prepare('SELECT * FROM skill_edges WHERE id = ?').get(result.lastInsertRowid) as SkillEdge;
}

export function getEdgesForSkill(skillId: number): SkillEdge[] {
  return getDb().prepare(
    'SELECT * FROM skill_edges WHERE source_skill_id = ? OR target_skill_id = ?'
  ).all(skillId, skillId) as SkillEdge[];
}

// ─── Learning Logs ───────────────────────────────────────────

export function createLog(
  skillId: number,
  rawInput: string,
  notes: string,
  effort: number,
  durationMinutes: number,
  xpEarned: number
): LearningLog {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO learning_logs (skill_id, raw_input, notes, effort, duration_minutes, xp_earned)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(skillId, rawInput, notes, effort, durationMinutes, xpEarned);
  return db.prepare('SELECT * FROM learning_logs WHERE id = ?').get(result.lastInsertRowid) as LearningLog;
}

export function getRecentLogs(limit: number = 50): any[] {
  return getDb().prepare(
    `SELECT ll.*, s.name as skill_name, c.name as category_name, c.color as category_color
     FROM learning_logs ll
     JOIN skills s ON ll.skill_id = s.id
     JOIN categories c ON s.category_id = c.id
     ORDER BY ll.logged_at DESC
     LIMIT ?`
  ).all(limit);
}

export function getLogsBySkill(skillId: number): LearningLog[] {
  return getDb().prepare(
    'SELECT * FROM learning_logs WHERE skill_id = ? ORDER BY logged_at DESC'
  ).all(skillId) as LearningLog[];
}

export function getLogCountByDate(days: number = 30): { date: string; count: number }[] {
  return getDb().prepare(`
    SELECT date(logged_at) as date, COUNT(*) as count
    FROM learning_logs
    WHERE logged_at >= datetime('now', ? || ' days')
    GROUP BY date(logged_at)
    ORDER BY date ASC
  `).all(`-${days}`) as { date: string; count: number }[];
}

export function getTodayLogCount(): number {
  const row = getDb().prepare(`
    SELECT COUNT(*) as count FROM learning_logs
    WHERE date(logged_at) = date('now')
  `).get() as { count: number };
  return row.count;
}

// ─── Achievements ────────────────────────────────────────────

export function getAllAchievements(): Achievement[] {
  const rows = getDb().prepare('SELECT * FROM achievements ORDER BY category, condition_value').all() as any[];
  return rows.map(r => ({ ...r, hidden: Boolean(r.hidden) }));
}

export function getEarnedAchievements(): (Achievement & { earned_at: string })[] {
  const rows = getDb().prepare(`
    SELECT a.*, ua.earned_at
    FROM achievements a
    JOIN user_achievements ua ON a.id = ua.achievement_id
    ORDER BY ua.earned_at DESC
  `).all() as any[];
  return rows.map(r => ({ ...r, hidden: Boolean(r.hidden) }));
}

export function earnAchievement(achievementId: number): UserAchievement {
  const db = getDb();
  const result = db.prepare(
    'INSERT OR IGNORE INTO user_achievements (achievement_id) VALUES (?)'
  ).run(achievementId);
  return db.prepare('SELECT * FROM user_achievements WHERE achievement_id = ?').get(achievementId) as UserAchievement;
}

export function isAchievementEarned(achievementId: number): boolean {
  const row = getDb().prepare(
    'SELECT COUNT(*) as count FROM user_achievements WHERE achievement_id = ?'
  ).get(achievementId) as { count: number };
  return row.count > 0;
}

// ─── Streaks ─────────────────────────────────────────────────

export function getActiveStreak(): Streak | undefined {
  const row = getDb().prepare(
    'SELECT * FROM streaks WHERE active = 1 ORDER BY id DESC LIMIT 1'
  ).get() as any | undefined;
  if (!row) return undefined;
  return { ...row, longest: Boolean(row.longest), active: Boolean(row.active) };
}

export function getAllStreaks(): Streak[] {
  const rows = getDb().prepare('SELECT * FROM streaks ORDER BY start_date DESC').all() as any[];
  return rows.map(r => ({ ...r, longest: Boolean(r.longest), active: Boolean(r.active) }));
}

export function updateStreak(date: string): Streak {
  const db = getDb();
  const today = date;
  const activeStreak = getActiveStreak();

  if (activeStreak) {
    // If already logged today, return current streak
    if (activeStreak.end_date === today || activeStreak.start_date === today) {
      return activeStreak;
    }

    // Check if this extends the streak (yesterday)
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (activeStreak.end_date === yesterdayStr || activeStreak.start_date === yesterdayStr) {
      // Extend streak
      const newLength = activeStreak.current_length + 1;
      db.prepare(`
        UPDATE streaks SET end_date = ?, current_length = ? WHERE id = ?
      `).run(today, newLength, activeStreak.id);

      // Check if this is the new longest
      const longestRow = db.prepare(
        'SELECT MAX(current_length) as max_length FROM streaks'
      ).get() as { max_length: number };

      if (newLength >= longestRow.max_length) {
        db.prepare('UPDATE streaks SET longest = 0 WHERE longest = 1').run();
        db.prepare('UPDATE streaks SET longest = 1 WHERE id = ?').run(activeStreak.id);
      }

      return getActiveStreak()!;
    } else {
      // Break current streak
      db.prepare('UPDATE streaks SET active = 0 WHERE id = ?').run(activeStreak.id);
    }
  }

  // Start new streak
  const result = db.prepare(
    'INSERT INTO streaks (start_date, end_date, current_length, active) VALUES (?, ?, 1, 1)'
  ).run(today, today);

  // Check if this should be longest (could be first ever)
  const allStreaks = db.prepare('SELECT COUNT(*) as count FROM streaks').get() as { count: number };
  if (allStreaks.count === 1) {
    db.prepare('UPDATE streaks SET longest = 1 WHERE id = ?').run(result.lastInsertRowid);
  }

  return db.prepare('SELECT * FROM streaks WHERE id = ?').get(result.lastInsertRowid) as Streak;
}

// ─── Chat Messages ──────────────────────────────────────────

export function getChatMessages(limit: number = 50): ChatMessage[] {
  return getDb().prepare(
    'SELECT * FROM chat_messages ORDER BY created_at ASC LIMIT ?'
  ).all(limit) as ChatMessage[];
}

export function createChatMessage(role: string, content: string, metadata: string = '{}'): ChatMessage {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO chat_messages (role, content, metadata) VALUES (?, ?, ?)'
  ).run(role, content, metadata);
  return db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(result.lastInsertRowid) as ChatMessage;
}

export function clearChatHistory(): void {
  getDb().prepare('DELETE FROM chat_messages').run();
}

// ─── Stats ───────────────────────────────────────────────────

export function getUserStats(): UserStats {
  return getDb().prepare('SELECT * FROM user_stats WHERE id = 1').get() as UserStats;
}

export function refreshUserStats(): UserStats {
  const db = getDb();

  const totalXP = (db.prepare(
    'SELECT COALESCE(SUM(total_xp), 0) as val FROM skills'
  ).get() as { val: number }).val;

  const playerLevel = Math.floor(1 + Math.sqrt(totalXP / 100));

  const totalSkills = (db.prepare(
    'SELECT COUNT(*) as val FROM skills WHERE log_count > 0'
  ).get() as { val: number }).val;

  const totalLogs = (db.prepare(
    'SELECT COUNT(*) as val FROM learning_logs'
  ).get() as { val: number }).val;

  const totalCategoriesExplored = (db.prepare(
    'SELECT COUNT(DISTINCT category_id) as val FROM skills WHERE log_count > 0'
  ).get() as { val: number }).val;

  const activeStreak = getActiveStreak();
  const currentStreak = activeStreak ? activeStreak.current_length : 0;

  const longestStreakRow = db.prepare(
    'SELECT MAX(current_length) as val FROM streaks'
  ).get() as { val: number | null };
  const longestStreak = longestStreakRow.val ?? 0;

  const achievementsEarned = (db.prepare(
    'SELECT COUNT(*) as val FROM user_achievements'
  ).get() as { val: number }).val;

  db.prepare(`
    UPDATE user_stats SET
      total_xp = ?,
      player_level = ?,
      total_skills = ?,
      total_logs = ?,
      total_categories_explored = ?,
      current_streak = ?,
      longest_streak = ?,
      achievements_earned = ?,
      updated_at = datetime('now')
    WHERE id = 1
  `).run(
    totalXP,
    playerLevel,
    totalSkills,
    totalLogs,
    totalCategoriesExplored,
    currentStreak,
    longestStreak,
    achievementsEarned
  );

  return getUserStats();
}
