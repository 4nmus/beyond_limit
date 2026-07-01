import { ActiveWorkout } from '@/data/workoutTemplates';
import { CompletedWorkoutExercise, CompletedWorkoutSession } from '@/types/history';
import { detectPersonalRecords, getAverageRpe, getBestSet, getSetVolume } from '@/utils/strengthTraining';

export function createCompletedWorkoutSession(
  workout: ActiveWorkout,
  completedAt: number,
  previousHistory: CompletedWorkoutSession[] = [],
): CompletedWorkoutSession {
  const exercises: CompletedWorkoutExercise[] = workout.exercises.map((exercise) => {
    const loggedExercise = workout.exerciseLogs?.find(
      (currentExercise) => currentExercise.workoutExerciseId === exercise.id,
    );

    if (loggedExercise?.sets?.length) {
      const sets = loggedExercise.sets;
      const completedSets = sets.filter((set) => set.completed).length;
      const completedReps = sets.reduce(
        (total, set) => total + (set.completed ? set.completedReps : 0),
        0,
      );
      const plannedReps = sets.reduce((total, set) => total + set.plannedReps, 0);
      const totalVolume = sets.reduce((total, set) => total + getSetVolume(set), 0);

      return {
        ...loggedExercise,
        exerciseId: exercise.exerciseId,
        name: exercise.name,
        plannedSets: exercise.sets,
        completedSets,
        repsPerSet: exercise.reps,
        plannedReps,
        completedReps,
        restSeconds: exercise.restSeconds,
        totalVolume,
        averageRpe: getAverageRpe(sets),
        bestSet: getBestSet(sets),
      };
    }

    const completedSets = Math.min(
      exercise.sets,
      workout.completedSetsByExerciseId[exercise.id] ?? 0,
    );
    const plannedReps = exercise.sets * exercise.reps;
    const completedReps = completedSets * exercise.reps;

    return {
      exerciseId: exercise.exerciseId,
      name: exercise.name,
      plannedSets: exercise.sets,
      completedSets,
      repsPerSet: exercise.reps,
      plannedReps,
      completedReps,
      restSeconds: exercise.restSeconds,
      defaultWeight: exercise.defaultWeight,
      weightUnit: exercise.weightUnit,
    };
  });

  const totalPlannedSets = exercises.reduce((total, exercise) => total + exercise.plannedSets, 0);
  const totalCompletedSets = exercises.reduce(
    (total, exercise) => total + exercise.completedSets,
    0,
  );
  const totalPlannedReps = exercises.reduce((total, exercise) => total + exercise.plannedReps, 0);
  const totalCompletedReps = exercises.reduce(
    (total, exercise) => total + exercise.completedReps,
    0,
  );
  const allSets = exercises.flatMap((exercise) => exercise.sets ?? []);
  const totalVolume = allSets.reduce((total, set) => total + getSetVolume(set), 0);

  const session: CompletedWorkoutSession = {
    id: `${workout.id}-${completedAt}`,
    workoutName: workout.name,
    workoutSource: workout.source,
    templateId: workout.source === 'template' ? workout.id : undefined,
    startedAt: workout.startedAt,
    completedAt,
    durationSeconds: Math.max(0, Math.floor((completedAt - workout.startedAt) / 1000)),
    exercises,
    totalPlannedSets,
    totalCompletedSets,
    totalPlannedReps,
    totalCompletedReps,
    completionPercent:
      totalPlannedSets === 0 ? 0 : Math.round((totalCompletedSets / totalPlannedSets) * 100),
    totalVolume,
    averageRpe: getAverageRpe(allSets),
    bestSet: getBestSet(allSets),
  };
  const personalRecordsDetected = detectPersonalRecords(session, previousHistory);

  return {
    ...session,
    personalRecordsDetected,
  };
}
