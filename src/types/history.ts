export type WorkoutSource = 'template' | 'custom';
export type WeightUnit = 'kg' | 'lb';

export type PersonalRecordType =
  | 'max_weight'
  | 'max_reps'
  | 'best_set_volume'
  | 'best_exercise_volume'
  | 'estimated_1rm';

export type WorkoutSetLog = {
  id: string;
  setNumber: number;
  plannedReps: number;
  completedReps: number;
  plannedWeight?: number;
  completedWeight?: number;
  weightUnit: WeightUnit;
  rpe?: number;
  completed: boolean;
  completedAt?: string;
  notes?: string;
};

export type PersonalRecord = {
  id: string;
  type: PersonalRecordType;
  exerciseId: string;
  exerciseName: string;
  value: number;
  unit?: string;
  message: string;
};

export type CompletedWorkoutExercise = {
  workoutExerciseId?: string;
  exerciseId: string;
  name: string;
  plannedSets: number;
  completedSets: number;
  repsPerSet: number;
  plannedReps: number;
  completedReps: number;
  restSeconds: number;
  defaultWeight?: number;
  weightUnit?: WeightUnit;
  sets?: WorkoutSetLog[];
  exerciseNotes?: string;
  totalVolume?: number;
  averageRpe?: number;
  bestSet?: WorkoutSetLog;
};

export type CompletedWorkoutSession = {
  id: string;
  workoutName: string;
  workoutSource: WorkoutSource;
  templateId?: string;
  startedAt: number;
  completedAt: number;
  durationSeconds: number;
  exercises: CompletedWorkoutExercise[];
  totalPlannedSets: number;
  totalCompletedSets: number;
  totalPlannedReps: number;
  totalCompletedReps: number;
  completionPercent: number;
  totalVolume?: number;
  averageRpe?: number;
  bestSet?: WorkoutSetLog;
  personalRecordsDetected?: PersonalRecord[];
};
