import { getExerciseDefinition } from '@/data/exercises';
import { formatDuration } from '@/utils/formatters';

export type WorkoutExercise = {
  id: string;
  exerciseId: string;
  name: string;
  sets: number;
  reps: number;
  restSeconds: number;
  defaultWeight?: number;
  weightUnit?: 'kg' | 'lb';
};

export type WorkoutTemplate = {
  id: string;
  name: string;
  description?: string;
  exercises: WorkoutExercise[];
};

export type ActiveWorkout = {
  id: string;
  name: string;
  source: 'template' | 'custom';
  exercises: WorkoutExercise[];
  startedAt: number;
  completedSetsByExerciseId: Record<string, number>;
  exerciseLogs?: import('@/types/history').CompletedWorkoutExercise[];
};

function createWorkoutExercise(exerciseId: string, overrides?: Partial<WorkoutExercise>): WorkoutExercise {
  const exercise = getExerciseDefinition(exerciseId);

  if (!exercise) {
    throw new Error(`Unknown exercise id: ${exerciseId}`);
  }

  return {
    id: overrides?.id ?? exercise.id,
    exerciseId: exercise.id,
    name: overrides?.name ?? exercise.name,
    sets: overrides?.sets ?? exercise.defaultSets,
    reps: overrides?.reps ?? exercise.defaultReps,
    restSeconds: overrides?.restSeconds ?? exercise.defaultRestSeconds,
  };
}

export const workoutTemplates: WorkoutTemplate[] = [
  {
    id: 'core',
    name: 'Core',
    description: 'A focused bodyweight workout for push strength and abs.',
    exercises: [
      createWorkoutExercise('0662', { id: 'push-ups', name: 'Push ups', sets: 5, reps: 10 }),
      createWorkoutExercise('0001', { id: 'crunches', name: 'Crunches', sets: 5, reps: 15 }),
    ],
  },
  {
    id: 'body',
    name: 'Body',
    description: 'A simple full-body bodyweight session.',
    exercises: [
      createWorkoutExercise('0662', { id: 'push-ups', name: 'Push ups', sets: 5, reps: 10 }),
      createWorkoutExercise('0652', { id: 'pull-ups', name: 'Pull ups', sets: 5, reps: 10 }),
      createWorkoutExercise('0001', { id: 'crunches', name: 'Crunches', sets: 5, reps: 15 }),
    ],
  },
];

export function getWorkoutTemplate(templateId: string | string[] | undefined) {
  const id = Array.isArray(templateId) ? templateId[0] : templateId;
  return workoutTemplates.find((template) => template.id === id);
}

export function getTotalSets(template: WorkoutTemplate) {
  return template.exercises.reduce((total, exercise) => total + exercise.sets, 0);
}

export function getTotalReps(template: WorkoutTemplate) {
  return template.exercises.reduce((total, exercise) => total + exercise.sets * exercise.reps, 0);
}

export { formatDuration };
