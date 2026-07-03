import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StatsBarChart, StatsBarChartPoint } from '@/components/stats-bar-chart';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppSettings } from '@/hooks/use-app-settings';
import { getStoredAchievementUnlocks, saveAchievementUnlocks } from '@/storage/achievementStorage';
import { getUserProfile } from '@/storage/userProfileStorage';
import { getWorkoutHistory } from '@/storage/workoutHistoryStorage';
import { AchievementSummary } from '@/types/achievements';
import { CompletedWorkoutSession } from '@/types/history';
import { UserProfile } from '@/types/userProfile';
import {
  calculateAchievementProgress,
  getAchievementSummary,
  mergeUnlockedAchievements,
} from '@/utils/achievements';
import { formatDuration, formatNumber, formatShortDate } from '@/utils/formatters';
import { calculateWorkoutStats, getWorkoutNames } from '@/utils/stats';

type ChartMetric = 'sets' | 'reps' | 'volume';

export default function StatisticsScreen() {
  const { reloadSettings, settings } = useAppSettings();
  const [history, setHistory] = useState<CompletedWorkoutSession[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState<ChartMetric>('reps');
  const [selectedWorkoutName, setSelectedWorkoutName] = useState<string | null>(null);
  const [achievementSummary, setAchievementSummary] = useState<AchievementSummary>({
    total: 0,
    unlocked: 0,
  });

  useEffect(() => {
    async function loadHistory() {
      const [nextHistory, nextProfile, storedUnlocks] = await Promise.all([
        getWorkoutHistory(),
        getUserProfile(),
        getStoredAchievementUnlocks(),
      ]);
      const calculatedAchievements = calculateAchievementProgress({
        history: nextHistory,
        previousUnlocks: storedUnlocks,
        profile: nextProfile,
        settings,
      });
      const mergedUnlocks = mergeUnlockedAchievements(storedUnlocks, calculatedAchievements);
      const mergedAchievements = calculateAchievementProgress({
        history: nextHistory,
        previousUnlocks: mergedUnlocks,
        profile: nextProfile,
        settings,
      });

      await saveAchievementUnlocks(mergedUnlocks);

      setHistory(nextHistory);
      setProfile(nextProfile);
      setAchievementSummary(getAchievementSummary(mergedAchievements));
      setIsLoading(false);
    }

    loadHistory();
  }, [settings]);

  useFocusEffect(
    useCallback(() => {
      reloadSettings();
      Promise.all([getWorkoutHistory(), getUserProfile(), getStoredAchievementUnlocks()]).then(
        async ([nextHistory, nextProfile, storedUnlocks]) => {
          const calculatedAchievements = calculateAchievementProgress({
            history: nextHistory,
            previousUnlocks: storedUnlocks,
            profile: nextProfile,
            settings,
          });
          const mergedUnlocks = mergeUnlockedAchievements(storedUnlocks, calculatedAchievements);
          const mergedAchievements = calculateAchievementProgress({
            history: nextHistory,
            previousUnlocks: mergedUnlocks,
            profile: nextProfile,
            settings,
          });

          await saveAchievementUnlocks(mergedUnlocks);

          setHistory(nextHistory);
          setProfile(nextProfile);
          setAchievementSummary(getAchievementSummary(mergedAchievements));
        },
      );
    }, [reloadSettings, settings]),
  );

  useEffect(() => {
    setSelectedMetric(settings.stats.defaultStatsMetric);
  }, [settings.stats.defaultStatsMetric]);

  const stats = useMemo(() => calculateWorkoutStats(history), [history]);
  const weeklyGoal = profile?.preferredWorkoutDaysPerWeek ?? 3;
  const weeklyProgress = Math.min(stats.workoutsThisWeek, weeklyGoal);
  const workoutNames = useMemo(() => getWorkoutNames(history), [history]);
  const activeWorkoutName = selectedWorkoutName ?? workoutNames[0];

  useEffect(() => {
    if (!selectedWorkoutName && workoutNames.length > 0) {
      setSelectedWorkoutName(workoutNames[0]);
    }
  }, [selectedWorkoutName, workoutNames]);

  const recentProgressData = useMemo(
    () =>
      history
        .slice()
        .sort((first, second) => first.completedAt - second.completedAt)
        .slice(-settings.stats.chartSessionLimit)
        .map((session) => ({
          label: formatShortDate(session.completedAt),
          value:
            selectedMetric === 'sets'
              ? session.totalCompletedSets
              : selectedMetric === 'volume'
                ? session.totalVolume ?? 0
                : session.totalCompletedReps,
        })),
    [history, selectedMetric, settings.stats.chartSessionLimit],
  );

  const selectedWorkoutData = useMemo(
    () =>
      history
        .filter((session) => session.workoutName === activeWorkoutName)
        .sort((first, second) => first.completedAt - second.completedAt)
        .slice(-settings.stats.chartSessionLimit)
        .map((session) => ({
          label: formatShortDate(session.completedAt),
          value:
            selectedMetric === 'sets'
              ? session.totalCompletedSets
              : selectedMetric === 'volume'
                ? session.totalVolume ?? 0
                : session.totalCompletedReps,
        })),
    [activeWorkoutName, history, selectedMetric, settings.stats.chartSessionLimit],
  );

  const exerciseTotalsData = useMemo(() => getExerciseTotalsData(history), [history]);

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <View style={styles.header}>
              <ThemedText type="subtitle">Statistics</ThemedText>
            </View>

            {isLoading ? (
              <ThemedText themeColor="textSecondary">Loading statistics...</ThemedText>
            ) : history.length === 0 ? (
              <>
                <WeeklyAdherenceCard weeklyGoal={weeklyGoal} weeklyProgress={0} />
                <AchievementsSummaryCard summary={achievementSummary} />
                <ThemedView type="backgroundElement" style={styles.emptyCard}>
                  <ThemedText themeColor="textSecondary">
                    Complete at least two workouts to unlock progress charts.
                  </ThemedText>
                </ThemedView>
              </>
            ) : (
              <>
                <WeeklyAdherenceCard weeklyGoal={weeklyGoal} weeklyProgress={weeklyProgress} />
                <AchievementsSummaryCard summary={achievementSummary} />
                <View style={styles.summaryGrid}>
                  <StatCard label="Workouts this week" value={formatNumber(stats.workoutsThisWeek)} />
                  <StatCard
                    label="Current streak"
                    value={`${formatNumber(stats.currentStreakDays)} day${
                      stats.currentStreakDays === 1 ? '' : 's'
                    }`}
                  />
                  <StatCard label="Total volume" value={formatNumber(stats.totalVolume)} />
                  <StatCard
                    label="Best set"
                    value={
                      stats.heaviestLoggedSet
                        ? `${stats.heaviestLoggedSet.weight} ${stats.heaviestLoggedSet.unit} x ${stats.heaviestLoggedSet.reps}`
                        : '-'
                    }
                  />
                  <StatCard label="Total workouts" value={formatNumber(stats.totalWorkouts)} />
                  <StatCard label="Training time" value={formatDuration(stats.totalDurationSeconds)} />
                </View>

                <View style={styles.section}>
                  <ThemedText type="smallBold" style={styles.sectionTitle}>
                    Chart metric
                  </ThemedText>
                  <View style={styles.segmentedControl}>
                    <MetricButton
                      active={selectedMetric === 'reps'}
                      label="Reps"
                      onPress={() => setSelectedMetric('reps')}
                    />
                    <MetricButton
                      active={selectedMetric === 'sets'}
                      label="Sets"
                      onPress={() => setSelectedMetric('sets')}
                    />
                    <MetricButton
                      active={selectedMetric === 'volume'}
                      label="Volume"
                      onPress={() => setSelectedMetric('volume')}
                    />
                  </View>
                </View>

                <StatsBarChart
                  data={history.length < 2 ? [] : recentProgressData}
                  emptyMessage="Complete more workouts to see progress charts."
                  title="Recent workout progress"
                  valueLabel={
                    selectedMetric === 'sets'
                      ? 'Completed sets'
                      : selectedMetric === 'volume'
                        ? 'Volume'
                        : 'Completed reps'
                  }
                />

                <View style={styles.section}>
                  <ThemedText type="smallBold" style={styles.sectionTitle}>
                    Workout progress
                  </ThemedText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.workoutSelector}>
                      {workoutNames.map((workoutName) => (
                        <MetricButton
                          key={workoutName}
                          active={activeWorkoutName === workoutName}
                          label={workoutName}
                          onPress={() => setSelectedWorkoutName(workoutName)}
                        />
                      ))}
                    </View>
                  </ScrollView>
                  <StatsBarChart
                    data={selectedWorkoutData.length < 2 ? [] : selectedWorkoutData}
                    emptyMessage="Complete this workout more than once to see progress."
                    title={activeWorkoutName ?? 'Workout'}
                    valueLabel={
                      selectedMetric === 'sets'
                        ? 'Completed sets'
                        : selectedMetric === 'volume'
                          ? 'Volume'
                          : 'Completed reps'
                    }
                  />
                </View>

                <StatsBarChart
                  data={exerciseTotalsData}
                  emptyMessage="Complete exercises to see totals."
                  title="Exercise totals"
                  valueLabel="Completed reps"
                />

                <ThemedView type="backgroundElement" style={styles.noteCard}>
                  <ThemedText type="smallBold">Personal records</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Records and suggestions use saved workout history only.
                  </ThemedText>
                </ThemedView>
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function AchievementsSummaryCard({ summary }: { summary: AchievementSummary }) {
  return (
    <ThemedView type="backgroundElement" style={styles.noteCard}>
      <View style={styles.achievementSummaryHeader}>
        <View style={styles.achievementSummaryText}>
          <ThemedText type="smallBold">Achievements</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {summary.unlocked}/{summary.total} unlocked
            {summary.recentAchievement ? ` - Recent: ${summary.recentAchievement.title}` : ''}
          </ThemedText>
          {summary.nextAchievement ? (
            <ThemedText type="small" themeColor="textSecondary">
              Next: {summary.nextAchievement.title}
            </ThemedText>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View achievements"
          onPress={() => router.push('/achievements' as Href)}
          style={({ pressed }) => [styles.metricButton, pressed && styles.pressed]}>
          <ThemedText type="smallBold">View</ThemedText>
        </Pressable>
      </View>
    </ThemedView>
  );
}

function WeeklyAdherenceCard({
  weeklyGoal,
  weeklyProgress,
}: {
  weeklyGoal: number;
  weeklyProgress: number;
}) {
  const isOnTrack = weeklyProgress >= weeklyGoal;

  return (
    <ThemedView type="backgroundElement" style={styles.noteCard}>
      <ThemedText type="smallBold">Weekly adherence</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {weeklyProgress}/{weeklyGoal} workouts completed this week.
      </ThemedText>
      <ThemedText type="smallBold" style={isOnTrack ? styles.onTrackText : undefined}>
        {isOnTrack ? 'On track this week' : 'Keep going toward your weekly target'}
      </ThemedText>
    </ThemedView>
  );
}

function getExerciseTotalsData(history: CompletedWorkoutSession[]): StatsBarChartPoint[] {
  const totals = new Map<string, number>();

  history.forEach((session) => {
    session.exercises.forEach((exercise) => {
      totals.set(exercise.name, (totals.get(exercise.name) ?? 0) + exercise.completedReps);
    });
  });

  return Array.from(totals.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((first, second) => second.value - first.value)
    .slice(0, 8);
}

type StatCardProps = {
  label: string;
  value: string;
};

function StatCard({ label, value }: StatCardProps) {
  return (
    <ThemedView type="backgroundElement" style={styles.statCard}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={styles.statValue}>
        {value}
      </ThemedText>
    </ThemedView>
  );
}

type MetricButtonProps = {
  active: boolean;
  label: string;
  onPress: () => void;
};

function MetricButton({ active, label, onPress }: MetricButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.metricButton,
        active && styles.metricButtonActive,
        pressed && styles.pressed,
      ]}>
      <ThemedText type="smallBold" style={active ? styles.metricButtonTextActive : undefined}>
        {label}
      </ThemedText>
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
  header: {
    gap: Spacing.two,
  },
  emptyCard: {
    borderRadius: 8,
    padding: Spacing.three,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  statCard: {
    width: '48%',
    minHeight: 92,
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  statValue: {
    flexShrink: 1,
  },
  noteCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  achievementSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  achievementSummaryText: {
    flex: 1,
    gap: Spacing.one,
  },
  section: {
    gap: Spacing.three,
  },
  sectionTitle: {
    textTransform: 'uppercase',
  },
  segmentedControl: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  workoutSelector: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingBottom: Spacing.one,
  },
  metricButton: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  metricButtonActive: {
    borderColor: '#1D4ED8',
    backgroundColor: '#1D4ED8',
  },
  metricButtonTextActive: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.76,
  },
  onTrackText: {
    color: '#3C87F7',
  },
});
