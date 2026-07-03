export type StatsMetric = 'sets' | 'reps';
export type WeekStart = 'monday' | 'sunday';
export type WeightUnit = 'kg' | 'lb';
export type DistanceUnit = 'km' | 'mi';

export type WorkoutDefaultSettings = {
  defaultSets: number;
  defaultReps: number;
  defaultRestSeconds: number;
};

export type TimerSettings = {
  autoStartRestTimer: boolean;
  vibrateOnRestComplete: boolean;
  showCountdownBeforeWorkout: boolean;
  countdownSeconds: number;
  confirmBeforeResetWorkout: boolean;
  confirmBeforeCancelWorkout: boolean;
};

export type StatsSettings = {
  defaultStatsMetric: StatsMetric;
  chartSessionLimit: number;
  weekStartsOn: WeekStart;
};

export type UnitSettings = {
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
};

export type AppBehaviorSettings = {
  showWorkoutTips: boolean;
  showCompletionCelebration: boolean;
  showExerciseAnimations: boolean;
  showAchievementCelebrations: boolean;
  enableWeightTracking: boolean;
  enableRpeTracking: boolean;
  showProgressiveOverloadSuggestions: boolean;
};

export type SafetySettings = {
  showSafetyReminder: boolean;
};

export type AppSettings = {
  workoutDefaults: WorkoutDefaultSettings;
  timer: TimerSettings;
  stats: StatsSettings;
  units: UnitSettings;
  app: AppBehaviorSettings;
  safety: SafetySettings;
};
