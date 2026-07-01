import { WorkoutExercise } from '@/data/workoutTemplates';
import { CompletedWorkoutExercise, CompletedWorkoutSession, WeightUnit } from '@/types/history';
import { UserProfile } from '@/types/userProfile';
import { getAverageRpe, normalizeCompletedSession } from '@/utils/strengthTraining';

export type ProgressiveOverloadSuggestion = {
  exerciseId: string;
  exerciseName: string;
  message: string;
  reason: string;
};

export function getProgressiveOverloadSuggestions({
  history,
  latestExercises,
  profile,
  unit,
}: {
  history: CompletedWorkoutSession[];
  latestExercises: CompletedWorkoutExercise[];
  profile?: UserProfile | null;
  unit: WeightUnit;
}): ProgressiveOverloadSuggestion[] {
  return latestExercises.slice(0, 4).map((exercise) => {
    const sets = exercise.sets ?? [];
    const completedSets = sets.filter((set) => set.completed);
    const completedAll = completedSets.length >= exercise.plannedSets;
    const hitReps = completedSets.every((set) => set.completedReps >= set.plannedReps);
    const averageRpe = getAverageRpe(completedSets);
    const hasWeight = completedSets.some((set) => (set.completedWeight ?? 0) > 0);
    const conservative = profile?.limitations.some((item) => item !== 'none') ?? false;

    if (history.length <= 1) {
      return {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.name,
        message: `Next time: repeat ${exercise.name} once to establish a baseline.`,
        reason: 'There is not enough previous data yet.',
      };
    }

    if (completedAll && hitReps && (!averageRpe || averageRpe <= 7)) {
      const weightStep = unit === 'kg' ? (conservative ? 1 : 2.5) : conservative ? 2.5 : 5;
      return {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.name,
        message: hasWeight
          ? `Next time: consider +${weightStep} ${unit} for ${exercise.name}.`
          : `Next time: try ${exercise.repsPerSet + 1} reps per set for ${exercise.name}.`,
        reason: 'You completed the planned work at moderate effort.',
      };
    }

    if (completedAll && hitReps && averageRpe && averageRpe <= 9) {
      return {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.name,
        message: `Next time: keep ${exercise.name} the same.`,
        reason: 'You completed the work, but effort was high enough to repeat it.',
      };
    }

    return {
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.name,
      message: `Next time: reduce reps or weight slightly for ${exercise.name}, or rest longer.`,
      reason: 'Some planned reps were missed or effort was very high.',
    };
  });
}

export function getTemplateProgressionSuggestions({
  history,
  profile,
  templateExercises,
  unit,
}: {
  history: CompletedWorkoutSession[];
  profile?: UserProfile | null;
  templateExercises: WorkoutExercise[];
  unit: WeightUnit;
}) {
  const normalizedHistory = history.map(normalizeCompletedSession);
  const latestByExercise = templateExercises
    .map((exercise) =>
      normalizedHistory
        .flatMap((session) => session.exercises)
        .find((loggedExercise) => loggedExercise.exerciseId === exercise.exerciseId),
    )
    .filter((exercise): exercise is CompletedWorkoutExercise => Boolean(exercise));

  return getProgressiveOverloadSuggestions({
    history: normalizedHistory,
    latestExercises: latestByExercise,
    profile,
    unit,
  });
}
