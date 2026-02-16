export interface XPResult {
  baseXP: number;
  durationBonus: number;
  newSkillBonus: number;
  masteryMultiplier: number;
  streakBonus: number;
  totalXP: number;
}

export function calculateXP(params: {
  effort: number;
  durationMinutes: number;
  isNewSkill: boolean;
  currentMasteryLevel: number;
  currentStreak: number;
}): XPResult {
  const { effort, durationMinutes, isNewSkill, currentMasteryLevel, currentStreak } = params;

  const baseXP = 10 * effort;
  const durationBonus = Math.min(Math.floor(durationMinutes / 10) * 5, 30);
  const newSkillBonus = isNewSkill ? 25 : 0;
  const masteryMultiplier = 1 - (currentMasteryLevel * 0.1);
  const streakBonus = Math.min(Math.floor(currentStreak / 3) * 5, 25);
  const totalXP = Math.floor((baseXP + durationBonus + newSkillBonus) * masteryMultiplier + streakBonus);

  return {
    baseXP,
    durationBonus,
    newSkillBonus,
    masteryMultiplier,
    streakBonus,
    totalXP,
  };
}
