const BASE = '';

export async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API error ${res.status}: ${body || res.statusText}`);
  }
  return res.json();
}

export interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
}

export interface SkillDetail {
  id: number;
  name: string;
  category_id: number;
  category_name: string;
  category_color: string;
  category_icon: string;
  description: string;
  total_xp: number;
  mastery_level: number;
  log_count: number;
  first_logged_at: string | null;
  last_logged_at: string | null;
}

export interface GraphNode {
  id: number;
  name: string;
  category_id: number;
  category_name: string;
  category_color: string;
  total_xp: number;
  mastery_level: number;
  log_count: number;
}

export interface GraphEdge {
  id: number;
  source: number;
  target: number;
  edge_type: string;
}

export interface CategoryHub {
  id: number;
  name: string;
  color: string;
  icon: string;
  skill_count: number;
  total_xp: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  categories: CategoryHub[];
}

export interface UserStats {
  total_xp: number;
  total_skills: number;
  total_sessions: number;
  player_level: number;
}

export interface RecentLog {
  id: number;
  skill_name: string;
  category_name: string;
  category_color: string;
  xp_earned: number;
  notes: string;
  duration_minutes: number;
  logged_at: string;
}

export interface CategoryBreakdown {
  name: string;
  color: string;
  skill_count: number;
  total_xp: number;
}

export interface ActivityDay {
  date: string;
  count: number;
}

export interface StatsResponse {
  stats: UserStats;
  recent_activity: RecentLog[];
  top_skills: SkillDetail[];
  category_breakdown: CategoryBreakdown[];
  activity_chart: ActivityDay[];
}

export interface Achievement {
  id: number;
  name: string;
  description: string;
  icon: string;
  category: string;
  condition_type: string;
  condition_value: number;
  hidden: boolean;
}

export interface EarnedAchievement extends Achievement {
  earned_at: string;
}

export interface AchievementsResponse {
  achievements: Achievement[];
  earned: EarnedAchievement[];
  stats: { total: number; earned: number; percentage: number };
}

export interface StreakData {
  current: { length: number; start_date: string; active: boolean };
  longest: number;
  calendar: { date: string; count: number }[];
}

export interface Suggestion {
  type: string;
  skillName?: string;
  categoryName?: string;
  reason: string;
  priority: number;
}

export interface LogRequest {
  natural_input?: string;
  skill_name?: string;
  notes?: string;
  effort?: number;
  duration_minutes?: number;
  category?: string;
}

export interface LogResponse {
  log: Record<string, unknown>;
  skill: SkillDetail;
  xp_result: { xp_earned: number; total_xp: number; mastery_level: number; leveled_up: boolean };
  streak: { length: number; active: boolean };
  new_achievements: Achievement[];
  stats: UserStats;
}

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata: string;
  created_at: string;
}

export interface ChatAction {
  type: string;
  data: Record<string, unknown>;
}

export interface ChatResponse {
  message: string;
  actions: ChatAction[];
}

export const api = {
  getCategories: () => fetchJSON<Category[]>('/api/categories'),
  getSkills: () => fetchJSON<SkillDetail[]>('/api/skills'),
  getGraph: () => fetchJSON<GraphData>('/api/graph'),
  getStats: () => fetchJSON<StatsResponse>('/api/stats'),
  getAchievements: () => fetchJSON<AchievementsResponse>('/api/achievements'),
  getStreaks: () => fetchJSON<StreakData>('/api/streaks'),
  getSuggestions: () => fetchJSON<Suggestion[]>('/api/suggestions'),
  logSession: (data: LogRequest) =>
    fetchJSON<LogResponse>('/api/logs', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getChatHistory: (limit = 50) =>
    fetchJSON<ChatMessage[]>(`/api/chat/history?limit=${limit}`),
  sendChatMessage: (message: string) =>
    fetchJSON<ChatResponse>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  clearChatHistory: () =>
    fetchJSON<{ success: boolean }>('/api/chat/history', { method: 'DELETE' }),
};
