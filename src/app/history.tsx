import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { deleteWorkoutSession, getWorkoutHistory } from '@/storage/workoutHistoryStorage';
import { CompletedWorkoutSession } from '@/types/history';
import { formatDateTime, formatDuration } from '@/utils/formatters';

export default function HistoryScreen() {
  const [history, setHistory] = useState<CompletedWorkoutSession[]>([]);
  const [expandedSessionIds, setExpandedSessionIds] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, []),
  );

  async function loadHistory() {
    setIsLoading(true);
    setHistory(await getWorkoutHistory());
    setIsLoading(false);
  }

  function toggleSession(sessionId: string) {
    setExpandedSessionIds((current) => ({
      ...current,
      [sessionId]: !current[sessionId],
    }));
  }

  function confirmDelete(session: CompletedWorkoutSession) {
    Alert.alert('Delete workout?', `Remove ${session.workoutName} from history?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteWorkoutSession(session.id);
          await loadHistory();
        },
      },
    ]);
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <View style={styles.header}>
              <ThemedText type="subtitle">History</ThemedText>
            </View>

            {isLoading ? (
              <ThemedText themeColor="textSecondary">Loading history...</ThemedText>
            ) : history.length === 0 ? (
              <ThemedView type="backgroundElement" style={styles.emptyCard}>
                <ThemedText themeColor="textSecondary">
                  No workouts completed yet. Start a workout to build your history.
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Start workout"
                  onPress={() => router.push('/' as Href)}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                  <ThemedText type="smallBold">Start Workout</ThemedText>
                </Pressable>
              </ThemedView>
            ) : (
              <View style={styles.list}>
                {history.map((session) => {
                  const expanded = expandedSessionIds[session.id] ?? false;

                  return (
                    <ThemedView key={session.id} type="backgroundElement" style={styles.card}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Show ${session.workoutName} details`}
                        onPress={() => toggleSession(session.id)}
                        style={({ pressed }) => [styles.cardPressable, pressed && styles.pressed]}>
                        <View style={styles.cardHeader}>
                          <View style={styles.cardTitle}>
                            <ThemedText type="smallBold">{session.workoutName}</ThemedText>
                            <ThemedText type="small" themeColor="textSecondary">
                              {formatDateTime(session.completedAt)}
                            </ThemedText>
                          </View>
                          <ThemedText type="small" themeColor="textSecondary">
                            {expanded ? 'Hide' : 'Details'}
                          </ThemedText>
                        </View>

                        <View style={styles.metricGrid}>
                          <Metric label="Duration" value={formatDuration(session.durationSeconds)} />
                          <Metric
                            label="Sets"
                            value={`${session.totalCompletedSets}/${session.totalPlannedSets}`}
                          />
                          <Metric
                            label="Reps"
                            value={`${session.totalCompletedReps}/${session.totalPlannedReps}`}
                          />
                        </View>
                      </Pressable>

                      {expanded ? (
                        <View style={styles.details}>
                          <SummaryLine label="Started" value={formatDateTime(session.startedAt)} />
                          <SummaryLine label="Finished" value={formatDateTime(session.completedAt)} />
                          {session.exercises.map((exercise) => (
                            <View key={exercise.exerciseId} style={styles.exerciseRow}>
                              <View style={styles.exerciseTitle}>
                                <ThemedText type="smallBold">{exercise.name}</ThemedText>
                                <ThemedText type="small" themeColor="textSecondary">
                                  Rest {formatDuration(exercise.restSeconds)}
                                </ThemedText>
                              </View>
                              <View style={styles.exerciseNumbers}>
                                <ThemedText type="small">
                                  {exercise.completedSets}/{exercise.plannedSets} sets
                                </ThemedText>
                                <ThemedText type="small">
                                  {exercise.completedReps}/{exercise.plannedReps} reps
                                </ThemedText>
                                <ThemedText type="small">
                                  Volume {exercise.totalVolume ?? 0}
                                </ThemedText>
                              </View>
                              <View style={styles.setLogList}>
                                {exercise.sets?.map((set) => (
                                  <ThemedText key={set.id} type="small" themeColor="textSecondary">
                                    Set {set.setNumber}: {set.completed ? set.completedReps : 0} reps
                                    {set.completedWeight ? ` x ${set.completedWeight} ${set.weightUnit}` : ''}
                                    {set.rpe ? ` - RPE ${set.rpe}` : ''}
                                  </ThemedText>
                                ))}
                              </View>
                            </View>
                          ))}
                          {session.personalRecordsDetected?.length ? (
                            <View style={styles.prList}>
                              <ThemedText type="smallBold">Personal records</ThemedText>
                              {session.personalRecordsDetected.map((record) => (
                                <ThemedText key={record.id} type="small" themeColor="textSecondary">
                                  {record.message}
                                </ThemedText>
                              ))}
                            </View>
                          ) : null}
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Delete ${session.workoutName}`}
                            onPress={() => confirmDelete(session)}
                            style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
                            <ThemedText type="smallBold" style={styles.deleteButtonText}>
                              Delete Workout
                            </ThemedText>
                          </Pressable>
                        </View>
                      ) : null}
                    </ThemedView>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

type MetricProps = {
  label: string;
  value: string;
};

function Metric({ label, value }: MetricProps) {
  return (
    <View style={styles.metric}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold">{value}</ThemedText>
    </View>
  );
}

function SummaryLine({ label, value }: MetricProps) {
  return (
    <View style={styles.summaryLine}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={styles.summaryValue}>
        {value}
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
    gap: Spacing.four,
  },
  header: {
    gap: Spacing.two,
  },
  emptyCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  list: {
    gap: Spacing.three,
  },
  card: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  cardPressable: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  cardTitle: {
    flex: 1,
    gap: Spacing.one,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  metric: {
    width: '48%',
    gap: Spacing.one,
  },
  secondaryButton: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  details: {
    borderTopWidth: 1,
    borderTopColor: '#D1D5DB',
    padding: Spacing.three,
    gap: Spacing.three,
  },
  summaryLine: {
    gap: Spacing.one,
  },
  summaryValue: {
    flexShrink: 1,
  },
  exerciseRow: {
    gap: Spacing.two,
  },
  setLogList: {
    gap: Spacing.one,
  },
  prList: {
    gap: Spacing.one,
    borderTopWidth: 1,
    borderTopColor: '#D1D5DB',
    paddingTop: Spacing.two,
  },
  exerciseSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  exerciseTitle: {
    flex: 1,
    gap: Spacing.one,
  },
  exerciseNumbers: {
    alignItems: 'flex-end',
    gap: Spacing.one,
  },
  deleteButton: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  deleteButtonText: {
    color: '#B91C1C',
  },
  pressed: {
    opacity: 0.76,
  },
});
