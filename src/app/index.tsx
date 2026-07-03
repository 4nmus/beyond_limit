import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WorkoutCard } from '@/components/workout-card';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { workoutTemplates } from '@/data/workoutTemplates';
import { useAppSettings } from '@/hooks/use-app-settings';
import { getStoredAchievementUnlocks, saveAchievementUnlocks } from '@/storage/achievementStorage';
import { getUserProfile } from '@/storage/userProfileStorage';
import { getWorkoutHistory } from '@/storage/workoutHistoryStorage';
import { Achievement } from '@/types/achievements';
import { CompletedWorkoutSession } from '@/types/history';
import { UserProfile } from '@/types/userProfile';
import {
  calculateAchievementProgress,
  getAchievementSummary,
  mergeUnlockedAchievements,
} from '@/utils/achievements';
import { formatDateTime, formatDuration, formatNumber } from '@/utils/formatters';
import { goalLabels } from '@/utils/profileLabels';
import { getTemplateRecommendationLabels, recommendWorkout } from '@/utils/recommendWorkout';
import { calculateWorkoutStats } from '@/utils/stats';

export default function HomeScreen() {
  const { settings } = useAppSettings();
  const [history, setHistory] = useState<CompletedWorkoutSession[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [nextMilestone, setNextMilestone] = useState<Achievement | undefined>();
  const stats = calculateWorkoutStats(history);
  const recentWorkout = history[0];
  const recommendation = recommendWorkout({ history, profile, templates: workoutTemplates });
  const weeklyGoal = profile?.preferredWorkoutDaysPerWeek ?? 3;
  const weeklyProgress = Math.min(stats.workoutsThisWeek, weeklyGoal);

  useFocusEffect(
    useCallback(() => {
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
          setNextMilestone(getAchievementSummary(mergedAchievements).nextAchievement);
        },
      );
    }, [settings]),
  );

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <View style={styles.header}>
              <ThemedText type="title" style={styles.title}>
                {profile?.displayName ? `Hi, ${profile.displayName}` : 'Beyond Limit'}
              </ThemedText>
              <ThemedText themeColor="textSecondary">
                {profile
                  ? `${goalLabels[profile.primaryGoal]} with ${profile.preferredWorkoutDurationMinutes}-minute sessions.`
                  : 'Plan, track, and review bodyweight workouts locally on this device.'}
              </ThemedText>
            </View>

            <View style={styles.section}>
              <ThemedText type="smallBold" style={styles.sectionTitle}>
                Today
              </ThemedText>
              <ThemedView type="backgroundElement" style={styles.dashboardCard}>
                <View style={styles.dashboardHeader}>
                  <View style={styles.dashboardTitle}>
                    <ThemedText type="smallBold">
                      {recommendation.title}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {recentWorkout ? recommendation.reason : 'Start your first workout.'}
                    </ThemedText>
                    <ThemedText type="smallBold" style={styles.sourceLabel}>
                      {recommendation.sourceLabel}
                    </ThemedText>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Start ${recommendation.title}`}
                    onPress={() =>
                      recommendation.templateId
                        ? router.push({
                            pathname: '/workout/[templateId]',
                            params: { templateId: recommendation.templateId },
                          })
                        : router.push('/builder' as Href)
                    }
                    style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                    <ThemedText type="smallBold" style={styles.primaryButtonText}>
                      Start
                    </ThemedText>
                  </Pressable>
                </View>

                <View style={styles.metricGrid}>
                  <DashboardMetric label="Workouts" value={formatNumber(stats.totalWorkouts)} />
                  <DashboardMetric label="Sets" value={formatNumber(stats.totalSets)} />
                  <DashboardMetric label="Reps" value={formatNumber(stats.totalReps)} />
                  <DashboardMetric label="Weekly goal" value={`${weeklyProgress}/${weeklyGoal}`} />
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  Goal: {weeklyGoal} workouts/week.{' '}
                  {history.length > 0
                    ? `${weeklyProgress} completed this week.`
                    : 'Complete a workout to start tracking your week.'}
                </ThemedText>
              </ThemedView>
            </View>

            {nextMilestone ? (
              <View style={styles.section}>
                <ThemedText type="smallBold" style={styles.sectionTitle}>
                  Next milestone
                </ThemedText>
                <ThemedView type="backgroundElement" style={styles.milestoneCard}>
                  <View style={styles.dashboardHeader}>
                    <View style={styles.dashboardTitle}>
                      <ThemedText type="smallBold">{nextMilestone.title}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {nextMilestone.description}
                      </ThemedText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="View achievements"
                      onPress={() => router.push('/achievements' as Href)}
                      style={({ pressed }) => [styles.secondaryCompactButton, pressed && styles.pressed]}>
                      <ThemedText type="smallBold">View</ThemedText>
                    </Pressable>
                  </View>
                  <MilestoneProgress achievement={nextMilestone} />
                </ThemedView>
              </View>
            ) : null}

            <View style={styles.section}>
              <ThemedText type="smallBold" style={styles.sectionTitle}>
                Recent workout
              </ThemedText>
              {recentWorkout ? (
                <ThemedView type="backgroundElement" style={styles.recentCard}>
                  <View style={styles.recentHeader}>
                    <View style={styles.dashboardTitle}>
                      <ThemedText type="smallBold">{recentWorkout.workoutName}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {formatDateTime(recentWorkout.completedAt)}
                      </ThemedText>
                    </View>
                    <ThemedText type="smallBold">{recentWorkout.completionPercent}%</ThemedText>
                  </View>
                  <View style={styles.metricGrid}>
                    <DashboardMetric
                      label="Duration"
                      value={formatDuration(recentWorkout.durationSeconds)}
                    />
                    <DashboardMetric
                      label="Sets"
                      value={`${recentWorkout.totalCompletedSets}/${recentWorkout.totalPlannedSets}`}
                    />
                    <DashboardMetric
                      label="Reps"
                      value={formatNumber(recentWorkout.totalCompletedReps)}
                    />
                  </View>
                </ThemedView>
              ) : (
                <ThemedView type="backgroundElement" style={styles.emptyCard}>
                  <ThemedText type="small" themeColor="textSecondary">
                    No completed workouts yet. Start your first workout or build a custom one.
                  </ThemedText>
                  <View style={styles.emptyActions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Start your first workout"
                      onPress={() =>
                        router.push({
                          pathname: '/workout/[templateId]',
                          params: { templateId: workoutTemplates[0]?.id ?? 'core' },
                        })
                      }
                      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                      <ThemedText type="smallBold">Start your first workout</ThemedText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Build a custom workout"
                      onPress={() => router.push('/builder' as Href)}
                      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                      <ThemedText type="smallBold">Build a custom workout</ThemedText>
                    </Pressable>
                  </View>
                </ThemedView>
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <ThemedText type="smallBold" style={styles.sectionTitle}>
                  Workout templates
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Create workout"
                  onPress={() => router.push('/builder' as Href)}
                  style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
                  <ThemedText type="smallBold" style={styles.addButtonText}>
                    Create Workout
                  </ThemedText>
                </Pressable>
              </View>
              {workoutTemplates.map((template) => (
                <WorkoutCard
                  key={template.id}
                  labels={getTemplateRecommendationLabels(template, profile)}
                  template={template}
                  onCustomize={() =>
                    router.push({
                      pathname: '/builder',
                      params: { templateId: template.id },
                    })
                  }
                  onStart={() =>
                    router.push({
                      pathname: '/workout/[templateId]',
                      params: { templateId: template.id },
                    })
                  }
                />
              ))}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function DashboardMetric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold">{value}</ThemedText>
    </View>
  );
}

function MilestoneProgress({ achievement }: { achievement: Achievement }) {
  const progressRatio =
    achievement.progressTarget === 0
      ? 0
      : Math.min(1, achievement.progressCurrent / achievement.progressTarget);

  return (
    <View style={styles.milestoneProgress}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.round(progressRatio * 100)}%` }]} />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {Math.floor(achievement.progressCurrent)} / {achievement.progressTarget}
      </ThemedText>
    </View>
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
    gap: Spacing.five,
  },
  header: {
    gap: Spacing.two,
  },
  title: {
    fontSize: 40,
    lineHeight: 44,
  },
  section: {
    gap: Spacing.three,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  sectionTitle: {
    textTransform: 'uppercase',
  },
  dashboardCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  dashboardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  dashboardTitle: {
    flex: 1,
    gap: Spacing.one,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D4ED8',
    paddingHorizontal: Spacing.three,
  },
  primaryButtonText: {
    color: '#FFFFFF',
  },
  sourceLabel: {
    color: '#3C87F7',
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  metric: {
    minWidth: '30%',
    flex: 1,
    gap: Spacing.one,
  },
  recentCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  milestoneCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  milestoneProgress: {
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
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  emptyCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  emptyActions: {
    gap: Spacing.two,
  },
  addButton: {
    minHeight: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D4ED8',
    paddingHorizontal: Spacing.three,
  },
  addButtonText: {
    color: '#FFFFFF',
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
  secondaryCompactButton: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  pressed: {
    opacity: 0.76,
  },
});
