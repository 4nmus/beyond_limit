import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { formatDuration, getTotalReps, getTotalSets, getWorkoutTemplate } from '@/data/workoutTemplates';
import { useAppSettings } from '@/hooks/use-app-settings';
import { getUserProfile } from '@/storage/userProfileStorage';
import { getWorkoutHistory } from '@/storage/workoutHistoryStorage';
import { CompletedWorkoutSession } from '@/types/history';
import { UserProfile } from '@/types/userProfile';
import { getTemplateProgressionSuggestions } from '@/utils/progressiveOverload';

export default function TemplateDetailScreen() {
  const { settings } = useAppSettings();
  const { templateId } = useLocalSearchParams<{ templateId: string }>();
  const [history, setHistory] = useState<CompletedWorkoutSession[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const template = getWorkoutTemplate(templateId);

  useEffect(() => {
    Promise.all([getWorkoutHistory(), getUserProfile()]).then(([nextHistory, nextProfile]) => {
      setHistory(nextHistory);
      setProfile(nextProfile);
    });
  }, []);

  if (!template) {
    return (
      <ThemedView style={styles.screen}>
        <SafeAreaView style={styles.centerContent}>
          <ThemedText type="subtitle">Template not found</ThemedText>
          <PrimaryButton label="Back to templates" onPress={() => router.replace('/')} />
        </SafeAreaView>
      </ThemedView>
    );
  }

  const totalSets = getTotalSets(template);
  const suggestions = settings.app.showProgressiveOverloadSuggestions
    ? getTemplateProgressionSuggestions({
        history,
        profile,
        templateExercises: template.exercises,
        unit: settings.units.weightUnit,
      })
    : [];

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <View style={styles.header}>
              <ThemedText type="subtitle">{template.name}</ThemedText>
              <ThemedText themeColor="textSecondary">{template.description}</ThemedText>
            </View>

            {settings.safety.showSafetyReminder ? (
              <ThemedView type="backgroundElement" style={styles.noticeCard}>
                <ThemedText type="small" themeColor="textSecondary">
                  Train safely. Stop if you feel pain, dizziness, or unusual discomfort.
                </ThemedText>
              </ThemedView>
            ) : null}

            {settings.app.showWorkoutTips ? (
              <ThemedText type="small" themeColor="textSecondary">
                Focus on steady pacing and controlled movement.
              </ThemedText>
            ) : null}

            <ThemedView type="backgroundElement" style={styles.summaryCard}>
              <SummaryStat label="Exercises" value={String(template.exercises.length)} />
              <SummaryStat label="Total sets" value={String(totalSets)} />
              <SummaryStat label="Total reps" value={String(getTotalReps(template))} />
            </ThemedView>

            {suggestions.length > 0 ? (
              <ThemedView type="backgroundElement" style={styles.noticeCard}>
                <ThemedText type="smallBold">Progression ideas</ThemedText>
                {suggestions.map((suggestion) => (
                  <ThemedText key={suggestion.exerciseId} type="small" themeColor="textSecondary">
                    {suggestion.message} {suggestion.reason}
                  </ThemedText>
                ))}
              </ThemedView>
            ) : null}

            <View style={styles.exerciseList}>
              {template.exercises.map((exercise) => (
                <ThemedView key={exercise.id} type="backgroundElement" style={styles.exerciseCard}>
                  <View style={styles.exerciseHeader}>
                    <ThemedText type="smallBold">{exercise.name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {exercise.sets} sets
                    </ThemedText>
                  </View>
                  <ThemedText themeColor="textSecondary">
                    {exercise.reps} reps per set
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Rest {formatDuration(exercise.restSeconds)}
                  </ThemedText>
                </ThemedView>
              ))}
            </View>

            <PrimaryButton
              label="Start Workout"
              onPress={() =>
                router.push({
                  pathname: '/workout/[templateId]',
                  params: { templateId: template.id },
                })
              }
            />
            <SecondaryButton
              label="Customize"
              onPress={() =>
                router.push({
                  pathname: '/builder',
                  params: { templateId: template.id },
                })
              }
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

type SummaryStatProps = {
  label: string;
  value: string;
};

function SummaryStat({ label, value }: SummaryStatProps) {
  return (
    <View style={styles.stat}>
      <ThemedText type="subtitle" style={styles.statValue}>
        {value}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  stat: {
    flex: 1,
    gap: Spacing.one,
  },
  statValue: {
    fontSize: 28,
    lineHeight: 34,
  },
  exerciseList: {
    gap: Spacing.three,
  },
  exerciseCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  noticeCard: {
    borderRadius: 8,
    padding: Spacing.three,
  },
  primaryButton: {
    minHeight: 52,
    backgroundColor: '#1D4ED8',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  primaryButtonText: {
    color: '#FFFFFF',
  },
  secondaryButton: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  pressed: {
    opacity: 0.76,
  },
});
