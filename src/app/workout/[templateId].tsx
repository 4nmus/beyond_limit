import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, TextInput, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseDetailModal } from '@/components/ExerciseDetailModal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { ExerciseDefinition, getExerciseDefinition } from '@/data/exercises';
import {
  ActiveWorkout,
  formatDuration,
  getTotalSets,
  getWorkoutTemplate,
  WorkoutExercise,
} from '@/data/workoutTemplates';
import { useAppSettings } from '@/hooks/use-app-settings';
import { getWorkoutHistory, saveWorkoutSession } from '@/storage/workoutHistoryStorage';
import { CompletedWorkoutExercise, CompletedWorkoutSession, WorkoutSetLog } from '@/types/history';
import { createCompletedWorkoutSession } from '@/utils/workoutSession';

type CustomWorkoutParam = {
  id: string;
  name: string;
  source: 'custom';
  exercises: WorkoutExercise[];
};

export default function ActiveWorkoutScreen() {
  const { isLoading: settingsLoading, settings } = useAppSettings();
  const { templateId, workout } = useLocalSearchParams<{
    templateId: string;
    workout?: string;
  }>();
  const routeWorkout = useMemo(() => resolveWorkout(templateId, workout), [templateId, workout]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [workoutState, setWorkoutState] = useState<ActiveWorkout | null>(null);
  const [countdownRemainingSeconds, setCountdownRemainingSeconds] = useState(0);
  const [restRemainingSeconds, setRestRemainingSeconds] = useState(0);
  const [restStatus, setRestStatus] = useState<'idle' | 'active' | 'complete'>('idle');
  const [restExerciseName, setRestExerciseName] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<ExerciseDefinition | null>(null);
  const [history, setHistory] = useState<CompletedWorkoutSession[]>([]);
  const [pendingNextExerciseId, setPendingNextExerciseId] = useState<string | null>(null);
  const [editingSet, setEditingSet] = useState<{ exerciseId: string; setNumber: number } | null>(null);

  useEffect(() => {
    getWorkoutHistory().then(setHistory);
  }, []);

  useEffect(() => {
    if (!routeWorkout || settingsLoading) {
      return;
    }

    const countdownSeconds = settings.timer.showCountdownBeforeWorkout
      ? settings.timer.countdownSeconds
      : 0;

    setWorkoutState({
      ...routeWorkout,
      startedAt: Date.now() + countdownSeconds * 1000,
      completedSetsByExerciseId: {},
      exerciseLogs: createExerciseLogs(routeWorkout.exercises, settings.units.weightUnit, history),
    });
    setCountdownRemainingSeconds(countdownSeconds);
    setElapsedSeconds(0);
    setPendingNextExerciseId(null);
    setEditingSet(null);
    clearRest();
  }, [
    history,
    routeWorkout,
    settings.timer.countdownSeconds,
    settings.timer.showCountdownBeforeWorkout,
    settings.units.weightUnit,
    settingsLoading,
  ]);

  const workoutStartedAt = workoutState?.startedAt;

  useEffect(() => {
    if (!workoutStartedAt) {
      return;
    }

    const startedAt = workoutStartedAt;
    const intervalId = setInterval(() => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    }, 1000);

    return () => clearInterval(intervalId);
  }, [workoutStartedAt]);

  useEffect(() => {
    if (countdownRemainingSeconds <= 0) {
      return;
    }

    const intervalId = setInterval(() => {
      setCountdownRemainingSeconds((current) => Math.max(0, current - 1));
    }, 1000);

    return () => clearInterval(intervalId);
  }, [countdownRemainingSeconds]);

  useEffect(() => {
    if (restStatus !== 'active') {
      return;
    }

    const intervalId = setInterval(() => {
      setRestRemainingSeconds((current) => {
        if (current <= 1) {
          setRestStatus('complete');
          if (settings.timer.vibrateOnRestComplete) {
            Vibration.vibrate(400);
          }
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [restStatus, settings.timer.vibrateOnRestComplete]);

  const totalSets = workoutState ? getTotalSets(workoutState) : 0;
  const completedSets = useMemo(
    () =>
      workoutState?.exerciseLogs?.reduce(
        (total, exercise) => total + (exercise.sets?.filter((set) => set.completed).length ?? 0),
        0,
      ) ??
      Object.values(workoutState?.completedSetsByExerciseId ?? {}).reduce(
        (total, current) => total + current,
        0,
      ),
    [workoutState?.completedSetsByExerciseId, workoutState?.exerciseLogs],
  );
  const isComplete = totalSets > 0 && completedSets === totalSets;
  const workoutStarted = countdownRemainingSeconds <= 0;

  if (settingsLoading || (routeWorkout && !workoutState)) {
    return (
      <ThemedView style={styles.screen}>
        <SafeAreaView style={styles.centerContent}>
          <ThemedText type="subtitle">Preparing workout...</ThemedText>
        </SafeAreaView>
      </ThemedView>
    );
  }

  if (!workoutState) {
    return (
      <ThemedView style={styles.screen}>
        <SafeAreaView style={styles.centerContent}>
          <ThemedText type="subtitle">Workout not found</ThemedText>
          <PrimaryButton label="Back to templates" onPress={() => router.replace('/')} />
        </SafeAreaView>
      </ThemedView>
    );
  }
  const activeWorkout = workoutState;

  function clearRest() {
    setRestRemainingSeconds(0);
    setRestStatus('idle');
    setRestExerciseName(null);
  }

  function startRest(exercise: WorkoutExercise) {
    setRestExerciseName(exercise.name);
    setRestRemainingSeconds(exercise.restSeconds);
    setRestStatus(exercise.restSeconds > 0 ? 'active' : 'complete');
  }

  function performResetWorkout() {
    const countdownSeconds = settings.timer.showCountdownBeforeWorkout
      ? settings.timer.countdownSeconds
      : 0;

    setWorkoutState({
      ...activeWorkout,
      startedAt: Date.now() + countdownSeconds * 1000,
      completedSetsByExerciseId: {},
      exerciseLogs: createExerciseLogs(activeWorkout.exercises, settings.units.weightUnit, history),
    });
    setCountdownRemainingSeconds(countdownSeconds);
    setElapsedSeconds(0);
    setPendingNextExerciseId(null);
    setEditingSet(null);
    clearRest();
  }

  function resetWorkout() {
    if (!settings.timer.confirmBeforeResetWorkout) {
      performResetWorkout();
      return;
    }

    Alert.alert('Reset workout?', 'This clears all completed sets for this workout.', [
      { text: 'Keep workout', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: performResetWorkout },
    ]);
  }

  function cancelWorkout() {
    if (!settings.timer.confirmBeforeCancelWorkout) {
      router.replace('/');
      return;
    }

    Alert.alert('Cancel workout?', 'This workout will not be saved.', [
      { text: 'Keep workout', style: 'cancel' },
      { text: 'Cancel workout', style: 'destructive', onPress: () => router.replace('/') },
    ]);
  }

  async function finishWorkout() {
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    const completedAt = Date.now();
    const session = createCompletedWorkoutSession(activeWorkout, completedAt, history);

    try {
      await saveWorkoutSession(session);

      router.replace({
        pathname: '/summary',
        params: {
          session: JSON.stringify(session),
        },
      });
    } catch {
      setIsSaving(false);
      Alert.alert('Unable to save workout', 'Please try finishing the workout again.');
    }
  }

  function updateLoggedSet(
    workoutExerciseId: string,
    setNumber: number,
    partial: Partial<WorkoutSetLog>,
  ) {
    setWorkoutState((current) => {
      if (!current) {
        return current;
      }

      const exerciseLogs = updateSetLog(current.exerciseLogs, workoutExerciseId, setNumber, partial);
      const completedSetsByExerciseId = Object.fromEntries(
        current.exercises.map((exercise) => [
          exercise.id,
          exerciseLogs
            ?.find((loggedExercise) => loggedExercise.workoutExerciseId === exercise.id)
            ?.sets?.filter((set) => set.completed).length ?? 0,
        ]),
      );

      return {
        ...current,
        exerciseLogs,
        completedSetsByExerciseId,
      };
    });
  }

  const focusedExercise =
    getFocusedExercise(activeWorkout, pendingNextExerciseId) ?? activeWorkout.exercises[0];
  const focusedExerciseIndex = activeWorkout.exercises.findIndex(
    (exercise) => exercise.id === focusedExercise?.id,
  );
  const focusedLoggedExercise = activeWorkout.exerciseLogs?.find(
    (exercise) => exercise.workoutExerciseId === focusedExercise?.id,
  );
  const focusedCompletedSets = focusedExercise
    ? activeWorkout.completedSetsByExerciseId[focusedExercise.id] ?? 0
    : 0;
  const focusedSetNumber = Math.min(
    focusedExercise?.sets ?? 1,
    pendingNextExerciseId === focusedExercise?.id ? focusedCompletedSets : focusedCompletedSets + 1,
  );
  const focusedSet = focusedLoggedExercise?.sets?.find((set) => set.setNumber === focusedSetNumber);
  const editingExercise = editingSet
    ? activeWorkout.exercises.find((exercise) => exercise.id === editingSet.exerciseId)
    : undefined;
  const editingLoggedExercise = editingSet
    ? activeWorkout.exerciseLogs?.find((exercise) => exercise.workoutExerciseId === editingSet.exerciseId)
    : undefined;
  const editingWorkoutSet = editingSet
    ? editingLoggedExercise?.sets?.find((set) => set.setNumber === editingSet.setNumber)
    : undefined;
  const nextStepLabel = getNextStepLabel(activeWorkout, focusedExerciseIndex, focusedSetNumber);
  const showFocusedWeight =
    settings.app.enableWeightTracking &&
    (typeof focusedSet?.completedWeight === 'number' ||
      typeof focusedSet?.plannedWeight === 'number' ||
      typeof focusedExercise?.defaultWeight === 'number');
  const primaryActionLabel = getPrimaryActionLabel({
    countdownRemainingSeconds,
    isComplete,
    isSaving,
    pendingNextExerciseId,
    restStatus,
  });
  const primaryActionDisabled = !workoutStarted || isSaving;

  function completeFocusedSet() {
    if (!focusedExercise || !focusedSet || focusedSet.completed) {
      return;
    }

    const nextCompletedSets = completedSets + 1;
    const nextExerciseCompletedSets = focusedCompletedSets + 1;
    const willCompleteWorkout = nextCompletedSets >= totalSets;
    const willCompleteExercise = nextExerciseCompletedSets >= focusedExercise.sets;

    updateLoggedSet(focusedExercise.id, focusedSet.setNumber, {
      completed: true,
      completedAt: new Date().toISOString(),
      completedReps: focusedSet.completedReps || focusedSet.plannedReps,
    });

    if (willCompleteExercise && !willCompleteWorkout) {
      setPendingNextExerciseId(focusedExercise.id);
    }

    if (settings.timer.autoStartRestTimer && !willCompleteWorkout) {
      startRest(focusedExercise);
    }
  }

  function handlePrimaryAction() {
    if (!workoutStarted || isSaving) {
      return;
    }

    if (restStatus === 'active') {
      clearRest();
      return;
    }

    if (restStatus === 'complete') {
      clearRest();
      if (pendingNextExerciseId) {
        setPendingNextExerciseId(null);
      }
      return;
    }

    if (isComplete) {
      finishWorkout();
      return;
    }

    if (pendingNextExerciseId) {
      setPendingNextExerciseId(null);
      return;
    }

    completeFocusedSet();
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <View style={styles.header}>
              <View style={styles.headerTopRow}>
                <View style={styles.headerTitle}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Active workout
                  </ThemedText>
                  <ThemedText type="subtitle" numberOfLines={2}>
                    {activeWorkout.name}
                  </ThemedText>
                </View>
                <ThemedText type="smallBold" style={styles.elapsedPill}>
                  {formatDuration(elapsedSeconds)}
                </ThemedText>
              </View>
              <View style={styles.metricPillRow}>
                <MetricPill
                  label="Exercise"
                  value={`${Math.max(1, focusedExerciseIndex + 1)} of ${activeWorkout.exercises.length}`}
                />
                <MetricPill
                  label="Set"
                  value={`${focusedSetNumber} of ${focusedExercise?.sets ?? 0}`}
                />
                <MetricPill label="Done" value={`${completedSets}/${totalSets}`} />
              </View>
            </View>

            {countdownRemainingSeconds > 0 ? (
              <ThemedView type="backgroundElement" style={styles.noticeCard}>
                <ThemedText type="smallBold">Starting in {countdownRemainingSeconds}</ThemedText>
              </ThemedView>
            ) : null}

            {settings.safety.showSafetyReminder ? (
              <ThemedView type="backgroundElement" style={styles.noticeCard}>
                <ThemedText type="small" themeColor="textSecondary">
                  Train safely. Stop if you feel pain, dizziness, or unusual discomfort.
                </ThemedText>
              </ThemedView>
            ) : null}

            {settings.app.showWorkoutTips ? (
              <ThemedText type="small" themeColor="textSecondary" style={styles.inlineTip}>
                Keep each rep controlled and breathe steadily.
              </ThemedText>
            ) : null}

            <ProgressBar completed={completedSets} total={totalSets} />

            <RestTimer
              exerciseName={restExerciseName}
              nextStepLabel={nextStepLabel}
              remainingSeconds={restRemainingSeconds}
              status={restStatus}
              onSkip={clearRest}
            />

            {focusedExercise ? (
              <ThemedView type="backgroundElement" style={styles.currentExerciseCard}>
                <View style={styles.currentExerciseHeader}>
                  <View style={styles.exerciseTitle}>
                    <ThemedText type="small" themeColor="textSecondary">
                      Current exercise
                    </ThemedText>
                    <ThemedText type="subtitle" style={styles.exerciseName} numberOfLines={2}>
                      {focusedExercise.name}
                    </ThemedText>
                  </View>
                  {getExerciseDefinition(focusedExercise.exerciseId) ? (
                    <SecondaryButton
                      label="View form"
                      onPress={() =>
                        setSelectedExercise(getExerciseDefinition(focusedExercise.exerciseId) ?? null)
                      }
                    />
                  ) : null}
                </View>

                <View style={styles.planRow}>
                  <ThemedText type="smallBold">
                    {focusedExercise.sets} sets x {focusedExercise.reps} reps
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Rest {formatDuration(focusedExercise.restSeconds)}
                  </ThemedText>
                </View>

                <SetProgressChips
                  activeSetNumber={focusedSetNumber}
                  onSelectSet={(setNumber) => setEditingSet({ exerciseId: focusedExercise.id, setNumber })}
                  sets={focusedLoggedExercise?.sets ?? []}
                />

                {focusedSet ? (
                  <View style={styles.focusedSetPanel}>
                    <View style={styles.setPanelHeader}>
                      <View>
                        <ThemedText type="small" themeColor="textSecondary">
                          Set {focusedSet.setNumber}
                        </ThemedText>
                        <ThemedText type="smallBold">
                          {focusedSet.completed ? 'Completed' : 'Ready to log'}
                        </ThemedText>
                      </View>
                      <SecondaryButton
                        label="Edit details"
                        onPress={() =>
                          setEditingSet({
                            exerciseId: focusedExercise.id,
                            setNumber: focusedSet.setNumber,
                          })
                        }
                      />
                    </View>

                    <StepperControl
                      label="Reps"
                      min={0}
                      onChange={(value) =>
                        updateLoggedSet(focusedExercise.id, focusedSet.setNumber, {
                          completedReps: value,
                        })
                      }
                      step={1}
                      suffix="reps"
                      value={focusedSet.completedReps}
                    />

                    {showFocusedWeight ? (
                      <StepperControl
                        label="Weight"
                        min={0}
                        onChange={(value) =>
                          updateLoggedSet(focusedExercise.id, focusedSet.setNumber, {
                            completedWeight: value,
                            weightUnit: settings.units.weightUnit,
                          })
                        }
                        step={settings.units.weightUnit === 'kg' ? 2.5 : 5}
                        suffix={settings.units.weightUnit}
                        value={focusedSet.completedWeight ?? 0}
                      />
                    ) : null}
                  </View>
                ) : null}

                {pendingNextExerciseId === focusedExercise.id ? (
                  <ThemedText type="smallBold" style={styles.completedMessage}>
                    Exercise complete. Move on when ready.
                  </ThemedText>
                ) : null}
              </ThemedView>
            ) : null}

            <View style={styles.actions}>
              {!settings.timer.autoStartRestTimer && focusedExercise && !isComplete ? (
                <SecondaryButton label="Start Rest" onPress={() => startRest(focusedExercise)} />
              ) : null}
              <SecondaryButton label="Reset Workout" onPress={resetWorkout} />
              <SecondaryButton label="Cancel Workout" onPress={cancelWorkout} />
            </View>
          </View>
        </ScrollView>
        <PrimaryActionBar
          disabled={primaryActionDisabled}
          label={primaryActionLabel}
          onPress={handlePrimaryAction}
        />
      </SafeAreaView>
      <Modal
        animationType="slide"
        onRequestClose={() => setEditingSet(null)}
        transparent
        visible={Boolean(editingSet && editingWorkoutSet && editingExercise)}>
        <View style={styles.modalOverlay}>
          <ThemedView type="backgroundElement" style={styles.detailsSheet}>
            <View style={styles.sheetHeader}>
              <View style={styles.exerciseTitle}>
                <ThemedText type="small" themeColor="textSecondary">
                  Edit details
                </ThemedText>
                <ThemedText type="smallBold">
                  {editingExercise?.name} - Set {editingWorkoutSet?.setNumber}
                </ThemedText>
              </View>
              <SecondaryButton label="Done" onPress={() => setEditingSet(null)} />
            </View>
            {editingExercise && editingWorkoutSet ? (
              <SetDetailEditor
                enableRpeTracking={settings.app.enableRpeTracking}
                enableWeightTracking={settings.app.enableWeightTracking}
                onChange={(partial) =>
                  updateLoggedSet(editingExercise.id, editingWorkoutSet.setNumber, partial)
                }
                set={editingWorkoutSet}
                weightUnit={settings.units.weightUnit}
              />
            ) : null}
          </ThemedView>
        </View>
      </Modal>
      <ExerciseDetailModal
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
        showAnimation={settings.app.showExerciseAnimations}
      />
    </ThemedView>
  );
}

function resolveWorkout(
  templateId: string | string[] | undefined,
  workoutParam: string | string[] | undefined,
): Omit<ActiveWorkout, 'startedAt' | 'completedSetsByExerciseId'> | null {
  const encodedWorkout = Array.isArray(workoutParam) ? workoutParam[0] : workoutParam;

  if (encodedWorkout) {
    try {
      const parsed = JSON.parse(encodedWorkout) as CustomWorkoutParam;

      if (
        parsed.source === 'custom' &&
        typeof parsed.id === 'string' &&
        typeof parsed.name === 'string' &&
        parsed.exercises.length > 0 &&
        parsed.exercises.every(isWorkoutExercise)
      ) {
        return {
          id: parsed.id,
          name: parsed.name.trim() || 'Custom Workout',
          source: 'custom',
          exercises: parsed.exercises,
        };
      }
    } catch {
      return null;
    }
  }

  const template = getWorkoutTemplate(templateId);

  if (!template) {
    return null;
  }

  return {
    id: template.id,
    name: template.name,
    source: 'template',
    exercises: template.exercises,
  };
}

function isWorkoutExercise(value: unknown): value is WorkoutExercise {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const exercise = value as Partial<WorkoutExercise>;

  return (
    typeof exercise.id === 'string' &&
    typeof exercise.exerciseId === 'string' &&
    typeof exercise.name === 'string' &&
    typeof exercise.sets === 'number' &&
    exercise.sets > 0 &&
    typeof exercise.reps === 'number' &&
    exercise.reps > 0 &&
    typeof exercise.restSeconds === 'number' &&
    exercise.restSeconds >= 0
  );
}

function createExerciseLogs(
  exercises: WorkoutExercise[],
  weightUnit: 'kg' | 'lb',
  history: CompletedWorkoutSession[],
): CompletedWorkoutExercise[] {
  return exercises.map((exercise) => {
    const lastWeight = getLastLoggedWeight(exercise.exerciseId, history);
    const defaultWeight = exercise.defaultWeight ?? lastWeight;
    const exerciseWeightUnit = exercise.weightUnit ?? weightUnit;

    return {
      workoutExerciseId: exercise.id,
      exerciseId: exercise.exerciseId,
      name: exercise.name,
      plannedSets: exercise.sets,
      completedSets: 0,
      repsPerSet: exercise.reps,
      plannedReps: exercise.sets * exercise.reps,
      completedReps: 0,
      defaultWeight,
      weightUnit: exerciseWeightUnit,
      restSeconds: exercise.restSeconds,
      sets: Array.from({ length: exercise.sets }, (_, index) => ({
        id: `${exercise.id}-${index + 1}`,
        setNumber: index + 1,
        plannedReps: exercise.reps,
        completedReps: exercise.reps,
        plannedWeight: defaultWeight,
        completedWeight: defaultWeight,
        weightUnit: exerciseWeightUnit,
        completed: false,
      })),
    };
  });
}

function getLastLoggedWeight(exerciseId: string, history: CompletedWorkoutSession[]) {
  for (const session of history) {
    const exercise = session.exercises.find((item) => item.exerciseId === exerciseId);
    const weight = exercise?.sets
      ?.slice()
      .reverse()
      .find((set) => set.completedWeight)?.completedWeight;

    if (weight) {
      return weight;
    }
  }

  return undefined;
}

function updateSetLog(
  exerciseLogs: CompletedWorkoutExercise[] | undefined,
  workoutExerciseId: string,
  setNumber: number,
  partial: Partial<WorkoutSetLog>,
) {
  return exerciseLogs?.map((exercise) =>
    exercise.workoutExerciseId === workoutExerciseId
      ? {
          ...exercise,
          sets: exercise.sets?.map((set) =>
            set.setNumber === setNumber
              ? {
                  ...set,
                  ...partial,
                }
              : set,
          ),
        }
      : exercise,
  );
}

function getFocusedExercise(activeWorkout: ActiveWorkout, pendingNextExerciseId: string | null) {
  if (pendingNextExerciseId) {
    return activeWorkout.exercises.find((exercise) => exercise.id === pendingNextExerciseId);
  }

  return activeWorkout.exercises.find((exercise) => {
    const completedSets = activeWorkout.completedSetsByExerciseId[exercise.id] ?? 0;
    return completedSets < exercise.sets;
  });
}

function getNextStepLabel(
  activeWorkout: ActiveWorkout,
  focusedExerciseIndex: number,
  focusedSetNumber: number,
) {
  const focusedExercise = activeWorkout.exercises[focusedExerciseIndex];

  if (!focusedExercise) {
    return 'Finish workout';
  }

  if (focusedSetNumber < focusedExercise.sets) {
    return `${focusedExercise.name}, set ${focusedSetNumber + 1}`;
  }

  const nextExercise = activeWorkout.exercises[focusedExerciseIndex + 1];
  return nextExercise ? `${nextExercise.name}, set 1` : 'Finish workout';
}

function getPrimaryActionLabel({
  countdownRemainingSeconds,
  isComplete,
  isSaving,
  pendingNextExerciseId,
  restStatus,
}: {
  countdownRemainingSeconds: number;
  isComplete: boolean;
  isSaving: boolean;
  pendingNextExerciseId: string | null;
  restStatus: 'idle' | 'active' | 'complete';
}) {
  if (countdownRemainingSeconds > 0) {
    return `Starting in ${countdownRemainingSeconds}`;
  }

  if (isSaving) {
    return 'Saving...';
  }

  if (restStatus === 'active') {
    return 'Skip Rest';
  }

  if (isComplete) {
    return 'Finish Workout';
  }

  if (restStatus === 'complete' && pendingNextExerciseId) {
    return 'Next Exercise';
  }

  if (restStatus === 'complete') {
    return 'Continue';
  }

  if (pendingNextExerciseId) {
    return 'Next Exercise';
  }

  return 'Complete Set';
}

function MetricPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricPill}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold">{value}</ThemedText>
    </View>
  );
}

function SetProgressChips({
  activeSetNumber,
  onSelectSet,
  sets,
}: {
  activeSetNumber: number;
  onSelectSet: (setNumber: number) => void;
  sets: WorkoutSetLog[];
}) {
  return (
    <View style={styles.setChips}>
      {sets.map((set) => (
        <Pressable
          key={set.id}
          accessibilityRole="button"
          accessibilityLabel={`Edit set ${set.setNumber}`}
          onPress={() => onSelectSet(set.setNumber)}
          style={({ pressed }) => [
            styles.setChip,
            activeSetNumber === set.setNumber && styles.setChipActive,
            set.completed && styles.setChipComplete,
            pressed && styles.pressed,
          ]}>
          <ThemedText
            type="smallBold"
            style={[
              styles.setChipText,
              activeSetNumber === set.setNumber && styles.setChipTextActive,
              set.completed && styles.setChipTextComplete,
            ]}>
            {set.completed ? '✓' : set.setNumber}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

function StepperControl({
  label,
  min,
  onChange,
  step,
  suffix,
  value,
}: {
  label: string;
  min: number;
  onChange: (value: number) => void;
  step: number;
  suffix: string;
  value: number;
}) {
  function updateValue(direction: -1 | 1) {
    const nextValue = Math.max(min, Number((value + step * direction).toFixed(1)));
    onChange(nextValue);
  }

  return (
    <View style={styles.stepper}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={styles.stepperControls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          onPress={() => updateValue(-1)}
          style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}>
          <ThemedText type="subtitle" style={styles.stepButtonText}>
            -
          </ThemedText>
        </Pressable>
        <View style={styles.stepperValue}>
          <ThemedText type="subtitle" style={styles.stepperNumber}>
            {value}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {suffix}
          </ThemedText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          onPress={() => updateValue(1)}
          style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}>
          <ThemedText type="subtitle" style={styles.stepButtonText}>
            +
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

function SetDetailEditor({
  enableRpeTracking,
  enableWeightTracking,
  onChange,
  set,
  weightUnit,
}: {
  enableRpeTracking: boolean;
  enableWeightTracking: boolean;
  onChange: (partial: Partial<WorkoutSetLog>) => void;
  set: WorkoutSetLog;
  weightUnit: 'kg' | 'lb';
}) {
  return (
    <View style={styles.detailEditor}>
      <View style={styles.logInputGrid}>
        <NumberInput
          label="Reps"
          onChange={(value) =>
            onChange({ completedReps: clampNumber(value, 0, 999, set.plannedReps) })
          }
          value={set.completedReps}
        />
        {enableWeightTracking ? (
          <NumberInput
            label={`Weight ${weightUnit}`}
            onChange={(value) => onChange({ completedWeight: readOptionalNumber(value), weightUnit })}
            optional
            value={set.completedWeight}
          />
        ) : null}
        {enableRpeTracking ? (
          <NumberInput
            label="Effort"
            onChange={(value) => onChange({ rpe: readEffortValue(value) })}
            optional
            value={set.rpe}
          />
        ) : null}
      </View>
      {enableRpeTracking ? (
        <View style={styles.effortPills}>
          {[
            ['Easy', 4],
            ['Good', 6],
            ['Hard', 8],
            ['Max effort', 10],
          ].map(([label, value]) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={`Set effort ${label}`}
              onPress={() => onChange({ rpe: value as number })}
              style={({ pressed }) => [
                styles.effortPill,
                set.rpe === value && styles.effortPillSelected,
                pressed && styles.pressed,
              ]}>
              <ThemedText
                type="smallBold"
                style={set.rpe === value ? styles.effortPillTextSelected : undefined}>
                {label}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={set.completed ? `Mark set ${set.setNumber} incomplete` : `Mark set ${set.setNumber} complete`}
        onPress={() =>
          onChange({
            completed: !set.completed,
            completedAt: set.completed ? undefined : new Date().toISOString(),
          })
        }
        style={({ pressed }) => [
          styles.secondaryButton,
          set.completed && styles.completedOutlineButton,
          pressed && styles.pressed,
        ]}>
        <ThemedText type="smallBold">{set.completed ? 'Mark Incomplete' : 'Mark Complete'}</ThemedText>
      </Pressable>
    </View>
  );
}

function PrimaryActionBar({
  disabled,
  label,
  onPress,
}: {
  disabled?: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.primaryActionBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.primaryButton,
          disabled && styles.primaryButtonDisabled,
          pressed && !disabled && styles.pressed,
        ]}>
        <ThemedText type="smallBold" style={styles.primaryButtonText}>
          {label}
        </ThemedText>
      </Pressable>
    </View>
  );
}

function NumberInput({
  label,
  onChange,
  optional,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  optional?: boolean;
  value?: number;
}) {
  return (
    <View style={styles.logInput}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <TextInput
        accessibilityLabel={label}
        inputMode="decimal"
        keyboardType="decimal-pad"
        onChangeText={onChange}
        placeholder={optional ? '-' : undefined}
        placeholderTextColor="#6B7280"
        style={styles.input}
        value={typeof value === 'number' ? String(value) : ''}
      />
    </View>
  );
}

function clampNumber(rawValue: string, min: number, max: number, fallback: number) {
  const parsed = Number.parseFloat(rawValue.replace(/[^0-9.]/g, ''));

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function readOptionalNumber(rawValue: string, min = 0, max = 9999) {
  const parsed = Number.parseFloat(rawValue.replace(/[^0-9.]/g, ''));

  if (!Number.isFinite(parsed)) {
    return undefined;
  }

  return Math.min(max, Math.max(min, parsed));
}

function readEffortValue(rawValue: string) {
  const value = readOptionalNumber(rawValue, 1, 10);
  return typeof value === 'number' ? Math.round(value) : undefined;
}

type ProgressBarProps = {
  completed: number;
  total: number;
};

function ProgressBar({ completed, total }: ProgressBarProps) {
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <ThemedView type="backgroundElement" style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${percent}%` }]} />
    </ThemedView>
  );
}

type RestTimerProps = {
  exerciseName: string | null;
  nextStepLabel: string;
  onSkip: () => void;
  remainingSeconds: number;
  status: 'idle' | 'active' | 'complete';
};

function RestTimer({ exerciseName, nextStepLabel, onSkip, remainingSeconds, status }: RestTimerProps) {
  if (status === 'idle') {
    return null;
  }

  return (
    <ThemedView type="backgroundElement" style={styles.restCard}>
      <View style={styles.restHeader}>
        <View style={styles.exerciseTitle}>
          <ThemedText type="smallBold">
            {status === 'active' ? 'Rest timer' : 'Rest complete'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {exerciseName ? `After ${exerciseName}` : 'Recover before the next set'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Next: {nextStepLabel}
          </ThemedText>
        </View>
        <ThemedText type="subtitle" style={styles.restTime}>
          {formatDuration(remainingSeconds)}
        </ThemedText>
      </View>
      {status === 'active' ? <SecondaryButton label="Skip Rest" onPress={onSkip} /> : null}
    </ThemedView>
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
    paddingBottom: 112,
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
    gap: Spacing.three,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  headerTitle: {
    flex: 1,
    gap: Spacing.one,
  },
  elapsedPill: {
    minWidth: 82,
    borderRadius: 8,
    backgroundColor: '#212225',
    borderWidth: 1,
    borderColor: '#2E3135',
    overflow: 'hidden',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    textAlign: 'center',
  },
  metricPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  metricPill: {
    minWidth: 96,
    flex: 1,
    borderRadius: 8,
    backgroundColor: '#212225',
    borderWidth: 1,
    borderColor: '#2E3135',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.one,
  },
  progressTrack: {
    height: 8,
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#16A34A',
  },
  restCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  restHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  restTime: {
    fontSize: 32,
    lineHeight: 40,
  },
  currentExerciseCard: {
    borderRadius: 8,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  currentExerciseHeader: {
    gap: Spacing.three,
  },
  exerciseTitle: {
    flex: 1,
    gap: Spacing.one,
  },
  exerciseName: {
    fontSize: 30,
    lineHeight: 38,
  },
  planRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  focusedSetPanel: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2E3135',
    padding: Spacing.three,
    gap: Spacing.three,
  },
  setPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  setChips: {
    flexDirection: 'row',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  setChip: {
    width: 42,
    height: 42,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#4B5563',
  },
  setChipActive: {
    borderColor: '#3c87f7',
    backgroundColor: 'rgba(60, 135, 247, 0.16)',
  },
  setChipComplete: {
    borderColor: '#16A34A',
    backgroundColor: 'rgba(22, 163, 74, 0.22)',
  },
  setChipText: {
    color: '#B0B4BA',
  },
  setChipTextActive: {
    color: '#FFFFFF',
  },
  setChipTextComplete: {
    color: '#22C55E',
  },
  stepper: {
    gap: Spacing.two,
  },
  stepperControls: {
    minHeight: 72,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2E3135',
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  stepButton: {
    width: 64,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2E3135',
  },
  stepButtonText: {
    fontSize: 30,
    lineHeight: 36,
  },
  stepperValue: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.half,
  },
  stepperNumber: {
    fontSize: 34,
    lineHeight: 40,
  },
  completedMessage: {
    color: '#22C55E',
  },
  inlineTip: {
    paddingHorizontal: Spacing.one,
  },
  logInputGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  logInput: {
    minWidth: 88,
    flex: 1,
    gap: Spacing.one,
  },
  input: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4B5563',
    color: '#FFFFFF',
    backgroundColor: '#111827',
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  noticeCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  actions: {
    gap: Spacing.two,
    paddingBottom: Spacing.three,
  },
  primaryActionBar: {
    borderTopWidth: 1,
    borderTopColor: '#2E3135',
    backgroundColor: '#000000',
    padding: Spacing.three,
  },
  primaryButton: {
    minHeight: 56,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D4ED8',
    paddingHorizontal: Spacing.three,
  },
  primaryButtonText: {
    color: '#FFFFFF',
  },
  primaryButtonDisabled: {
    backgroundColor: '#4B5563',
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
  completedOutlineButton: {
    borderColor: '#16A34A',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
  },
  detailsSheet: {
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  detailEditor: {
    gap: Spacing.three,
  },
  effortPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  effortPill: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4B5563',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  effortPillSelected: {
    borderColor: '#3c87f7',
    backgroundColor: '#1D4ED8',
  },
  effortPillTextSelected: {
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.76,
  },
});
