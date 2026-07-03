import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppSettings } from '@/hooks/use-app-settings';
import { getStoredAchievementUnlocks, saveAchievementUnlocks } from '@/storage/achievementStorage';
import { getUserProfile } from '@/storage/userProfileStorage';
import { getWorkoutHistory } from '@/storage/workoutHistoryStorage';
import { Achievement } from '@/types/achievements';
import { CompletedWorkoutSession } from '@/types/history';
import {
  calculateAchievementProgress,
  getRecentlyUnlockedAchievements,
  mergeUnlockedAchievements,
} from '@/utils/achievements';
import { formatDateTime, formatDuration } from '@/utils/formatters';
import { getProgressiveOverloadSuggestions } from '@/utils/progressiveOverload';
import { normalizeCompletedSession } from '@/utils/strengthTraining';

export default function WorkoutSummaryScreen() {
  const { settings } = useAppSettings();
  const params = useLocalSearchParams<{
    session?: string;
  }>();
  const session = useMemo(() => parseSession(params.session), [params.session]);
  const [history, setHistory] = useState<CompletedWorkoutSession[]>([]);
  const [recentAchievements, setRecentAchievements] = useState<Achievement[]>([]);

  useEffect(() => {
    getWorkoutHistory().then(setHistory);
  }, []);

  useEffect(() => {
    if (!session) {
      return;
    }

    let isMounted = true;

    async function updateAchievements() {
      const [nextHistory, storedUnlocks, profile] = await Promise.all([
        getWorkoutHistory(),
        getStoredAchievementUnlocks(),
        getUserProfile(),
      ]);
      const previousHistory = nextHistory.filter((item) => item.id !== session?.id);
      const previousAchievements = calculateAchievementProgress({
        history: previousHistory,
        previousUnlocks: storedUnlocks,
        profile,
        settings,
      });
      const calculatedAchievements = calculateAchievementProgress({
        history: nextHistory,
        previousUnlocks: storedUnlocks,
        profile,
        settings,
      });
      const unlockedNow = getRecentlyUnlockedAchievements(previousAchievements, calculatedAchievements);
      const mergedUnlocks = mergeUnlockedAchievements(storedUnlocks, calculatedAchievements);

      await saveAchievementUnlocks(mergedUnlocks);

      if (isMounted) {
        setRecentAchievements(unlockedNow);
      }
    }

    updateAchievements();

    return () => {
      isMounted = false;
    };
  }, [session, settings]);

  const suggestions =
    session && settings.app.showProgressiveOverloadSuggestions
      ? getProgressiveOverloadSuggestions({
          history,
          latestExercises: session.exercises,
          unit: settings.units.weightUnit,
        })
      : [];

  if (!session) {
    return (
      <ThemedView style={styles.screen}>
        <SafeAreaView edges={['bottom']} style={styles.centerContent}>
          <ThemedText type="subtitle">Summary unavailable</ThemedText>
          <PrimaryButton label="Done" onPress={() => router.replace('/')} />
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <View style={styles.header}>
              <ThemedText type="subtitle">{session.workoutName}</ThemedText>
              <ThemedText themeColor="textSecondary">
                {settings.app.showCompletionCelebration
                  ? 'Workout complete. Saved to your history.'
                  : 'Saved to your history.'}
              </ThemedText>
            </View>

            <ThemedView type="backgroundElement" style={styles.summaryCard}>
              <SummaryRow label="Duration" value={formatDuration(session.durationSeconds)} />
              <SummaryRow
                label="Sets"
                value={`${session.totalCompletedSets}/${session.totalPlannedSets}`}
              />
              <SummaryRow
                label="Reps"
                value={`${session.totalCompletedReps}/${session.totalPlannedReps}`}
              />
              <SummaryRow label="Total volume" value={`${session.totalVolume ?? 0} ${settings.units.weightUnit}`} />
              <SummaryRow
                label="Average RPE"
                value={typeof session.averageRpe === 'number' ? String(session.averageRpe) : '-'}
              />
              <SummaryRow label="Completed" value={formatDateTime(session.completedAt)} />
            </ThemedView>

            {settings.app.showAchievementCelebrations && recentAchievements.length > 0 ? (
              <ThemedView style={styles.achievementCard}>
                <ThemedText type="smallBold" style={styles.achievementEyebrow}>
                  {recentAchievements.length === 1
                    ? 'Achievement unlocked'
                    : `${recentAchievements.length} achievements unlocked`}
                </ThemedText>
                {recentAchievements.slice(0, 3).map((achievement) => (
                  <View key={achievement.id} style={styles.achievementItem}>
                    <ThemedText type="smallBold" style={styles.achievementTitle}>
                      {achievement.title}
                    </ThemedText>
                    <ThemedText type="small" style={styles.achievementCopy}>
                      {achievement.description}
                    </ThemedText>
                  </View>
                ))}
                <View style={styles.achievementActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="View achievements"
                    onPress={() => router.push('/achievements' as Href)}
                    style={({ pressed }) => [styles.achievementButton, pressed && styles.pressed]}>
                    <ThemedText type="smallBold" style={styles.achievementButtonText}>
                      View achievements
                    </ThemedText>
                  </Pressable>
                </View>
              </ThemedView>
            ) : null}

            {session.personalRecordsDetected?.length ? (
              <ThemedView type="backgroundElement" style={styles.summaryCard}>
                <ThemedText type="smallBold">Personal records</ThemedText>
                {session.personalRecordsDetected.map((record) => (
                  <ThemedText key={record.id} type="small" themeColor="textSecondary">
                    {record.message}
                  </ThemedText>
                ))}
              </ThemedView>
            ) : null}

            {suggestions.length > 0 ? (
              <ThemedView type="backgroundElement" style={styles.summaryCard}>
                <ThemedText type="smallBold">Next time</ThemedText>
                {suggestions.map((suggestion) => (
                  <ThemedText key={suggestion.exerciseId} type="small" themeColor="textSecondary">
                    {suggestion.message} {suggestion.reason}
                  </ThemedText>
                ))}
              </ThemedView>
            ) : null}

            <View style={styles.section}>
              <ThemedText type="smallBold" style={styles.sectionTitle}>
                Exercises
              </ThemedText>
              {session.exercises.map((exercise) => (
                <ThemedView key={exercise.exerciseId} type="backgroundElement" style={styles.exerciseCard}>
                  <View style={styles.exerciseHeader}>
                    <ThemedText type="smallBold">{exercise.name}</ThemedText>
                    <ThemedText type="smallBold">
                      {exercise.completedSets}/{exercise.plannedSets} sets
                    </ThemedText>
                  </View>
                  <ThemedText type="small" themeColor="textSecondary">
                    {exercise.completedReps}/{exercise.plannedReps} reps - Rest{' '}
                    {formatDuration(exercise.restSeconds)}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Volume {exercise.totalVolume ?? 0} {exercise.weightUnit ?? settings.units.weightUnit}
                    {typeof exercise.averageRpe === 'number' ? ` - Avg RPE ${exercise.averageRpe}` : ''}
                  </ThemedText>
                  {exercise.sets?.map((set) => (
                    <ThemedText key={set.id} type="small" themeColor="textSecondary">
                      Set {set.setNumber}: {set.completed ? set.completedReps : 0} reps
                      {set.completedWeight ? ` x ${set.completedWeight} ${set.weightUnit}` : ''}
                      {set.rpe ? ` - RPE ${set.rpe}` : ''}
                    </ThemedText>
                  ))}
                </ThemedView>
              ))}
            </View>

            <View style={styles.actions}>
              <PrimaryButton label="Done" onPress={() => router.replace('/')} />
              <SecondaryButton label="View History" onPress={() => router.replace('/history' as Href)} />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function parseSession(sessionParam: string | string[] | undefined) {
  const value = Array.isArray(sessionParam) ? sessionParam[0] : sessionParam;

  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as CompletedWorkoutSession;

    if (parsed.id && Array.isArray(parsed.exercises)) {
      return normalizeCompletedSession(parsed);
    }
  } catch {
    return null;
  }

  return null;
}

type SummaryRowProps = {
  label: string;
  value: string;
};

function SummaryRow({ label, value }: SummaryRowProps) {
  return (
    <View style={styles.summaryRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={styles.summaryValue}>
        {value}
      </ThemedText>
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
};

function PrimaryButton({ label, onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
      <ThemedText type="smallBold" style={styles.primaryButtonText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function SecondaryButton({ label, onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
      <ThemedText type="smallBold">{label}</ThemedText>
    </Pressable>
  );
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
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  header: {
    gap: Spacing.two,
  },
  summaryCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  achievementCard: {
    borderRadius: 8,
    backgroundColor: '#111827',
    padding: Spacing.three,
    gap: Spacing.three,
  },
  achievementEyebrow: {
    color: '#93C5FD',
    textTransform: 'uppercase',
  },
  achievementItem: {
    gap: Spacing.one,
  },
  achievementTitle: {
    color: '#FFFFFF',
  },
  achievementCopy: {
    color: '#D1D5DB',
  },
  achievementActions: {
    flexDirection: 'row',
  },
  achievementButton: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#93C5FD',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  achievementButtonText: {
    color: '#FFFFFF',
  },
  summaryRow: {
    gap: Spacing.one,
  },
  summaryValue: {
    flexShrink: 1,
  },
  section: {
    gap: Spacing.three,
  },
  sectionTitle: {
    textTransform: 'uppercase',
  },
  exerciseCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  actions: {
    gap: Spacing.two,
    paddingBottom: Spacing.two,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D4ED8',
    paddingHorizontal: Spacing.three,
  },
  primaryButtonText: {
    color: '#FFFFFF',
  },
  secondaryButton: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#9CA3AF',
    paddingHorizontal: Spacing.three,
  },
  pressed: {
    opacity: 0.76,
  },
});
