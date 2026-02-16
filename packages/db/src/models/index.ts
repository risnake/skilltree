export interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
  created_at: string;
}

export interface Skill {
  id: number;
  name: string;
  category_id: number;
  description: string;
  total_xp: number;
  mastery_level: number;
  log_count: number;
  first_logged_at: string | null;
  last_logged_at: string | null;
  created_at: string;
}

export interface SkillEdge {
  id: number;
  source_skill_id: number;
  target_skill_id: number;
  edge_type: 'prerequisite' | 'related' | 'parent_child';
  created_at: string;
}

export interface LearningLog {
  id: number;
  skill_id: number;
  raw_input: string;
  notes: string;
  effort: number;
  duration_minutes: number;
  xp_earned: number;
  logged_at: string;
  created_at: string;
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
  created_at: string;
}

export interface UserAchievement {
  id: number;
  achievement_id: number;
  earned_at: string;
}

export interface Streak {
  id: number;
  start_date: string;
  end_date: string | null;
  current_length: number;
  longest: boolean;
  active: boolean;
}

export interface UserStats {
  id: number;
  total_xp: number;
  player_level: number;
  total_skills: number;
  total_logs: number;
  total_categories_explored: number;
  current_streak: number;
  longest_streak: number;
  achievements_earned: number;
  updated_at: string;
}

export interface SkillDetail extends Skill {
  category_name: string;
  category_color: string;
  category_icon: string;
}

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata: string;
  created_at: string;
}
