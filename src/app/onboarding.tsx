import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { createDefaultUserProfile, saveUserProfile } from '@/storage/userProfileStorage';
import {
  EquipmentPreference,
  ExperienceLevel,
  FitnessGoal,
  FocusArea,
  LimitationOption,
  TrainingLocation,
  TrainingStyle,
  UserProfile,
} from '@/types/userProfile';
import {
  equipmentLabels,
  experienceLabels,
  focusLabels,
  goalLabels,
  limitationLabels,
  locationLabels,
  styleLabels,
} from '@/utils/profileLabels';

const totalSteps = 8;

const goalOptions: FitnessGoal[] = [
  'build_strength',
  'build_muscle',
  'lose_fat',
  'improve_endurance',
  'get_healthier',
  'stay_consistent',
];
const experienceOptions: ExperienceLevel[] = ['beginner', 'intermediate', 'advanced'];
const locationOptions: TrainingLocation[] = ['home', 'gym', 'outdoor', 'mixed'];
const equipmentOptions: EquipmentPreference[] = [
  'none',
  'pull_up_bar',
  'dumbbells',
  'barbell',
  'bench',
  'resistance_bands',
  'machines',
  'kettlebell',
];
const durationOptions = [15, 20, 30, 45, 60];
const focusOptions: FocusArea[] = [
  'full_body',
  'upper_body',
  'lower_body',
  'core',
  'push',
  'pull',
  'legs',
];
const styleOptions: TrainingStyle[] = [
  'bodyweight',
  'strength',
  'hypertrophy',
  'conditioning',
  'mobility',
  'short_sessions',
];
const limitationOptions: LimitationOption[] = [
  'none',
  'shoulder',
  'wrist',
  'knee',
  'back',
  'limited_space',
  'low_noise',
];

