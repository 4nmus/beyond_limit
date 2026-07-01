import {
  EquipmentPreference,
  ExperienceLevel,
  FitnessGoal,
  FocusArea,
  LimitationOption,
  TrainingLocation,
  TrainingStyle,
} from '@/types/userProfile';

export const goalLabels: Record<FitnessGoal, string> = {
  build_strength: 'Build strength',
  build_muscle: 'Build muscle',
  lose_fat: 'Lose fat',
  improve_endurance: 'Improve endurance',
  get_healthier: 'Get healthier',
  stay_consistent: 'Stay consistent',
};

export const experienceLabels: Record<ExperienceLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export const locationLabels: Record<TrainingLocation, string> = {
  home: 'Home',
  gym: 'Gym',
  outdoor: 'Outdoor',
  mixed: 'Mixed',
};

export const equipmentLabels: Record<EquipmentPreference, string> = {
  none: 'None',
  pull_up_bar: 'Pull-up bar',
  dumbbells: 'Dumbbells',
  barbell: 'Barbell',
  bench: 'Bench',
  resistance_bands: 'Resistance bands',
  machines: 'Machines',
  kettlebell: 'Kettlebell',
};

export const styleLabels: Record<TrainingStyle, string> = {
  bodyweight: 'Bodyweight',
  strength: 'Strength',
  hypertrophy: 'Hypertrophy',
  conditioning: 'Conditioning',
  mobility: 'Mobility',
  short_sessions: 'Short sessions',
};

export const focusLabels: Record<FocusArea, string> = {
  full_body: 'Full body',
  upper_body: 'Upper body',
  lower_body: 'Lower body',
  core: 'Core',
  push: 'Push',
  pull: 'Pull',
  legs: 'Legs',
};

export const limitationLabels: Record<LimitationOption, string> = {
  none: 'None',
  shoulder: 'Shoulder',
  wrist: 'Wrist',
  knee: 'Knee',
  back: 'Back',
  limited_space: 'Limited space',
  low_noise: 'Low noise',
};
