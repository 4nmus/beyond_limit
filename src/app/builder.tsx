import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseDetailModal } from '@/components/ExerciseDetailModal';
import { ExerciseLibraryList } from '@/components/ExerciseLibraryList';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { ExerciseDefinition } from '@/data/exercises';
import { getWorkoutTemplate, WorkoutExercise } from '@/data/workoutTemplates';
import { useAppSettings } from '@/hooks/use-app-settings';
import { getUserProfile } from '@/storage/userProfileStorage';
import { UserProfile } from '@/types/userProfile';
import { getPersonalizedWorkoutDefaults } from '@/utils/recommendWorkout';

export default function CustomWorkoutBuilderScreen() {
  const { settings } = useAppSettings();
  const { templateId } = useLocalSearchParams<{ templateId?: string }>();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [workoutName, setWorkoutName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<WorkoutExercise[]>([]);
  const [isExercisePickerOpen, setIsExercisePickerOpen] = useState(false);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [selectedDetailExercise, setSelectedDetailExercise] = useState<ExerciseDefinition | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [didApplyTemplate, setDidApplyTemplate] = useState(false);
  const personalizedDefaults = getPersonalizedWorkoutDefaults(profile, settings.workoutDefaults);

  useEffect(() => {
    getUserProfile().then(setProfile);
  }, []);

  useEffect(() => {
    if (!templateId || didApplyTemplate) {
      return;
    }

    const template = getWorkoutTemplate(templateId);

    if (!template) {
      return;
    }

    setWorkoutName(`${template.name} Custom`);
    setSelectedExercises(
      template.exercises.map((exercise) => ({
        ...exercise,
        id: `${exercise.exerciseId}-${Date.now()}-${exercise.id}`,
        sets: clampWorkoutNumber(exercise.sets, 'sets'),
        reps: clampWorkoutNumber(exercise.reps, 'reps'),
        restSeconds: clampWorkoutNumber(exercise.restSeconds, 'restSeconds'),
      })),
    );
    setDidApplyTemplate(true);
  }, [didApplyTemplate, templateId]);

  const selectedExerciseIds = useMemo(
    () => new Set(selectedExercises.map((exercise) => exercise.exerciseId)),
    [selectedExercises],
  );
  const editingExercise = selectedExercises.find((exercise) => exercise.id === editingExerciseId);

  function addExercise(exercise: ExerciseDefinition) {
    if (selectedExercises.some((selected) => selected.exerciseId === exercise.id)) {
      setMessage(`${exercise.name} is already in this workout.`);
      return;
    }

    setSelectedExercises((current) => [
      ...current,
      {
        id: `${exercise.id}-${Date.now()}`,
        exerciseId: exercise.id,
        name: exercise.name,
        sets: personalizedDefaults.defaultSets,
        reps: personalizedDefaults.defaultReps,
        restSeconds: personalizedDefaults.defaultRestSeconds,
        weightUnit: settings.units.weightUnit,
      },
    ]);
    setSelectedDetailExercise(null);
    setMessage(`${exercise.name} added.`);
  }

  function updateExercise(exerciseId: string, field: 'sets' | 'reps' | 'restSeconds', value: string) {
    setSelectedExercises((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId
          ? { ...exercise, [field]: clampWorkoutNumber(value, field) }
          : exercise,
      ),
    );
  }

  function updateExerciseWeight(exerciseId: string, value: string) {
    setSelectedExercises((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId
          ? {
              ...exercise,
              defaultWeight: readOptionalWeight(value),
              weightUnit: settings.units.weightUnit,
            }
          : exercise,
      ),
    );
  }

  function removeExercise(exerciseId: string) {
    setSelectedExercises((current) => current.filter((exercise) => exercise.id !== exerciseId));
  }

  function startWorkout() {
    const normalizedName = workoutName.trim();

    if (normalizedName.length === 0) {
      setMessage('Name this workout before starting.');
      return;
    }

    if (selectedExercises.length === 0) {
      setMessage('Add at least one exercise before starting.');
      return;
    }

    const customWorkout = {
      id: `custom-${Date.now()}`,
      name: normalizedName,
      source: 'custom' as const,
      exercises: selectedExercises.map((exercise) => ({
        ...exercise,
        sets: clampWorkoutNumber(exercise.sets, 'sets'),
        reps: clampWorkoutNumber(exercise.reps, 'reps'),
        restSeconds: clampWorkoutNumber(exercise.restSeconds, 'restSeconds'),
        defaultWeight: exercise.defaultWeight,
        weightUnit: exercise.weightUnit ?? settings.units.weightUnit,
      })),
    };

    router.push({
      pathname: '/workout/[templateId]',
      params: {
        templateId: customWorkout.id,
        workout: JSON.stringify(customWorkout),
      },
    });
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <View style={styles.header}>
              <ThemedText type="subtitle">Create Workout</ThemedText>
              {settings.app.showWorkoutTips ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Focus on controlled reps and good form.
                </ThemedText>
              ) : null}
            </View>

            <ThemedView type="backgroundElement" style={styles.card}>
              <StepLabel step="1" title="Name workout" />
              <TextInput
                accessibilityLabel="Workout name"
                maxLength={40}
                onChangeText={setWorkoutName}
                placeholder="Custom Workout"
                placeholderTextColor="#6B7280"
                style={styles.input}
                value={workoutName}
              />
            </ThemedView>

            <View style={styles.section}>
              <StepLabel step="2" title="Add exercises" />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add exercise"
                onPress={() => setIsExercisePickerOpen(true)}
                style={({ pressed }) => [
                  selectedExercises.length === 0 ? styles.primaryButton : styles.secondaryButton,
                  pressed && styles.pressed,
                ]}>
                <ThemedText
                  type="smallBold"
                  style={selectedExercises.length === 0 ? styles.primaryButtonText : undefined}>
                  Add Exercise
                </ThemedText>
              </Pressable>
              {selectedExercises.length > 0 ? (
                <View style={styles.exerciseList}>
                  {selectedExercises.map((exercise) => (
                    <ThemedView key={exercise.id} type="backgroundElement" style={styles.exerciseCard}>
                      <View style={styles.exerciseHeader}>
                        <View style={styles.exerciseTitle}>
                          <ThemedText type="smallBold">{exercise.name}</ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {exercise.sets} sets x {exercise.reps} reps - Rest {exercise.restSeconds}s
                            {typeof exercise.defaultWeight === 'number'
                              ? ` - ${exercise.defaultWeight} ${exercise.weightUnit ?? settings.units.weightUnit}`
                              : ''}
                          </ThemedText>
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Edit ${exercise.name}`}
                          onPress={() => setEditingExerciseId(exercise.id)}
                          style={({ pressed }) => [styles.secondarySmallButton, pressed && styles.pressed]}>
                          <ThemedText type="smallBold">Edit</ThemedText>
                        </Pressable>
                      </View>
                    </ThemedView>
                  ))}
                </View>
              ) : (
                <ThemedView type="backgroundElement" style={styles.emptyCard}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Add your first exercise to build the workout.
                  </ThemedText>
                </ThemedView>
              )}
            </View>

            {selectedExercises.length > 0 ? (
              <View style={styles.section}>
                <StepLabel step="3" title="Adjust sets, reps, and rest" />
                <ThemedView type="backgroundElement" style={styles.emptyCard}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Tap Edit on any exercise to adjust its targets.
                  </ThemedText>
                </ThemedView>
              </View>
            ) : null}

            {message ? (
              <ThemedText type="smallBold" style={styles.validationMessage}>
                {message}
              </ThemedText>
            ) : null}

            <View style={styles.section}>
              <StepLabel step="4" title="Start workout" />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  selectedExercises.length === 0 ? 'Add exercise before starting' : 'Start custom workout'
                }
                disabled={selectedExercises.length === 0}
                onPress={startWorkout}
                style={({ pressed }) => [
                  styles.primaryButton,
                  selectedExercises.length === 0 && styles.primaryButtonDisabled,
                  pressed && selectedExercises.length > 0 && styles.pressed,
                ]}>
                <ThemedText type="smallBold" style={styles.primaryButtonText}>
                  Start Workout
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
      <Modal
        animationType="slide"
        onRequestClose={() => setEditingExerciseId(null)}
        visible={Boolean(editingExercise)}>
        <ThemedView style={styles.screen}>
          <SafeAreaView edges={['bottom']} style={styles.pickerSafeArea}>
            <View style={styles.pickerContent}>
              {editingExercise ? (
                <>
                  <View style={styles.exerciseHeader}>
                    <View style={styles.exerciseTitle}>
                      <ThemedText type="subtitle">Edit Exercise</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {editingExercise.name}
                      </ThemedText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Done editing exercise"
                      onPress={() => setEditingExerciseId(null)}
                      style={({ pressed }) => [styles.secondarySmallButton, pressed && styles.pressed]}>
                      <ThemedText type="smallBold">Done</ThemedText>
                    </Pressable>
                  </View>
                  <ThemedView type="backgroundElement" style={styles.card}>
                    <View style={styles.inputGrid}>
                      <NumberField
                        label="Sets"
                        minValue={1}
                        onChangeText={(value) => updateExercise(editingExercise.id, 'sets', value)}
                        value={editingExercise.sets}
                      />
                      <NumberField
                        label="Reps"
                        minValue={1}
                        onChangeText={(value) => updateExercise(editingExercise.id, 'reps', value)}
                        value={editingExercise.reps}
                      />
                      <NumberField
                        label="Rest seconds"
                        minValue={0}
                        onChangeText={(value) =>
                          updateExercise(editingExercise.id, 'restSeconds', value)
                        }
                        value={editingExercise.restSeconds}
                      />
                      {settings.app.enableWeightTracking ? (
                        <OptionalNumberField
                          label={`Weight ${settings.units.weightUnit}`}
                          onChangeText={(value) => updateExerciseWeight(editingExercise.id, value)}
                          value={editingExercise.defaultWeight}
                        />
                      ) : null}
                    </View>
                  </ThemedView>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${editingExercise.name}`}
                    onPress={() => {
                      removeExercise(editingExercise.id);
                      setEditingExerciseId(null);
                    }}
                    style={({ pressed }) => [styles.dangerButton, pressed && styles.pressed]}>
                    <ThemedText type="smallBold" style={styles.dangerButtonText}>
                      Remove Exercise
                    </ThemedText>
                  </Pressable>
                </>
              ) : null}
            </View>
          </SafeAreaView>
        </ThemedView>
      </Modal>
      <Modal
        animationType="slide"
        onRequestClose={() => setIsExercisePickerOpen(false)}
        visible={isExercisePickerOpen}>
        <ThemedView style={styles.screen}>
          <SafeAreaView edges={['bottom']} style={styles.pickerSafeArea}>
            <View style={styles.pickerContent}>
              <View style={styles.exerciseHeader}>
                <ThemedText type="subtitle">Add Exercise</ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close exercise picker"
                  onPress={() => setIsExercisePickerOpen(false)}
                  style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}>
                  <ThemedText type="smallBold">Back</ThemedText>
                </Pressable>
              </View>
              <ExerciseLibraryList
                onAddExercise={addExercise}
                onOpenExercise={setSelectedDetailExercise}
                profile={profile}
                selectedExerciseIds={selectedExerciseIds}
                showAddButtons
              />
            </View>
          </SafeAreaView>
        </ThemedView>
      </Modal>
      <ExerciseDetailModal
        exercise={selectedDetailExercise}
        onAddToWorkout={addExercise}
        onClose={() => setSelectedDetailExercise(null)}
        showAddToWorkout
        showAnimation={settings.app.showExerciseAnimations}
      />
    </ThemedView>
  );
}

function StepLabel({ step, title }: { step: string; title: string }) {
  return (
    <View style={styles.stepLabel}>
      <View style={styles.stepPill}>
        <ThemedText type="smallBold" style={styles.stepPillText}>
          {step}
        </ThemedText>
      </View>
      <ThemedText type="smallBold" style={styles.sectionTitle}>
        {title}
      </ThemedText>
    </View>
  );
}

function clampWorkoutNumber(
  rawValue: number | string,
  field: 'sets' | 'reps' | 'restSeconds',
) {
  const parsedValue =
    typeof rawValue === 'number' ? rawValue : Number.parseInt(rawValue.replace(/\D/g, ''), 10);
  const fallback = field === 'restSeconds' ? 0 : 1;
  const maxValue = field === 'sets' ? 99 : field === 'reps' ? 999 : 3600;

  if (!Number.isFinite(parsedValue)) {
    return fallback;
  }

  return Math.min(maxValue, Math.max(fallback, Math.round(parsedValue)));
}

function readOptionalWeight(rawValue: string) {
  const parsedValue = Number.parseFloat(rawValue.replace(/[^0-9.]/g, ''));

  if (!Number.isFinite(parsedValue)) {
    return undefined;
  }

  return Math.min(9999, Math.max(0, parsedValue));
}

type NumberFieldProps = {
  label: string;
  minValue: number;
  onChangeText: (value: string) => void;
  value: number;
};

function NumberField({ label, minValue, onChangeText, value }: NumberFieldProps) {
  return (
    <View style={styles.numberField}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <TextInput
        accessibilityLabel={label}
        inputMode="numeric"
        keyboardType="number-pad"
        onChangeText={onChangeText}
        style={styles.input}
        value={String(Math.max(minValue, value))}
      />
    </View>
  );
}

function OptionalNumberField({
  label,
  onChangeText,
  value,
}: {
  label: string;
  onChangeText: (value: string) => void;
  value?: number;
}) {
  return (
    <View style={styles.numberField}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <TextInput
        accessibilityLabel={label}
        inputMode="decimal"
        keyboardType="decimal-pad"
        onChangeText={onChangeText}
        placeholder="-"
        placeholderTextColor="#6B7280"
        style={styles.input}
        value={typeof value === 'number' ? String(value) : ''}
      />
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
  pickerSafeArea: {
    flex: 1,
    alignItems: 'center',
    padding: Spacing.three,
    paddingTop: Spacing.four,
  },
  pickerContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flex: 1,
    gap: Spacing.three,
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
  stepLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  stepPill: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D4ED8',
  },
  stepPillText: {
    color: '#FFFFFF',
  },
  card: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  emptyCard: {
    borderRadius: 8,
    padding: Spacing.three,
  },
  input: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    color: '#111827',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.three,
    fontSize: 16,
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
    gap: Spacing.two,
  },
  exerciseList: {
    gap: Spacing.two,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  exerciseTitle: {
    flex: 1,
    gap: Spacing.one,
  },
  inputGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  numberField: {
    minWidth: 92,
    flex: 1,
    gap: Spacing.one,
  },
  removeButton: {
    minHeight: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  secondarySmallButton: {
    minHeight: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  libraryItem: {
    minHeight: 64,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.three,
  },
  addButton: {
    minHeight: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1D4ED8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  addText: {
    color: '#1D4ED8',
  },
  validationMessage: {
    color: '#B91C1C',
  },
  dangerButton: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  dangerButtonText: {
    color: '#B91C1C',
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1D4ED8',
    paddingHorizontal: Spacing.three,
  },
  primaryButtonDisabled: {
    backgroundColor: '#9CA3AF',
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
