import { ReactNode, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppSettings } from '@/hooks/use-app-settings';
import {
  getUserProfile,
  resetUserProfile,
  updateUserProfile,
} from '@/storage/userProfileStorage';
import { clearWorkoutHistory } from '@/storage/workoutHistoryStorage';
import { AppSettings, DistanceUnit, StatsMetric, WeekStart, WeightUnit } from '@/types/settings';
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
import { formatDuration } from '@/utils/formatters';
import {
  equipmentLabels,
  experienceLabels,
  focusLabels,
  goalLabels,
  limitationLabels,
  locationLabels,
  styleLabels,
} from '@/utils/profileLabels';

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

export default function SettingsScreen() {
  const { isLoading, resetSettings, settings, updateSettings } = useAppSettings();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    getUserProfile().then(setProfile);
  }, []);

  async function saveProfile(partial: Partial<UserProfile>) {
    const nextProfile = await updateUserProfile(partial);
    setProfile(nextProfile);
  }

  function updateWorkoutDefaults(partial: Partial<AppSettings['workoutDefaults']>) {
    updateSettings((current) => ({
      ...current,
      workoutDefaults: {
        ...current.workoutDefaults,
        ...partial,
      },
    }));
  }

  function updateTimer(partial: Partial<AppSettings['timer']>) {
    updateSettings((current) => ({
      ...current,
      timer: {
        ...current.timer,
        ...partial,
      },
    }));
  }

  function updateStats(partial: Partial<AppSettings['stats']>) {
    updateSettings((current) => ({
      ...current,
      stats: {
        ...current.stats,
        ...partial,
      },
    }));
  }

  function updateUnits(partial: Partial<AppSettings['units']>) {
    updateSettings((current) => ({
      ...current,
      units: {
        ...current.units,
        ...partial,
      },
    }));
  }

  function updateApp(partial: Partial<AppSettings['app']>) {
    updateSettings((current) => ({
      ...current,
      app: {
        ...current.app,
        ...partial,
      },
    }));
  }

  function updateSafety(partial: Partial<AppSettings['safety']>) {
    updateSettings((current) => ({
      ...current,
      safety: {
        ...current.safety,
        ...partial,
      },
    }));
  }

  function confirmClearHistory() {
    Alert.alert('Clear workout history?', 'This removes saved workouts from this device only.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear history',
        style: 'destructive',
        onPress: async () => {
          await clearWorkoutHistory();
          Alert.alert('History cleared', 'Workout history and statistics are now empty.');
        },
      },
    ]);
  }

  function confirmResetSettings() {
    Alert.alert('Reset settings?', 'This restores default settings without deleting history.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset settings',
        style: 'destructive',
        onPress: async () => {
          await resetSettings();
          Alert.alert('Settings reset', 'Default settings have been restored.');
        },
      },
    ]);
  }

  function confirmResetProfile() {
    Alert.alert(
      'Reset profile?',
      'This clears personalization answers on this device. Onboarding will appear again next launch.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Profile',
          style: 'destructive',
          onPress: async () => {
            const nextProfile = await resetUserProfile();
            setProfile(nextProfile);
            Alert.alert('Profile reset', 'Personalization has been reset.');
          },
        },
      ],
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.content}>
            <View style={styles.header}>
              <ThemedText type="subtitle">Settings</ThemedText>
              {isLoading ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Loading settings...
                </ThemedText>
              ) : null}
            </View>

            <SettingsSection title="Profile & Personalization">
              {profile ? (
                <>
                  <View style={styles.segmentedRow}>
                    <ThemedText type="smallBold">Display name</ThemedText>
                    <TextInput
                      accessibilityLabel="Display name"
                      maxLength={32}
                      onBlur={() => saveProfile({ displayName: profile.displayName })}
                      onChangeText={(displayName) =>
                        setProfile((current) => (current ? { ...current, displayName } : current))
                      }
                      placeholder="Optional"
                      placeholderTextColor="#6B7280"
                      style={styles.input}
                      value={profile.displayName ?? ''}
                    />
                  </View>
                  <SegmentedRow<FitnessGoal>
                    label="Main goal"
                    options={goalOptions.map((value) => ({ label: goalLabels[value], value }))}
                    onChange={(primaryGoal) => saveProfile({ primaryGoal })}
                    value={profile.primaryGoal}
                  />
                  <SegmentedRow<ExperienceLevel>
                    label="Experience"
                    options={experienceOptions.map((value) => ({
                      label: experienceLabels[value],
                      value,
                    }))}
                    onChange={(experienceLevel) => saveProfile({ experienceLevel })}
                    value={profile.experienceLevel}
                  />
                  <SegmentedRow<TrainingLocation>
                    label="Training location"
                    options={locationOptions.map((value) => ({ label: locationLabels[value], value }))}
                    onChange={(trainingLocation) => saveProfile({ trainingLocation })}
                    value={profile.trainingLocation}
                  />
                  <StepperRow
                    label="Workout days/week"
                    maxValue={7}
                    minValue={1}
                    onChange={(preferredWorkoutDaysPerWeek) =>
                      saveProfile({ preferredWorkoutDaysPerWeek })
                    }
                    value={profile.preferredWorkoutDaysPerWeek}
                  />
                  <SegmentedRow<number>
                    label="Workout duration"
                    options={[15, 20, 30, 45, 60].map((value) => ({
                      label: `${value} min`,
                      value,
                    }))}
                    onChange={(preferredWorkoutDurationMinutes) =>
                      saveProfile({ preferredWorkoutDurationMinutes })
                    }
                    value={profile.preferredWorkoutDurationMinutes}
                  />
                  <MultiSelectRow<EquipmentPreference>
                    label="Equipment"
                    labelMap={equipmentLabels}
                    onChange={(availableEquipment) => saveProfile({ availableEquipment })}
                    options={equipmentOptions}
                    selectedValues={profile.availableEquipment}
                    exclusiveValue="none"
                  />
                  <MultiSelectRow<FocusArea>
                    label="Focus areas"
                    labelMap={focusLabels}
                    onChange={(focusAreas) => saveProfile({ focusAreas })}
                    options={focusOptions}
                    selectedValues={profile.focusAreas}
                  />
                  <MultiSelectRow<TrainingStyle>
                    label="Training style"
                    labelMap={styleLabels}
                    onChange={(preferredTrainingStyle) => saveProfile({ preferredTrainingStyle })}
                    options={styleOptions}
                    selectedValues={profile.preferredTrainingStyle}
                  />
                  <MultiSelectRow<LimitationOption>
                    label="Limitations"
                    labelMap={limitationLabels}
                    onChange={(limitations) => saveProfile({ limitations })}
                    options={limitationOptions}
                    selectedValues={profile.limitations}
                    exclusiveValue="none"
                  />
                </>
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  Loading profile...
                </ThemedText>
              )}
            </SettingsSection>

            <SettingsSection title="Workout Defaults">
              <SegmentedRow<WeightUnit>
                label="Weight unit"
                options={[
                  { label: 'kg', value: 'kg' },
                  { label: 'lb', value: 'lb' },
                ]}
                onChange={(value) => updateUnits({ weightUnit: value })}
                value={settings.units.weightUnit}
              />
              <SegmentedRow<DistanceUnit>
                label="Distance unit"
                options={[
                  { label: 'km', value: 'km' },
                  { label: 'mi', value: 'mi' },
                ]}
                onChange={(value) => updateUnits({ distanceUnit: value })}
                value={settings.units.distanceUnit}
              />
              <StepperRow
                label="Default sets"
                minValue={1}
                onChange={(value) => updateWorkoutDefaults({ defaultSets: value })}
                value={settings.workoutDefaults.defaultSets}
              />
              <StepperRow
                label="Default reps"
                minValue={1}
                onChange={(value) => updateWorkoutDefaults({ defaultReps: value })}
                value={settings.workoutDefaults.defaultReps}
              />
              <StepperRow
                label="Default rest"
                minValue={0}
                onChange={(value) => updateWorkoutDefaults({ defaultRestSeconds: value })}
                step={15}
                value={settings.workoutDefaults.defaultRestSeconds}
                valueText={formatDuration(settings.workoutDefaults.defaultRestSeconds)}
              />
              <SwitchRow
                description="Show optional weight inputs during workouts."
                label="Weight tracking"
                onValueChange={(value) => updateApp({ enableWeightTracking: value })}
                value={settings.app.enableWeightTracking}
              />
              <SwitchRow
                description="Show optional effort inputs for each set."
                label="Effort tracking"
                onValueChange={(value) => updateApp({ enableRpeTracking: value })}
                value={settings.app.enableRpeTracking}
              />
              <SwitchRow
                label="Workout tips"
                onValueChange={(value) => updateApp({ showWorkoutTips: value })}
                value={settings.app.showWorkoutTips}
              />
            </SettingsSection>

            <SettingsSection title="Timers">
              <SwitchRow
                description="Start rest automatically after checking off a set."
                label="Auto-start rest timer"
                onValueChange={(value) => updateTimer({ autoStartRestTimer: value })}
                value={settings.timer.autoStartRestTimer}
              />
              <SwitchRow
                description="Use device vibration when rest reaches zero."
                label="Vibrate on rest complete"
                onValueChange={(value) => updateTimer({ vibrateOnRestComplete: value })}
                value={settings.timer.vibrateOnRestComplete}
              />
              <SwitchRow
                description="Pause briefly before the workout timer starts."
                label="Countdown before workout"
                onValueChange={(value) => updateTimer({ showCountdownBeforeWorkout: value })}
                value={settings.timer.showCountdownBeforeWorkout}
              />
              <StepperRow
                label="Countdown seconds"
                maxValue={10}
                minValue={1}
                onChange={(value) => updateTimer({ countdownSeconds: value })}
                value={settings.timer.countdownSeconds}
              />
              <SwitchRow
                label="Confirm before reset"
                onValueChange={(value) => updateTimer({ confirmBeforeResetWorkout: value })}
                value={settings.timer.confirmBeforeResetWorkout}
              />
              <SwitchRow
                label="Confirm before cancel"
                onValueChange={(value) => updateTimer({ confirmBeforeCancelWorkout: value })}
                value={settings.timer.confirmBeforeCancelWorkout}
              />
            </SettingsSection>

            <SettingsSection title="Exercise Media">
              <SwitchRow
                description="Show exercise GIFs in detail screens. Turn off to use thumbnails only."
                label="Show exercise animations"
                onValueChange={(value) => updateApp({ showExerciseAnimations: value })}
                value={settings.app.showExerciseAnimations}
              />
            </SettingsSection>

            <SettingsSection title="Statistics">
              <SegmentedRow<StatsMetric>
                label="Default metric"
                options={[
                  { label: 'Reps', value: 'reps' },
                  { label: 'Sets', value: 'sets' },
                ]}
                onChange={(value) => updateStats({ defaultStatsMetric: value })}
                value={settings.stats.defaultStatsMetric}
              />
              <SegmentedRow<number>
                label="Chart session limit"
                options={[
                  { label: '5', value: 5 },
                  { label: '10', value: 10 },
                  { label: '20', value: 20 },
                ]}
                onChange={(value) => updateStats({ chartSessionLimit: value })}
                value={settings.stats.chartSessionLimit}
              />
              <SegmentedRow<WeekStart>
                label="Week starts on"
                options={[
                  { label: 'Monday', value: 'monday' },
                  { label: 'Sunday', value: 'sunday' },
                ]}
                onChange={(value) => updateStats({ weekStartsOn: value })}
                value={settings.stats.weekStartsOn}
              />
              <SwitchRow
                description="Show conservative next-time suggestions from saved workouts."
                label="Progress suggestions"
                onValueChange={(value) => updateApp({ showProgressiveOverloadSuggestions: value })}
                value={settings.app.showProgressiveOverloadSuggestions}
              />
            </SettingsSection>

            <SettingsSection title="Data/About">
              <ThemedText type="small" themeColor="textSecondary">
                Your workout data is stored locally on this device for now.
              </ThemedText>
              <SwitchRow
                description="Show a short safety reminder before training."
                label="Show safety reminder"
                onValueChange={(value) => updateSafety({ showSafetyReminder: value })}
                value={settings.safety.showSafetyReminder}
              />
              <SwitchRow
                label="Completion celebration"
                onValueChange={(value) => updateApp({ showCompletionCelebration: value })}
                value={settings.app.showCompletionCelebration}
              />
              <SwitchRow
                description="Show a compact card when achievements unlock."
                label="Achievement celebrations"
                onValueChange={(value) => updateApp({ showAchievementCelebrations: value })}
                value={settings.app.showAchievementCelebrations}
              />
              <InfoRow label="App" value="Beyond Limit" />
              <InfoRow label="Version" value="MVP" />
              <InfoRow label="Data mode" value="Local-only" />
              <InfoRow label="Dataset" value="hasaneyldrm/exercises-dataset" />
              <ThemedText type="small" themeColor="textSecondary">
                A customizable workout tracker for templates, custom workouts, history, and progress.
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Exercise metadata and remote media URLs come from an educational/non-commercial
                dataset. Exercise media is loaded remotely; media belongs to its respective
                copyright holders.
              </ThemedText>
              <View style={styles.dangerZone}>
                <DangerButton label="Reset Profile" onPress={confirmResetProfile} />
                <DangerButton label="Clear Workout History" onPress={confirmClearHistory} />
                <SecondaryButton label="Reset Settings" onPress={confirmResetSettings} />
              </View>
            </SettingsSection>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

