import { achievementDefinitions } from '@/data/achievements';
import { Achievement, AchievementSummary, AchievementUnlock } from '@/types/achievements';
import { CompletedWorkoutSession } from '@/types/history';
import { AppSettings } from '@/types/settings';
import { UserProfile } from '@/types/userProfile';
import { normalizeCompletedSession } from '@/utils/strengthTraining';

export type AchievementCalculationInput = {
  history: CompletedWorkoutSession[];
  previousUnlocks?: AchievementUnlock[];
  profile?: UserProfile | null;
  settings?: AppSettings | null;
  now?: Date;
};

export function calculateAchievementProgress({
  history,
  previousUnlocks = [],
  profile,
  settings,
  now = new Date(),
}: AchievementCalculationInput): Achievement[] {
  const normalizedHistory = history
    .map(normalizeCompletedSession)
    .filter((session) => Number.isFinite(session.completedAt) && session.completedAt > 0);
  const unlockById = new Map(previousUnlocks.map((unlock) => [unlock.id, unlock.unlockedAt]));
  const weeklyGoal = profile?.preferredWorkoutDaysPerWeek ?? 3;
  const weekStartsOn = settings?.stats.weekStartsOn ?? 'monday';
  const stats = getAchievementStats(normalizedHistory, weeklyGoal, weekStartsOn, now);
  const progressById: Record<string, number> = {
    'first-workout': stats.totalWorkouts,
    'three-workouts-one-week': stats.maxWorkoutsInWeek,
    'weekly-goal': stats.hitWeeklyGoal ? 1 : Math.min(stats.maxWorkoutsInWeek, weeklyGoal),
    'two-week-streak': stats.maxConsecutiveTrainingWeeks,
    'four-training-weeks': stats.trainingWeekCount,
    'ten-workouts': stats.totalWorkouts,
    'fifty-workouts': stats.totalWorkouts,
    'hundred-workouts': stats.totalWorkouts,
    'long-session': stats.longestDurationSeconds,
    'quick-win': stats.hasQuickWorkout ? 1 : 0,
    'first-logged-weight': stats.hasLoggedWeight ? 1 : 0,
    'volume-builder': stats.totalVolume,
    'heavy-day': stats.hasMaxWeightPr ? 1 : 0,
    'rep-record': stats.hasMaxRepsPr ? 1 : 0,
    'progress-maker': stats.personalRecordCount,
    'custom-builder': stats.customWorkoutCount,
    'personal-setup': profile?.onboardingCompleted ? 1 : 0,
  };

  return achievementDefinitions
    .map((definition) => {
      const progressCurrent = Math.max(0, Math.min(definition.progressTarget, progressById[definition.id] ?? 0));
      const calculatedUnlocked = progressCurrent >= definition.progressTarget;
      const unlockedAt = unlockById.get(definition.id);

      return {
        ...definition,
        progressCurrent,
        isUnlocked: Boolean(unlockedAt) || calculatedUnlocked,
        unlockedAt,
      };
    })
    .sort(sortAchievements);
}

export function mergeUnlockedAchievements(
  previousUnlocks: AchievementUnlock[],
  achievements: Achievement[],
  unlockedAt = new Date().toISOString(),
) {
  const merged = new Map(previousUnlocks.map((unlock) => [unlock.id, unlock]));

  achievements.forEach((achievement) => {
    if (achievement.isUnlocked && !merged.has(achievement.id)) {
      merged.set(achievement.id, {
        id: achievement.id,
        unlockedAt,
      });
    }
  });

  return Array.from(merged.values());
}

export function getRecentlyUnlockedAchievements(previous: Achievement[], next: Achievement[]) {
  const previousUnlockedIds = new Set(
    previous.filter((achievement) => achievement.isUnlocked).map((achievement) => achievement.id),
  );

  return next
    .filter((achievement) => achievement.isUnlocked && !previousUnlockedIds.has(achievement.id))
    .sort(sortAchievements);
}

