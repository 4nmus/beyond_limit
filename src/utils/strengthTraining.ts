import { ExerciseDefinition, getExerciseDefinition } from '@/data/exercises';
import {
  CompletedWorkoutExercise,
  CompletedWorkoutSession,
  PersonalRecord,
  WeightUnit,
  WorkoutSetLog,
} from '@/types/history';

export function isWeightedExercise(exercise?: ExerciseDefinition | null) {
  if (!exercise) {
    return false;
  }

  const equipment = exercise.equipment.toLowerCase();
  return ['barbell', 'dumbbell', 'kettlebell', 'machine', 'cable', 'lever', 'sled'].some((item) =>
    equipment.includes(item),
  );
}

export function getSetVolume(set: WorkoutSetLog) {
  return set.completed && set.completedWeight ? set.completedReps * set.completedWeight : 0;
}

export function getAverageRpe(sets: WorkoutSetLog[]) {
  const rpes = sets
    .map((set) => set.rpe)
    .filter((rpe): rpe is number => typeof rpe === 'number' && Number.isFinite(rpe));

  if (rpes.length === 0) {
    return undefined;
  }

  return roundToOne(rpes.reduce((total, rpe) => total + rpe, 0) / rpes.length);
}

export function getBestSet(sets: WorkoutSetLog[]) {
  return sets
    .filter((set) => set.completed)
    .sort(
      (first, second) =>
        getSetVolume(second) - getSetVolume(first) ||
        (second.completedWeight ?? 0) - (first.completedWeight ?? 0) ||
        second.completedReps - first.completedReps,
    )[0];
}

export function normalizeCompletedSession(value: CompletedWorkoutSession): CompletedWorkoutSession {
  const exercises = value.exercises.map(normalizeCompletedExercise);
  const allSets = exercises.flatMap((exercise) => exercise.sets ?? []);
  const totalVolume = allSets.reduce((total, set) => total + getSetVolume(set), 0);

  return {
    ...value,
    exercises,
    totalVolume,
    averageRpe: getAverageRpe(allSets),
    bestSet: getBestSet(allSets),
    personalRecordsDetected: Array.isArray(value.personalRecordsDetected)
      ? value.personalRecordsDetected
      : [],
  };
}

export function normalizeCompletedExercise(exercise: CompletedWorkoutExercise): CompletedWorkoutExercise {
  const weightUnit = exercise.weightUnit ?? 'kg';
  const sets =
    Array.isArray(exercise.sets) && exercise.sets.length > 0
      ? exercise.sets.map((set, index) => normalizeSetLog(set, index + 1, exercise.repsPerSet, weightUnit))
      : createLegacySetLogs(exercise, weightUnit);
  const completedSets = sets.filter((set) => set.completed).length;
  const completedReps = sets.reduce((total, set) => total + (set.completed ? set.completedReps : 0), 0);
  const plannedReps = sets.reduce((total, set) => total + set.plannedReps, 0);
  const totalVolume = sets.reduce((total, set) => total + getSetVolume(set), 0);

  return {
    ...exercise,
    plannedSets: Math.max(exercise.plannedSets, sets.length),
    completedSets,
    plannedReps,
    completedReps,
    weightUnit,
    sets,
    totalVolume,
    averageRpe: getAverageRpe(sets),
    bestSet: getBestSet(sets),
  };
}

export function detectPersonalRecords(
  session: CompletedWorkoutSession,
  previousHistory: CompletedWorkoutSession[],
): PersonalRecord[] {
  const previousExercises = new Map<string, CompletedWorkoutExercise[]>();

  previousHistory.forEach((historySession) => {
    normalizeCompletedSession(historySession).exercises.forEach((exercise) => {
      previousExercises.set(exercise.exerciseId, [
        ...(previousExercises.get(exercise.exerciseId) ?? []),
        exercise,
      ]);
    });
  });

  return normalizeCompletedSession(session).exercises.flatMap((exercise) =>
    detectExerciseRecords(exercise, previousExercises.get(exercise.exerciseId) ?? []),
  );
}

export function estimateOneRepMax(weight: number | undefined, reps: number) {
  if (!weight || reps <= 0 || reps > 12) {
    return undefined;
  }

  return roundToOne(weight * (1 + reps / 30));
}

