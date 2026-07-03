import AsyncStorage from '@react-native-async-storage/async-storage';

import { AppSettings } from '@/types/settings';

const APP_SETTINGS_KEY = 'beyond-limit.app-settings.v1';

export const defaultAppSettings: AppSettings = {
  workoutDefaults: {
    defaultSets: 5,
    defaultReps: 10,
    defaultRestSeconds: 60,
  },
  timer: {
    autoStartRestTimer: true,
    vibrateOnRestComplete: true,
    showCountdownBeforeWorkout: false,
    countdownSeconds: 3,
    confirmBeforeResetWorkout: true,
    confirmBeforeCancelWorkout: true,
  },
  stats: {
    defaultStatsMetric: 'reps',
    chartSessionLimit: 10,
    weekStartsOn: 'monday',
  },
  units: {
    weightUnit: 'kg',
    distanceUnit: 'km',
  },
  app: {
    showWorkoutTips: true,
    showCompletionCelebration: true,
    showExerciseAnimations: true,
    showAchievementCelebrations: true,
    enableWeightTracking: true,
    enableRpeTracking: true,
    showProgressiveOverloadSuggestions: true,
  },
  safety: {
    showSafetyReminder: true,
  },
};

export async function getAppSettings() {
  try {
    const rawSettings = await AsyncStorage.getItem(APP_SETTINGS_KEY);

    if (!rawSettings) {
      return defaultAppSettings;
    }

    return normalizeAppSettings(JSON.parse(rawSettings));
  } catch (error) {
    console.warn('Unable to read app settings.', error);
    return defaultAppSettings;
  }
}

export async function saveAppSettings(settings: AppSettings) {
  const normalizedSettings = normalizeAppSettings(settings);

  await AsyncStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(normalizedSettings));
  return normalizedSettings;
}

export async function updateAppSettings(partialSettings: Partial<AppSettings>) {
  const currentSettings = await getAppSettings();
  return saveAppSettings(mergeSettings(currentSettings, partialSettings));
}

export async function resetAppSettings() {
  await AsyncStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(defaultAppSettings));
  return defaultAppSettings;
}

function mergeSettings(current: AppSettings, partial: Partial<AppSettings>): AppSettings {
  return {
    workoutDefaults: {
      ...current.workoutDefaults,
      ...partial.workoutDefaults,
    },
    timer: {
      ...current.timer,
      ...partial.timer,
    },
    stats: {
      ...current.stats,
      ...partial.stats,
    },
    units: {
      ...current.units,
      ...partial.units,
    },
    app: {
      ...current.app,
      ...partial.app,
    },
    safety: {
      ...current.safety,
      ...partial.safety,
    },
  };
}

function normalizeAppSettings(value: unknown): AppSettings {
  const settings = value && typeof value === 'object' ? (value as Partial<AppSettings>) : {};

  return {
    workoutDefaults: {
      defaultSets: clampInteger(settings.workoutDefaults?.defaultSets, 1, 99, 5),
      defaultReps: clampInteger(settings.workoutDefaults?.defaultReps, 1, 999, 10),
      defaultRestSeconds: clampInteger(
        settings.workoutDefaults?.defaultRestSeconds,
        0,
        3600,
        60,
      ),
    },
    timer: {
      autoStartRestTimer: readBoolean(settings.timer?.autoStartRestTimer, true),
      vibrateOnRestComplete: readBoolean(settings.timer?.vibrateOnRestComplete, true),
      showCountdownBeforeWorkout: readBoolean(settings.timer?.showCountdownBeforeWorkout, false),
      countdownSeconds: clampInteger(settings.timer?.countdownSeconds, 1, 10, 3),
      confirmBeforeResetWorkout: readBoolean(settings.timer?.confirmBeforeResetWorkout, true),
      confirmBeforeCancelWorkout: readBoolean(settings.timer?.confirmBeforeCancelWorkout, true),
    },
    stats: {
      defaultStatsMetric: settings.stats?.defaultStatsMetric === 'sets' ? 'sets' : 'reps',
      chartSessionLimit: [5, 10, 20].includes(settings.stats?.chartSessionLimit ?? 10)
        ? settings.stats?.chartSessionLimit ?? 10
        : 10,
      weekStartsOn: settings.stats?.weekStartsOn === 'sunday' ? 'sunday' : 'monday',
    },
    units: {
      weightUnit: settings.units?.weightUnit === 'lb' ? 'lb' : 'kg',
      distanceUnit: settings.units?.distanceUnit === 'mi' ? 'mi' : 'km',
    },
    app: {
      showWorkoutTips: readBoolean(settings.app?.showWorkoutTips, true),
      showCompletionCelebration: readBoolean(settings.app?.showCompletionCelebration, true),
      showExerciseAnimations: readBoolean(settings.app?.showExerciseAnimations, true),
      showAchievementCelebrations: readBoolean(settings.app?.showAchievementCelebrations, true),
      enableWeightTracking: readBoolean(settings.app?.enableWeightTracking, true),
      enableRpeTracking: readBoolean(settings.app?.enableRpeTracking, true),
      showProgressiveOverloadSuggestions: readBoolean(
        settings.app?.showProgressiveOverloadSuggestions,
        true,
      ),
    },
    safety: {
      showSafetyReminder: readBoolean(settings.safety?.showSafetyReminder, true),
    },
  };
}

function clampInteger(value: unknown, min: number, max: number, fallback: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}

function readBoolean(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback;
}
