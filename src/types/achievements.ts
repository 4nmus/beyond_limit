export type AchievementCategory =
  | 'consistency'
  | 'workouts'
  | 'strength'
  | 'personal_records'
  | 'programs'
  | 'exploration';

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'milestone';

export type AchievementDefinition = {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  iconName: string;
  progressTarget: number;
  isHiddenUntilUnlocked?: boolean;
  sortOrder: number;
};

export type AchievementUnlock = {
  id: string;
  unlockedAt: string;
};

export type Achievement = AchievementDefinition & {
  unlockedAt?: string;
  progressCurrent: number;
  isUnlocked: boolean;
};

export type AchievementSummary = {
  total: number;
  unlocked: number;
  nextAchievement?: Achievement;
  recentAchievement?: Achievement;
};
