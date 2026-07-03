import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppSettings } from '@/hooks/use-app-settings';
import { getStoredAchievementUnlocks, saveAchievementUnlocks } from '@/storage/achievementStorage';
import { getUserProfile } from '@/storage/userProfileStorage';
import { getWorkoutHistory } from '@/storage/workoutHistoryStorage';
import { Achievement, AchievementCategory, AchievementTier } from '@/types/achievements';
import { calculateAchievementProgress, getAchievementSummary, mergeUnlockedAchievements } from '@/utils/achievements';
import { formatDateTime } from '@/utils/formatters';

const categoryLabels: Record<AchievementCategory, string> = {
  consistency: 'Consistency',
  workouts: 'Workout Volume',
  strength: 'Strength',
  personal_records: 'Personal Records',
  programs: 'Programs',
  exploration: 'Exploration',
};

const categoryOrder: AchievementCategory[] = [
  'consistency',
  'workouts',
  'strength',
  'personal_records',
  'exploration',
  'programs',
];

export default function AchievementsScreen() {
  const { settings } = useAppSettings();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      async function loadAchievements() {
        const [history, profile, storedUnlocks] = await Promise.all([
          getWorkoutHistory(),
          getUserProfile(),
          getStoredAchievementUnlocks(),
        ]);
        const calculated = calculateAchievementProgress({
          history,
          previousUnlocks: storedUnlocks,
          profile,
          settings,
        });
        const mergedUnlocks = mergeUnlockedAchievements(storedUnlocks, calculated);
        const merged = calculateAchievementProgress({
          history,
          previousUnlocks: mergedUnlocks,
          profile,
          settings,
        });

        await saveAchievementUnlocks(mergedUnlocks);

        if (isActive) {
          setAchievements(merged);
          setIsLoading(false);
        }
      }

      loadAchievements();

      return () => {
        isActive = false;
      };
    }, [settings]),
  );

  const summary = useMemo(() => getAchievementSummary(achievements), [achievements]);
  const groupedAchievements = useMemo(
    () =>
      categoryOrder
        .map((category) => ({
          category,
          achievements: achievements.filter((achievement) => achievement.category === category),
        }))
        .filter((group) => group.achievements.length > 0),
    [achievements],
  );

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <View style={styles.header}>
              <ThemedText type="subtitle">Achievements</ThemedText>
              <ThemedText themeColor="textSecondary">
                Meaningful milestones from saved workout history.
              </ThemedText>
            </View>

            {isLoading ? (
              <ThemedText themeColor="textSecondary">Loading achievements...</ThemedText>
            ) : (
              <>
                <ThemedView type="backgroundElement" style={styles.summaryCard}>
                  <View style={styles.summaryHeader}>
                    <View style={styles.summaryText}>
                      <ThemedText type="smallBold">
                        {summary.unlocked}/{summary.total} unlocked
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {summary.nextAchievement
                          ? `Next: ${summary.nextAchievement.title}`
                          : 'All current achievements unlocked.'}
                      </ThemedText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Go to home"
                      onPress={() => router.replace('/' as Href)}
                      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                      <ThemedText type="smallBold">Done</ThemedText>
                    </Pressable>
                  </View>
                  {summary.nextAchievement ? <AchievementProgress achievement={summary.nextAchievement} /> : null}
                </ThemedView>

                {groupedAchievements.map((group) => (
                  <View key={group.category} style={styles.section}>
                    <ThemedText type="smallBold" style={styles.sectionTitle}>
                      {categoryLabels[group.category]}
                    </ThemedText>
                    {group.achievements.map((achievement) => (
                      <AchievementRow key={achievement.id} achievement={achievement} />
                    ))}
                  </View>
                ))}
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function AchievementRow({ achievement }: { achievement: Achievement }) {
  return (
    <ThemedView
      type="backgroundElement"
      style={[
        styles.achievementCard,
        !achievement.isUnlocked && styles.lockedAchievementCard,
        getTierStyle(achievement.tier),
      ]}>
      <View style={styles.achievementHeader}>
        <View style={styles.iconBox}>
          <ThemedText type="smallBold">{achievement.iconName.slice(0, 2).toUpperCase()}</ThemedText>
        </View>
        <View style={styles.achievementText}>
          <ThemedText type="smallBold">{achievement.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {achievement.description}
          </ThemedText>
        </View>
        <ThemedText type="smallBold" style={achievement.isUnlocked ? styles.unlockedText : styles.lockedText}>
          {achievement.isUnlocked ? 'Unlocked' : 'Locked'}
        </ThemedText>
      </View>
      <AchievementProgress achievement={achievement} />
      {achievement.unlockedAt ? (
        <ThemedText type="small" themeColor="textSecondary">
          Unlocked {formatDateTime(Date.parse(achievement.unlockedAt))}
        </ThemedText>
      ) : null}
    </ThemedView>
  );
}

function AchievementProgress({ achievement }: { achievement: Achievement }) {
  const progressRatio =
    achievement.progressTarget === 0
      ? 0
      : Math.min(1, achievement.progressCurrent / achievement.progressTarget);

  return (
    <View style={styles.progressBlock}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.round(progressRatio * 100)}%` }]} />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {Math.floor(achievement.progressCurrent)} / {achievement.progressTarget}
      </ThemedText>
    </View>
  );
}

function getTierStyle(tier: AchievementTier) {
  switch (tier) {
    case 'bronze':
      return styles.bronzeTier;
    case 'silver':
      return styles.silverTier;
    case 'gold':
      return styles.goldTier;
    case 'milestone':
      return styles.milestoneTier;
  }
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    padding: Spacing.three,
    paddingTop: Spacing.four,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  header: {
    gap: Spacing.two,
  },
  summaryCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  summaryText: {
    flex: 1,
    gap: Spacing.one,
  },
  section: {
    gap: Spacing.three,
  },
  sectionTitle: {
    textTransform: 'uppercase',
  },
  achievementCard: {
    borderLeftWidth: 3,
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  lockedAchievementCard: {
    opacity: 0.78,
  },
  achievementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  achievementText: {
    flex: 1,
    gap: Spacing.one,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
  },
  progressBlock: {
    gap: Spacing.one,
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#374151',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#3C87F7',
  },
  secondaryButton: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  unlockedText: {
    color: '#3C87F7',
  },
  lockedText: {
    color: '#9CA3AF',
  },
  bronzeTier: {
    borderLeftColor: '#A16207',
  },
  silverTier: {
    borderLeftColor: '#9CA3AF',
  },
  goldTier: {
    borderLeftColor: '#D97706',
  },
  milestoneTier: {
    borderLeftColor: '#3C87F7',
  },
  pressed: {
    opacity: 0.76,
  },
});
