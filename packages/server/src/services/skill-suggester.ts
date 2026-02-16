import {
  getAllSkills,
  getAllEdges,
  getAllCategories,
  getSkillDetails,
} from '@skilltree/db';
import { getProgressToNextLevel } from './mastery.js';

export interface Suggestion {
  type: 'prerequisite_gap' | 'stale_skill' | 'related_unstarted' | 'near_level_up' | 'underexplored_category';
  skillName?: string;
  categoryName?: string;
  reason: string;
  priority: number;
}

export function getSuggestions(limit: number = 5): Suggestion[] {
  const suggestions: Suggestion[] = [];
  const skills = getAllSkills();
  const edges = getAllEdges();
  const categories = getAllCategories();
  const skillDetails = getSkillDetails();

  const skillMap = new Map(skills.map(s => [s.id, s]));
  const now = new Date();

  // 1. Prerequisite gaps — skills with prerequisite edges where prerequisite has lower mastery
  for (const edge of edges) {
    if (edge.edge_type !== 'prerequisite') continue;
    const source = skillMap.get(edge.source_skill_id);
    const target = skillMap.get(edge.target_skill_id);
    if (!source || !target) continue;

    if (source.mastery_level < target.mastery_level && source.mastery_level < 3) {
      suggestions.push({
        type: 'prerequisite_gap',
        skillName: source.name,
        reason: `"${source.name}" is a prerequisite for "${target.name}" but has lower mastery (${source.mastery_level} vs ${target.mastery_level})`,
        priority: 5,
      });
    }
  }

  // 2. Stale skills — not logged in 14+ days with mastery > 0
  for (const skill of skills) {
    if (skill.mastery_level === 0 || !skill.last_logged_at) continue;
    const lastLogged = new Date(skill.last_logged_at);
    const daysSince = Math.floor((now.getTime() - lastLogged.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSince >= 14) {
      suggestions.push({
        type: 'stale_skill',
        skillName: skill.name,
        reason: `Haven't practiced "${skill.name}" in ${daysSince} days — skills fade without practice!`,
        priority: 4,
      });
    }
  }

  // 3. Related unstarted — skills related to user's top skills that haven't been started
  const topSkills = skills
    .filter(s => s.total_xp > 0)
    .sort((a, b) => b.total_xp - a.total_xp)
    .slice(0, 5);

  const topSkillIds = new Set(topSkills.map(s => s.id));

  for (const edge of edges) {
    if (edge.edge_type !== 'related') continue;

    let relatedSkillId: number | null = null;
    let topSkillName = '';

    if (topSkillIds.has(edge.source_skill_id) && !topSkillIds.has(edge.target_skill_id)) {
      relatedSkillId = edge.target_skill_id;
      topSkillName = skillMap.get(edge.source_skill_id)?.name ?? '';
    } else if (topSkillIds.has(edge.target_skill_id) && !topSkillIds.has(edge.source_skill_id)) {
      relatedSkillId = edge.source_skill_id;
      topSkillName = skillMap.get(edge.target_skill_id)?.name ?? '';
    }

    if (relatedSkillId) {
      const related = skillMap.get(relatedSkillId);
      if (related && related.total_xp === 0) {
        suggestions.push({
          type: 'related_unstarted',
          skillName: related.name,
          reason: `"${related.name}" is related to your strong skill "${topSkillName}" — try branching out!`,
          priority: 3,
        });
      }
    }
  }

  // 4. Near level up — skills within 20% of next mastery level
  for (const skill of skills) {
    if (skill.total_xp === 0) continue;
    const progress = getProgressToNextLevel(skill.total_xp);
    if (progress && progress.progress >= 0.8) {
      const xpNeeded = progress.next - skill.total_xp;
      suggestions.push({
        type: 'near_level_up',
        skillName: skill.name,
        reason: `"${skill.name}" is close to leveling up — only ${xpNeeded} XP to go!`,
        priority: 4,
      });
    }
  }

  // 5. Underexplored categories — categories with fewer than average skills
  const categorySkillCounts = new Map<number, number>();
  for (const skill of skills) {
    if (skill.total_xp > 0) {
      const count = categorySkillCounts.get(skill.category_id) ?? 0;
      categorySkillCounts.set(skill.category_id, count + 1);
    }
  }

  const activeCategoryCount = categorySkillCounts.size;
  if (activeCategoryCount > 0) {
    const avgSkillsPerCategory = [...categorySkillCounts.values()].reduce((a, b) => a + b, 0) / activeCategoryCount;

    for (const category of categories) {
      const count = categorySkillCounts.get(category.id) ?? 0;
      if (count === 0 && activeCategoryCount >= 2) {
        suggestions.push({
          type: 'underexplored_category',
          categoryName: category.name,
          reason: `You haven't explored "${category.name}" yet — broaden your skill tree!`,
          priority: 2,
        });
      } else if (count > 0 && count < avgSkillsPerCategory * 0.5) {
        suggestions.push({
          type: 'underexplored_category',
          categoryName: category.name,
          reason: `"${category.name}" is underexplored compared to your other categories`,
          priority: 2,
        });
      }
    }
  }

  // Sort by priority descending, take top N
  suggestions.sort((a, b) => b.priority - a.priority);
  return suggestions.slice(0, limit);
}
