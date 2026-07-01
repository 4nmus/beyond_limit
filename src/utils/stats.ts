import { CompletedWorkoutSession } from '@/types/history';
import { getAverageRpe, normalizeCompletedSession } from '@/utils/strengthTraining';

export type WorkoutStats = {
  totalWorkouts: number;
  totalSets: number;
  totalReps: number;
  totalDurationSeconds: number;
  averageDurationSeconds: number;
  currentStreakDays: number;
  workoutsThisWeek: number;
  totalVolume: number;
  totalWeightedReps: number;
  averageRpe?: number;
  personalRecordCount: number;
  heaviestLoggedSet?: {
    exerciseName: string;
    weight: number;
    reps: number;
    unit: string;
  };
  lastWorkout?: CompletedWorkoutSession;
  mostTrainedExercise?: {
    name: string;
    completedSets: number;
    completedReps: number;
  };
  bestWorkoutByReps?: CompletedWorkoutSession;
  bestWorkoutBySets?: CompletedWorkoutSession;
};

export function calculateWorkoutStats(history: CompletedWorkoutSession[]): WorkoutStats {
  const normalizedHistory = history.map(normalizeCompletedSession);
  const allSets = normalizedHistory.flatMap((session) =>
    session.exercises.flatMap((exercise) =>
      (exercise.sets ?? []).map((set) => ({ ...set, exerciseName: exercise.name })),
    ),
  );
  const weightedSets = allSets.filter((set) => set.completed && (set.completedWeight ?? 0) > 0);
  const totalWorkouts = normalizedHistory.length;
  const totalSets = normalizedHistory.reduce((total, session) => total + session.totalCompletedSets, 0);
  const totalReps = normalizedHistory.reduce((total, session) => total + session.totalCompletedReps, 0);
  const totalDurationSeconds = history.reduce(
    (total, session) => total + session.durationSeconds,
    0,
  );
  const heaviestSet = weightedSets
    .slice()
    .sort((first, second) => (second.completedWeight ?? 0) - (first.completedWeight ?? 0))[0];

  return {
    totalWorkouts,
    totalSets,
    totalReps,
    totalDurationSeconds,
    averageDurationSeconds: totalWorkouts === 0 ? 0 : totalDurationSeconds / totalWorkouts,
    currentStreakDays: getCurrentStreakDays(normalizedHistory),
    workoutsThisWeek: getWorkoutsThisWeek(normalizedHistory),
    totalVolume: normalizedHistory.reduce((total, session) => total + (session.totalVolume ?? 0), 0),
    totalWeightedReps: weightedSets.reduce((total, set) => total + set.completedReps, 0),
    averageRpe: getAverageRpe(allSets),
    personalRecordCount: normalizedHistory.reduce(
      (total, session) => total + (session.personalRecordsDetected?.length ?? 0),
      0,
    ),
    heaviestLoggedSet: heaviestSet?.completedWeight
      ? {
          exerciseName: heaviestSet.exerciseName,
          weight: heaviestSet.completedWeight,
          reps: heaviestSet.completedReps,
          unit: heaviestSet.weightUnit,
        }
      : undefined,
    lastWorkout: getLatestWorkout(normalizedHistory),
    mostTrainedExercise: getMostTrainedExercise(normalizedHistory),
    bestWorkoutByReps: getBestWorkout(normalizedHistory, 'totalCompletedReps'),
    bestWorkoutBySets: getBestWorkout(normalizedHistory, 'totalCompletedSets'),
  };
}

export function getWorkoutNames(history: CompletedWorkoutSession[]) {
  return Array.from(new Set(history.map((session) => session.workoutName))).sort((a, b) =>
    a.localeCompare(b),
  );
}

function getLatestWorkout(history: CompletedWorkoutSession[]) {
  return [...history].sort((first, second) => second.completedAt - first.completedAt)[0];
}

function getWorkoutsThisWeek(history: CompletedWorkoutSession[]) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay());

  return history.filter((session) => session.completedAt >= start.getTime()).length;
}

function getCurrentStreakDays(history: CompletedWorkoutSession[]) {
  const workoutDays = new Set(
    history.map((session) => {
      const date = new Date(session.completedAt);
      date.setHours(0, 0, 0, 0);
      return date.getTime();
    }),
  );

  if (workoutDays.size === 0) {
    return 0;
  }

  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  if (!workoutDays.has(cursor.getTime())) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (workoutDays.has(cursor.getTime())) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function getBestWorkout(
  history: CompletedWorkoutSession[],
  metric: 'totalCompletedReps' | 'totalCompletedSets',
) {
  return history.reduce<CompletedWorkoutSession | undefined>((best, session) => {
    if (!best || session[metric] > best[metric]) {
      return session;
    }

    return best;
  }, undefined);
}

function getMostTrainedExercise(history: CompletedWorkoutSession[]) {
  const totalsByName = new Map<string, { name: string; completedSets: number; completedReps: number }>();

  history.forEach((session) => {
    session.exercises.forEach((exercise) => {
      const current = totalsByName.get(exercise.name) ?? {
        name: exercise.name,
        completedSets: 0,
        completedReps: 0,
      };

      totalsByName.set(exercise.name, {
        ...current,
        completedSets: current.completedSets + exercise.completedSets,
        completedReps: current.completedReps + exercise.completedReps,
      });
    });
  });

  return Array.from(totalsByName.values()).sort(
    (first, second) =>
      second.completedReps - first.completedReps || second.completedSets - first.completedSets,
  )[0];
}