type SettingsSectionProps = {
  children: ReactNode;
  title: string;
};

function SettingsSection({ children, title }: SettingsSectionProps) {
  return (
    <ThemedView type="backgroundElement" style={styles.sectionCard}>
      <ThemedText type="smallBold" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      {children}
    </ThemedView>
  );
}

type SwitchRowProps = {
  description?: string;
  label: string;
  onValueChange: (value: boolean) => void;
  value: boolean;
};

function SwitchRow({ description, label, onValueChange, value }: SwitchRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <ThemedText type="smallBold">{label}</ThemedText>
        {description ? (
          <ThemedText type="small" themeColor="textSecondary">
            {description}
          </ThemedText>
        ) : null}
      </View>
      <Switch onValueChange={onValueChange} value={value} />
    </View>
  );
}

type StepperRowProps = {
  label: string;
  maxValue?: number;
  minValue: number;
  onChange: (value: number) => void;
  step?: number;
  value: number;
  valueText?: string;
};

function StepperRow({
  label,
  maxValue = 999,
  minValue,
  onChange,
  step = 1,
  value,
  valueText,
}: StepperRowProps) {
  function updateValue(nextValue: number) {
    onChange(Math.min(maxValue, Math.max(minValue, nextValue)));
  }

  return (
    <View style={styles.row}>
      <ThemedText type="smallBold" style={styles.rowText}>
        {label}
      </ThemedText>
      <View style={styles.stepper}>
        <StepperButton label="-" onPress={() => updateValue(value - step)} />
        <ThemedText type="smallBold" style={styles.stepperValue}>
          {valueText ?? String(value)}
        </ThemedText>
        <StepperButton label="+" onPress={() => updateValue(value + step)} />
      </View>
    </View>
  );
}

function StepperButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label === '+' ? 'Increase value' : 'Decrease value'}
      onPress={onPress}
      style={({ pressed }) => [styles.stepperButton, pressed && styles.pressed]}>
      <ThemedText type="smallBold">{label}</ThemedText>
    </Pressable>
  );
}

type SegmentedRowProps<T extends string | number> = {
  label: string;
  onChange: (value: T) => void;
  options: { label: string; value: T }[];
  value: T;
};

function SegmentedRow<T extends string | number>({
  label,
  onChange,
  options,
  value,
}: SegmentedRowProps<T>) {
  return (
    <View style={styles.segmentedRow}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={styles.segmentedControl}>
        {options.map((option) => {
          const active = option.value === value;

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={option.label}
              key={String(option.value)}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.segmentButton,
                active && styles.segmentButtonActive,
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold" style={active ? styles.segmentButtonTextActive : undefined}>
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

type MultiSelectRowProps<T extends string> = {
  exclusiveValue?: T;
  label: string;
  labelMap: Record<T, string>;
  onChange: (values: T[]) => void;
  options: T[];
  selectedValues: T[];
};

function MultiSelectRow<T extends string>({
  exclusiveValue,
  label,
  labelMap,
  onChange,
  options,
  selectedValues,
}: MultiSelectRowProps<T>) {
  function toggleValue(value: T) {
    if (exclusiveValue && value === exclusiveValue) {
      onChange([exclusiveValue]);
      return;
    }

    const withoutExclusive = exclusiveValue
      ? selectedValues.filter((item) => item !== exclusiveValue)
      : selectedValues;

    if (withoutExclusive.includes(value)) {
      const nextValues = withoutExclusive.filter((item) => item !== value);
      onChange(nextValues.length > 0 ? nextValues : exclusiveValue ? [exclusiveValue] : selectedValues);
      return;
    }

    onChange([...withoutExclusive, value]);
  }

  return (
    <View style={styles.segmentedRow}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={styles.segmentedControl}>
        {options.map((option) => {
          const active = selectedValues.includes(option);

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={labelMap[option]}
              accessibilityState={{ selected: active }}
              key={option}
              onPress={() => toggleValue(option)}
              style={({ pressed }) => [
                styles.segmentButton,
                active && styles.segmentButtonActive,
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold" style={active ? styles.segmentButtonTextActive : undefined}>
                {active ? `✓ ${labelMap[option]}` : labelMap[option]}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
};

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

function DangerButton({ label, onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.dangerButton, pressed && styles.pressed]}>
      <ThemedText type="smallBold" style={styles.dangerButtonText}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold">{value}</ThemedText>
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
  sectionCard: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  sectionTitle: {
    textTransform: 'uppercase',
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  rowText: {
    flex: 1,
    gap: Spacing.one,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  stepperButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    minWidth: 56,
    textAlign: 'center',
  },
  segmentedRow: {
    gap: Spacing.two,
  },
  segmentedControl: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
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
  segmentButton: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  segmentButtonActive: {
    borderColor: '#1D4ED8',
    backgroundColor: '#1D4ED8',
  },
  segmentButtonTextActive: {
    color: '#FFFFFF',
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
  infoRow: {
    gap: Spacing.one,
  },
  dangerZone: {
    borderTopWidth: 1,
    borderTopColor: '#9CA3AF',
    paddingTop: Spacing.three,
    gap: Spacing.two,
  },
  pressed: {
    opacity: 0.76,
  },
});
