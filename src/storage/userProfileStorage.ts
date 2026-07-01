import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  EquipmentPreference,
  ExperienceLevel,
  FitnessGoal,
  FocusArea,
  IntensityLevel,
  LimitationOption,
  TrainingLocation,
  TrainingStyle,
  UserProfile,
} from '@/types/userProfile';

const USER_PROFILE_KEY = 'beyond-limit.user-profile.v1';

const fitnessGoals: FitnessGoal[] = [
  'build_strength',
  'build_muscle',
  'lose_fat',
  'improve_endurance',
  'get_healthier',
  'stay_consistent',
];
const experienceLevels: ExperienceLevel[] = ['beginner', 'intermediate', 'advanced'];
const trainingLocations: TrainingLocation[] = ['home', 'gym', 'outdoor', 'mixed'];
const equipmentPreferences: EquipmentPreference[] = [
  'none',
  'pull_up_bar',
  'dumbbells',
  'barbell',
  'bench',
  'resistance_bands',
  'machines',
  'kettlebell',
];
const trainingStyles: TrainingStyle[] = [
  'bodyweight',
  'strength',
  'hypertrophy',
  'conditioning',
  'mobility',
  'short_sessions',
];
const focusAreas: FocusArea[] = [
  'full_body',
  'upper_body',
  'lower_body',
  'core',
  'push',
  'pull',
  'legs',
];
const limitationOptions: LimitationOption[] = [
  'none',
  'shoulder',
  'wrist',
  'knee',
  'back',
  'limited_space',
  'low_noise',
];
const intensityLevels: IntensityLevel[] = ['easy', 'moderate', 'hard'];

export const defaultUserProfile: UserProfile = {
  id: 'local-user',
  onboardingCompleted: false,
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
  primaryGoal: 'stay_consistent',
  experienceLevel: 'beginner',
  trainingLocation: 'home',
  availableEquipment: ['none'],
  preferredWorkoutDaysPerWeek: 3,
  preferredWorkoutDurationMinutes: 30,
  preferredTrainingStyle: ['bodyweight'],
  focusAreas: ['full_body'],
  limitations: ['none'],
  preferredIntensity: 'moderate',
  wantsMotivation: true,
  wantsSafetyReminders: true,
};

export function createDefaultUserProfile(overrides?: Partial<UserProfile>): UserProfile {
  const now = new Date().toISOString();

  return normalizeUserProfile({
    ...defaultUserProfile,
    id: `local-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
}

export async function getUserProfile() {
  try {
    const rawProfile = await AsyncStorage.getItem(USER_PROFILE_KEY);

    if (!rawProfile) {
      return createDefaultUserProfile();
    }

    return normalizeUserProfile(JSON.parse(rawProfile));
  } catch (error) {
    console.warn('Unable to read user profile.', error);
    return createDefaultUserProfile();
  }
}

export async function saveUserProfile(profile: UserProfile) {
  const normalizedProfile = normalizeUserProfile({
    ...profile,
    updatedAt: new Date().toISOString(),
  });

  await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(normalizedProfile));
  return normalizedProfile;
}

export async function updateUserProfile(partialProfile: Partial<UserProfile>) {
  const currentProfile = await getUserProfile();
  return saveUserProfile({
    ...currentProfile,
    ...partialProfile,
    availableEquipment: partialProfile.availableEquipment ?? currentProfile.availableEquipment,
    preferredTrainingStyle:
      partialProfile.preferredTrainingStyle ?? currentProfile.preferredTrainingStyle,
    focusAreas: partialProfile.focusAreas ?? currentProfile.focusAreas,
    limitations: partialProfile.limitations ?? currentProfile.limitations,
  });
}

export async function resetUserProfile() {
  await AsyncStorage.removeItem(USER_PROFILE_KEY);
  return createDefaultUserProfile();
}

export async function hasCompletedOnboarding() {
  const profile = await getUserProfile();
  return profile.onboardingCompleted;
}

function normalizeUserProfile(value: unknown): UserProfile {
  const profile = value && typeof value === 'object' ? (value as Partial<UserProfile>) : {};
  const createdAt = readString(profile.createdAt, new Date().toISOString());
  const equipment = normalizeExclusiveList(
    profile.availableEquipment,
    equipmentPreferences,
    ['none'],
    'none',
  );
  const limitations = normalizeExclusiveList(profile.limitations, limitationOptions, ['none'], 'none');

  return {
    id: readString(profile.id, `local-${Date.now()}`),
    onboardingCompleted: readBoolean(profile.onboardingCompleted, false),
    createdAt,
    updatedAt: readString(profile.updatedAt, createdAt),
    displayName: readOptionalString(profile.displayName),
    primaryGoal: readUnion(profile.primaryGoal, fitnessGoals, 'stay_consistent'),
    experienceLevel: readUnion(profile.experienceLevel, experienceLevels, 'beginner'),
    trainingLocation: readUnion(profile.trainingLocation, trainingLocations, 'home'),
    availableEquipment: equipment,
    preferredWorkoutDaysPerWeek: clampInteger(profile.preferredWorkoutDaysPerWeek, 1, 7, 3),
    preferredWorkoutDurationMinutes: readUnion(
      profile.preferredWorkoutDurationMinutes,
      [15, 20, 30, 45, 60],
      30,
    ),
    preferredTrainingStyle: normalizeList(profile.preferredTrainingStyle, trainingStyles, [
      'bodyweight',
    ]),
    focusAreas: normalizeList(profile.focusAreas, focusAreas, ['full_body']),
    limitations,
    preferredIntensity: readUnion(profile.preferredIntensity, intensityLevels, 'moderate'),
    wantsMotivation: readBoolean(profile.wantsMotivation, true),
    wantsSafetyReminders: readBoolean(profile.wantsSafetyReminders, true),
  };
}

function normalizeList<T extends string>(value: unknown, allowed: readonly T[], fallback: T[]) {
  if (!Array.isArray(value)) {
    return fallback;
  }

  const normalized = value.filter((item): item is T => allowed.includes(item as T));
  return Array.from(new Set(normalized)).length > 0 ? Array.from(new Set(normalized)) : fallback;
}

function normalizeExclusiveList<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T[],
  exclusiveValue: T,
) {
  const normalized = normalizeList(value, allowed, fallback);

  if (normalized.includes(exclusiveValue)) {
    return [exclusiveValue];
  }

  return normalized;
}

function readUnion<T>(value: unknown, allowed: readonly T[], fallback: T) {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function readString(value: unknown, fallback: string) {
  return typeof value === 'string' && value.trim().length > 0 ? value : fallback;
}

function readOptionalString(value: unknown) {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmedValue = value.trim();
  return trimmedValue.length > 0 ? trimmedValue : undefined;
}

function readBoolean(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback;
}

function clampInteger(value: unknown, min: number, max: number, fallback: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}
