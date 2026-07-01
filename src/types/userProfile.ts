export type FitnessGoal =
  | 'build_strength'
  | 'build_muscle'
  | 'lose_fat'
  | 'improve_endurance'
  | 'get_healthier'
  | 'stay_consistent';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type TrainingLocation = 'home' | 'gym' | 'outdoor' | 'mixed';

export type EquipmentPreference =
  | 'none'
  | 'pull_up_bar'
  | 'dumbbells'
  | 'barbell'
  | 'bench'
  | 'resistance_bands'
  | 'machines'
  | 'kettlebell';

export type TrainingStyle =
  | 'bodyweight'
  | 'strength'
  | 'hypertrophy'
  | 'conditioning'
  | 'mobility'
  | 'short_sessions';

export type FocusArea =
  | 'full_body'
  | 'upper_body'
  | 'lower_body'
  | 'core'
  | 'push'
  | 'pull'
  | 'legs';

export type LimitationOption =
  | 'none'
  | 'shoulder'
  | 'wrist'
  | 'knee'
  | 'back'
  | 'limited_space'
  | 'low_noise';

export type IntensityLevel = 'easy' | 'moderate' | 'hard';

export type UserProfile = {
  id: string;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
  displayName?: string;
  primaryGoal: FitnessGoal;
  experienceLevel: ExperienceLevel;
  trainingLocation: TrainingLocation;
  availableEquipment: EquipmentPreference[];
  preferredWorkoutDaysPerWeek: number;
  preferredWorkoutDurationMinutes: number;
  preferredTrainingStyle: TrainingStyle[];
  focusAreas: FocusArea[];
  limitations: LimitationOption[];
  preferredIntensity: IntensityLevel;
  wantsMotivation: boolean;
  wantsSafetyReminders: boolean;
};