function detectExerciseRecords(
  exercise: CompletedWorkoutExercise,
  previousExercises: CompletedWorkoutExercise[],
) {
  const records: PersonalRecord[] = [];
  const previousSets = previousExercises.flatMap((item) => item.sets ?? []);
  const currentSets = exercise.sets?.filter((set) => set.completed) ?? [];
  const exerciseVolume = exercise.totalVolume ?? 0;
  const previousExerciseVolume = Math.max(0, ...previousExercises.map((item) => item.totalVolume ?? 0));
  const definition = getExerciseDefinition(exercise.exerciseId);

  const maxWeight = Math.max(0, ...currentSets.map((set) => set.completedWeight ?? 0));
  const previousMaxWeight = Math.max(0, ...previousSets.map((set) => set.completedWeight ?? 0));
  if (maxWeight > 0 && maxWeight > previousMaxWeight) {
    records.push(createRecord('max_weight', exercise, maxWeight, exercise.weightUnit, 'Heaviest set'));
  }

  const maxReps = Math.max(0, ...currentSets.map((set) => set.completedReps));
  const previousMaxReps = Math.max(0, ...previousSets.map((set) => set.completedReps));
  if (maxReps > previousMaxReps) {
    records.push(createRecord('max_reps', exercise, maxReps, 'reps', 'Most reps in a set'));
  }

  const bestSetVolume = Math.max(0, ...currentSets.map(getSetVolume));
  const previousBestSetVolume = Math.max(0, ...previousSets.map(getSetVolume));
  if (bestSetVolume > 0 && bestSetVolume > previousBestSetVolume) {
    records.push(createRecord('best_set_volume', exercise, bestSetVolume, exercise.weightUnit, 'Best set volume'));
  }

  if (exerciseVolume > 0 && exerciseVolume > previousExerciseVolume) {
    records.push(
      createRecord('best_exercise_volume', exercise, exerciseVolume, exercise.weightUnit, 'Best exercise volume'),
    );
  }

  if (isWeightedExercise(definition)) {
    const currentBestOneRm = Math.max(
      0,
      ...currentSets.map((set) => estimateOneRepMax(set.completedWeight, set.completedReps) ?? 0),
    );
    const previousBestOneRm = Math.max(
      0,
      ...previousSets.map((set) => estimateOneRepMax(set.completedWeight, set.completedReps) ?? 0),
    );

    if (currentBestOneRm > 0 && currentBestOneRm > previousBestOneRm) {
      records.push(createRecord('estimated_1rm', exercise, currentBestOneRm, exercise.weightUnit, 'Estimated 1RM'));
    }
  }

  return records;
}

function createRecord(
  type: PersonalRecord['type'],
  exercise: CompletedWorkoutExercise,
  value: number,
  unit: string | undefined,
  label: string,
): PersonalRecord {
  return {
    id: `${exercise.exerciseId}-${type}-${value}`,
    type,
    exerciseId: exercise.exerciseId,
    exerciseName: exercise.name,
    value: roundToOne(value),
    unit,
    message: `${label}: ${exercise.name} ${roundToOne(value)}${unit ? ` ${unit}` : ''}`,
  };
}

function normalizeSetLog(
  value: Partial<WorkoutSetLog>,
  setNumber: number,
  plannedReps: number,
  weightUnit: WeightUnit,
): WorkoutSetLog {
  const completed = typeof value.completed === 'boolean' ? value.completed : false;
  const completedReps = readNumber(value.completedReps, plannedReps);

  return {
    id: typeof value.id === 'string' ? value.id : `set-${setNumber}`,
    setNumber: readNumber(value.setNumber, setNumber),
    plannedReps: readNumber(value.plannedReps, plannedReps),
    completedReps,
    plannedWeight: readOptionalNumber(value.plannedWeight),
    completedWeight: readOptionalNumber(value.completedWeight),
    weightUnit: value.weightUnit === 'lb' ? 'lb' : weightUnit,
    rpe: readRpe(value.rpe),
    completed,
    completedAt: typeof value.completedAt === 'string' ? value.completedAt : undefined,
    notes: typeof value.notes === 'string' ? value.notes : undefined,
  };
}

function createLegacySetLogs(exercise: CompletedWorkoutExercise, weightUnit: WeightUnit) {
  return Array.from({ length: exercise.plannedSets }, (_, index) => {
    const setNumber = index + 1;
    const completed = setNumber <= exercise.completedSets;

    return {
      id: `${exercise.exerciseId}-${setNumber}`,
      setNumber,
      plannedReps: exercise.repsPerSet,
      completedReps: completed ? exercise.repsPerSet : 0,
      weightUnit,
      completed,
    };
  });
}

function readNumber(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function readOptionalNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function readRpe(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return undefined;
  }

  return Math.min(10, Math.max(1, Math.round(value)));
}

function roundToOne(value: number) {
  return Math.round(value * 10) / 10;
}
