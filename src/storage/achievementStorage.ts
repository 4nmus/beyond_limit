import AsyncStorage from '@react-native-async-storage/async-storage';

import { AchievementUnlock } from '@/types/achievements';

const ACHIEVEMENTS_KEY = 'beyond-limit.achievements.v1';

export async function getStoredAchievementUnlocks() {
  try {
    const rawUnlocks = await AsyncStorage.getItem(ACHIEVEMENTS_KEY);

    if (!rawUnlocks) {
      return [];
    }

    const parsed = JSON.parse(rawUnlocks);

    if (!Array.isArray(parsed)) {
      console.warn('Achievement payload was not an array.');
      return [];
    }

    return normalizeAchievementUnlocks(parsed);
  } catch (error) {
    console.warn('Unable to read achievements.', error);
    return [];
  }
}

export async function saveAchievementUnlocks(unlocks: AchievementUnlock[]) {
  const normalizedUnlocks = normalizeAchievementUnlocks(unlocks);

  await AsyncStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(normalizedUnlocks));
  return normalizedUnlocks;
}

function normalizeAchievementUnlocks(value: unknown[]): AchievementUnlock[] {
  const seen = new Set<string>();

  return value
    .filter((item): item is AchievementUnlock => {
      if (!item || typeof item !== 'object') {
        return false;
      }

      const unlock = item as Partial<AchievementUnlock>;
      return typeof unlock.id === 'string' && typeof unlock.unlockedAt === 'string';
    })
    .filter((unlock) => {
      if (seen.has(unlock.id)) {
        return false;
      }

      seen.add(unlock.id);
      return true;
    });
}
