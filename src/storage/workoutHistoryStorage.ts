import AsyncStorage from '@react-native-async-storage/async-storage';

import { CompletedWorkoutSession } from '@/types/history';
import { normalizeCompletedSession } from '@/utils/strengthTraining';

const WORKOUT_HISTORY_KEY = 'beyond-limit.workout-history.v1';

export async function getWorkoutHistory() {
  try {
    const rawHistory = await AsyncStorage.getItem(WORKOUT_HISTORY_KEY);

    if (!rawHistory) {
      return [];
    }

    const parsed = JSON.parse(rawHistory);

    if (!Array.isArray(parsed)) {
      console.warn('Workout history payload was not an array.');
      return [];
    }

    return parsed.filter(isCompletedWorkoutSession).map(normalizeCompletedSession).sort(sortNewestFirst);
  } catch (error) {
    console.warn('Unable to read workout history.', error);
    return [];
  }
}

export async function saveWorkoutSession(session: CompletedWorkoutSession) {
  const currentHistory = await getWorkoutHistory();
  const nextHistory = [session, ...currentHistory.filter((item) => item.id !== session.id)].sort(
    sortNewestFirst,
  );

  await AsyncStorage.setItem(WORKOUT_HISTORY_KEY, JSON.stringify(nextHistory));
}

export async function deleteWorkoutSession(sessionId: string) {
  const currentHistory = await getWorkoutHistory();
  const nextHistory = currentHistory.filter((session) => session.id !== sessionId);

  await AsyncStorage.setItem(WORKOUT_HISTORY_KEY, JSON.stringify(nextHistory));
}

export async function clearWorkoutHistory() {
  await AsyncStorage.removeItem(WORKOUT_HISTORY_KEY);
}

function sortNewestFirst(first: CompletedWorkoutSession, second: CompletedWorkoutSession) {
  return second.completedAt - first.completedAt;
}

function isCompletedWorkoutSession(value: unknown): value is CompletedWorkoutSession {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const session = value as Partial<CompletedWorkoutSession>;

  return (
    typeof session.id === 'string' &&
    typeof session.workoutName === 'string' &&
    (session.workoutSource === 'template' || session.workoutSource === 'custom') &&
    typeof session.startedAt === 'number' &&
    typeof session.completedAt === 'number' &&
    typeof session.durationSeconds === 'number' &&
    Array.isArray(session.exercises) &&
    session.exercises.every(isCompletedWorkoutExercise) &&
    typeof session.totalPlannedSets === 'number' &&
    typeof session.totalCompletedSets === 'number' &&
    typeof session.totalPlannedReps === 'number' &&
    typeof session.totalCompletedReps === 'number' &&
    typeof session.completionPercent === 'number'
  );
}

function isCompletedWorkoutExercise(value: unknown) {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const exercise = value as Partial<CompletedWorkoutSession['exercises'][number]>;

  return (
    typeof exercise.exerciseId === 'string' &&
    typeof exercise.name === 'string' &&
    typeof exercise.plannedSets === 'number' &&
    typeof exercise.completedSets === 'number' &&
    typeof exercise.repsPerSet === 'number' &&
    typeof exercise.plannedReps === 'number' &&
    typeof exercise.completedReps === 'number' &&
    typeof exercise.restSeconds === 'number'
  );
}