export default function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const [draftProfile, setDraftProfile] = useState<UserProfile>(() =>
    createDefaultUserProfile({ onboardingCompleted: false }),
  );

  const progressText = useMemo(() => `${Math.min(step + 1, totalSteps)} of ${totalSteps}`, [step]);

  async function finishOnboarding(profile: UserProfile) {
    await saveUserProfile({
      ...profile,
      onboardingCompleted: true,
    });
    router.replace('/');
  }

  async function skipOnboarding() {
    await finishOnboarding(createDefaultUserProfile({ onboardingCompleted: true }));
  }

  function updateDraft(partial: Partial<UserProfile>) {
    setDraftProfile((current) => ({ ...current, ...partial }));
  }

  function next() {
    if (step >= totalSteps - 1) {
      finishOnboarding(draftProfile);
      return;
    }

    setStep((current) => Math.min(totalSteps - 1, current + 1));
  }

  function back() {
    setStep((current) => Math.max(0, current - 1));
  }

  function toggleEquipment(value: EquipmentPreference) {
    updateDraft({
      availableEquipment: toggleExclusive(draftProfile.availableEquipment, value, 'none'),
    });
  }

  function toggleFocus(value: FocusArea) {
    updateDraft({ focusAreas: toggleRequired(draftProfile.focusAreas, value) });
  }

  function toggleStyle(value: TrainingStyle) {
    updateDraft({ preferredTrainingStyle: toggleRequired(draftProfile.preferredTrainingStyle, value) });
  }

  function toggleLimitation(value: LimitationOption) {
    updateDraft({ limitations: toggleExclusive(draftProfile.limitations, value, 'none') });
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <View style={styles.progressHeader}>
              <ThemedText type="smallBold">Beyond Limit</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {progressText}
              </ThemedText>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${((step + 1) / totalSteps) * 100}%` }]} />
            </View>

            <ThemedView type="backgroundElement" style={styles.card}>
              {step === 0 ? (
                <StepIntro />
              ) : step === 1 ? (
                <ChoiceStep
                  labelMap={goalLabels}
                  onSelect={(primaryGoal) => updateDraft({ primaryGoal })}
                  options={goalOptions}
                  selectedValue={draftProfile.primaryGoal}
                  title="What is your main goal?"
                />
              ) : step === 2 ? (
                <ChoiceStep
                  labelMap={experienceLabels}
                  onSelect={(experienceLevel) => updateDraft({ experienceLevel })}
                  options={experienceOptions}
                  selectedValue={draftProfile.experienceLevel}
                  title="What is your experience level?"
                />
              ) : step === 3 ? (
                <>
                  <ChoiceStep
                    labelMap={locationLabels}
                    onSelect={(trainingLocation) => updateDraft({ trainingLocation })}
                    options={locationOptions}
                    selectedValue={draftProfile.trainingLocation}
                    title="Where do you usually train?"
                  />
                  <MultiChoiceStep
                    labelMap={equipmentLabels}
                    onToggle={toggleEquipment}
                    options={equipmentOptions}
                    selectedValues={draftProfile.availableEquipment}
                    title="What equipment do you have?"
                  />
                </>
              ) : step === 4 ? (
                <>
                  <NumberChoiceStep
                    onSelect={(preferredWorkoutDaysPerWeek) =>
                      updateDraft({ preferredWorkoutDaysPerWeek })
                    }
                    options={[1, 2, 3, 4, 5, 6, 7]}
                    selectedValue={draftProfile.preferredWorkoutDaysPerWeek}
                    suffix="days"
                    title="How many days per week do you want to train?"
                  />
                  <NumberChoiceStep
                    onSelect={(preferredWorkoutDurationMinutes) =>
                      updateDraft({ preferredWorkoutDurationMinutes })
                    }
                    options={durationOptions}
                    selectedValue={draftProfile.preferredWorkoutDurationMinutes}
                    suffix="min"
                    title="How long should workouts usually be?"
                  />
                </>
              ) : step === 5 ? (
                <>
                  <MultiChoiceStep
                    labelMap={focusLabels}
                    onToggle={toggleFocus}
                    options={focusOptions}
                    selectedValues={draftProfile.focusAreas}
                    title="What do you want to focus on?"
                  />
                  <MultiChoiceStep
                    labelMap={styleLabels}
                    onToggle={toggleStyle}
                    options={styleOptions}
                    selectedValues={draftProfile.preferredTrainingStyle}
                    title="What training styles do you like?"
                  />
                </>
              ) : step === 6 ? (
                <>
                  <MultiChoiceStep
                    labelMap={limitationLabels}
                    onToggle={toggleLimitation}
                    options={limitationOptions}
                    selectedValues={draftProfile.limitations}
                    title="Anything we should keep in mind?"
                  />
                  <ThemedView type="backgroundSelected" style={styles.safetyCard}>
                    <ThemedText type="small" themeColor="textSecondary">
                      Train safely. Stop if you feel pain, dizziness, or unusual discomfort.
                    </ThemedText>
                  </ThemedView>
                </>
              ) : (
                <FinishStep profile={draftProfile} />
              )}
            </ThemedView>

            <View style={styles.footer}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={step === 0 ? 'Skip onboarding' : 'Back'}
                onPress={step === 0 ? skipOnboarding : back}
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
                <ThemedText type="smallBold">{step === 0 ? 'Skip for now' : 'Back'}</ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={step === 0 ? 'Get started' : step === 7 ? 'Start training' : 'Next'}
                onPress={next}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                <ThemedText type="smallBold" style={styles.primaryButtonText}>
                  {step === 0 ? 'Get started' : step === 7 ? 'Start training' : 'Next'}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function StepIntro() {
  return (
    <View style={styles.step}>
      <ThemedText type="title" style={styles.heroTitle}>
        Beyond Limit
      </ThemedText>
      <ThemedText themeColor="textSecondary">
        Build custom workouts, track progress, and train consistently.
      </ThemedText>
    </View>
  );
}

function FinishStep({ profile }: { profile: UserProfile }) {
  return (
    <View style={styles.step}>
      <ThemedText type="subtitle">You are set</ThemedText>
      <SummaryRow label="Goal" value={goalLabels[profile.primaryGoal]} />
      <SummaryRow label="Level" value={experienceLabels[profile.experienceLevel]} />
      <SummaryRow label="Schedule" value={`${profile.preferredWorkoutDaysPerWeek} days/week`} />
      <SummaryRow label="Duration" value={`${profile.preferredWorkoutDurationMinutes} minutes`} />
      <SummaryRow
        label="Equipment"
        value={profile.availableEquipment.map((item) => equipmentLabels[item]).join(', ')}
      />
    </View>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold">{value}</ThemedText>
    </View>
  );
}

type ChoiceStepProps<T extends string> = {
  labelMap: Record<T, string>;
  onSelect: (value: T) => void;
  options: T[];
  selectedValue: T;
  title: string;
};

function ChoiceStep<T extends string>({
  labelMap,
  onSelect,
  options,
  selectedValue,
  title,
}: ChoiceStepProps<T>) {
  return (
    <View style={styles.step}>
      <ThemedText type="subtitle">{title}</ThemedText>
      <View style={styles.chipGrid}>
        {options.map((option) => (
          <ChoiceChip
            key={option}
            label={labelMap[option]}
            onPress={() => onSelect(option)}
            selected={selectedValue === option}
          />
        ))}
      </View>
    </View>
  );
}

type MultiChoiceStepProps<T extends string> = {
  labelMap: Record<T, string>;
  onToggle: (value: T) => void;
  options: T[];
  selectedValues: T[];
  title: string;
};

function MultiChoiceStep<T extends string>({
  labelMap,
  onToggle,
  options,
  selectedValues,
  title,
}: MultiChoiceStepProps<T>) {
  return (
    <View style={styles.step}>
      <ThemedText type="smallBold">{title}</ThemedText>
      <View style={styles.chipGrid}>
        {options.map((option) => (
          <ChoiceChip
            key={option}
            label={labelMap[option]}
            onPress={() => onToggle(option)}
            selected={selectedValues.includes(option)}
          />
        ))}
      </View>
    </View>
  );
}

function NumberChoiceStep({
  onSelect,
  options,
  selectedValue,
  suffix,
  title,
}: {
  onSelect: (value: number) => void;
  options: number[];
  selectedValue: number;
  suffix: string;
  title: string;
}) {
  return (
    <View style={styles.step}>
      <ThemedText type="smallBold">{title}</ThemedText>
      <View style={styles.chipGrid}>
        {options.map((option) => (
          <ChoiceChip
            key={option}
            label={`${option} ${suffix}`}
            onPress={() => onSelect(option)}
            selected={selectedValue === option}
          />
        ))}
      </View>
    </View>
  );
}

function ChoiceChip({
  label,
  onPress,
  selected,
}: {
  label: string;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.pressed,
      ]}>
      <ThemedText type="smallBold" style={selected ? styles.chipTextSelected : undefined}>
        {selected ? `✓ ${label}` : label}
      </ThemedText>
    </Pressable>
  );
}

function toggleRequired<T>(currentValues: T[], value: T) {
  if (currentValues.includes(value)) {
    const nextValues = currentValues.filter((item) => item !== value);
    return nextValues.length > 0 ? nextValues : currentValues;
  }

  return [...currentValues, value];
}

function toggleExclusive<T>(currentValues: T[], value: T, exclusiveValue: T) {
  if (value === exclusiveValue) {
    return [exclusiveValue];
  }

  const withoutExclusive = currentValues.filter((item) => item !== exclusiveValue);

  if (withoutExclusive.includes(value)) {
    const nextValues = withoutExclusive.filter((item) => item !== value);
    return nextValues.length > 0 ? nextValues : [exclusiveValue];
  }

  return [...withoutExclusive, value];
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
    justifyContent: 'center',
    padding: Spacing.three,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  progressTrack: {
    height: 8,
    borderRadius: 8,
    backgroundColor: '#374151',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 8,
    backgroundColor: '#1D4ED8',
  },
  card: {
    minHeight: 420,
    borderRadius: 8,
    padding: Spacing.four,
    gap: Spacing.four,
    justifyContent: 'center',
  },
  step: {
    gap: Spacing.three,
  },
  heroTitle: {
    fontSize: 42,
    lineHeight: 46,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  chipSelected: {
    borderColor: '#1D4ED8',
    backgroundColor: '#1D4ED8',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  safetyCard: {
    borderRadius: 8,
    padding: Spacing.three,
  },
  summaryRow: {
    gap: Spacing.one,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  primaryButton: {
    minHeight: 52,
    flex: 1,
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
    minHeight: 52,
    flex: 1,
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