export function getAchievementSummary(achievements: Achievement[]): AchievementSummary {
  const sorted = achievements.slice().sort(sortAchievements);
  const unlockedAchievements = sorted.filter((achievement) => achievement.isUnlocked);
  const recentAchievement = unlockedAchievements
    .slice()
    .sort((first, second) => {
      const firstTime = first.unlockedAt ? Date.parse(first.unlockedAt) : 0;
      const secondTime = second.unlockedAt ? Date.parse(second.unlockedAt) : 0;
      return secondTime - firstTime;
    })[0];

  return {
    total: sorted.length,
    unlocked: unlockedAchievements.length,
    nextAchievement: getNextAchievement(sorted),
    recentAchievement,
  };
}

export function getNextAchievement(achievements: Achievement[]) {
  return achievements
    .filter((achievement) => !achievement.isUnlocked)
    .sort((first, second) => {
      const firstRatio = first.progressTarget === 0 ? 0 : first.progressCurrent / first.progressTarget;
      const secondRatio = second.progressTarget === 0 ? 0 : second.progressCurrent / second.progressTarget;

      return secondRatio - firstRatio || first.sortOrder - second.sortOrder;
    })[0];
}

export function sortAchievements(first: Achievement, second: Achievement) {
  return first.sortOrder - second.sortOrder || first.title.localeCompare(second.title);
}

function getAchievementStats(
  history: CompletedWorkoutSession[],
  weeklyGoal: number,
  weekStartsOn: 'monday' | 'sunday',
  now: Date,
) {
  const weekCounts = getWeekCounts(history, weekStartsOn);
  const weekStarts = Array.from(weekCounts.keys()).sort((first, second) => first - second);
  const currentWeekStart = getWeekStart(now.getTime(), weekStartsOn);
  const personalRecords = history.flatMap((session) => session.personalRecordsDetected ?? []);
  const allSets = history.flatMap((session) =>
    session.exercises.flatMap((exercise) => exercise.sets ?? []),
  );

  return {
    totalWorkouts: history.length,
    maxWorkoutsInWeek: Math.max(0, ...Array.from(weekCounts.values())),
    hitWeeklyGoal: Array.from(weekCounts.values()).some((count) => count >= weeklyGoal),
    currentWeekProgress: weekCounts.get(currentWeekStart) ?? 0,
    trainingWeekCount: weekCounts.size,
    maxConsecutiveTrainingWeeks: getMaxConsecutiveWeeks(weekStarts),
    longestDurationSeconds: Math.max(0, ...history.map((session) => session.durationSeconds)),
    hasQuickWorkout: history.some((session) => session.durationSeconds > 0 && session.durationSeconds < 20 * 60),
    hasLoggedWeight: allSets.some((set) => set.completed && (set.completedWeight ?? 0) > 0),
    totalVolume: history.reduce((total, session) => total + (session.totalVolume ?? 0), 0),
    hasMaxWeightPr: personalRecords.some((record) => record.type === 'max_weight'),
    hasMaxRepsPr: personalRecords.some((record) => record.type === 'max_reps'),
    personalRecordCount: personalRecords.length,
    customWorkoutCount: history.filter((session) => session.workoutSource === 'custom').length,
  };
}

function getWeekCounts(history: CompletedWorkoutSession[], weekStartsOn: 'monday' | 'sunday') {
  const counts = new Map<number, number>();

  history.forEach((session) => {
    const weekStart = getWeekStart(session.completedAt, weekStartsOn);
    counts.set(weekStart, (counts.get(weekStart) ?? 0) + 1);
  });

  return counts;
}

function getWeekStart(timestamp: number, weekStartsOn: 'monday' | 'sunday') {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  const day = date.getDay();
  const offset = weekStartsOn === 'monday' ? (day + 6) % 7 : day;
  date.setDate(date.getDate() - offset);

  return date.getTime();
}

function getMaxConsecutiveWeeks(weekStarts: number[]) {
  if (weekStarts.length === 0) {
    return 0;
  }

  let best = 1;
  let current = 1;

  for (let index = 1; index < weekStarts.length; index += 1) {
    const weeksBetween = Math.round((weekStarts[index] - weekStarts[index - 1]) / (7 * 24 * 60 * 60 * 1000));

    if (weeksBetween === 1) {
      current += 1;
    } else {
      current = 1;
    }

    best = Math.max(best, current);
  }

  return best;
}
