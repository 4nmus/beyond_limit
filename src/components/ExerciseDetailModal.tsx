import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseMedia } from '@/components/ExerciseMedia';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { ExerciseDefinition } from '@/data/exercises';

type ExerciseDetailModalProps = {
  exercise: ExerciseDefinition | null;
  onAddToWorkout?: (exercise: ExerciseDefinition) => void;
  onClose: () => void;
  showAddToWorkout?: boolean;
  showAnimation: boolean;
};

export function ExerciseDetailModal({
  exercise,
  onAddToWorkout,
  onClose,
  showAddToWorkout = false,
  showAnimation,
}: ExerciseDetailModalProps) {
  return (
    <Modal animationType="slide" onRequestClose={onClose} visible={Boolean(exercise)}>
      <ThemedView style={styles.screen}>
        <SafeAreaView edges={['bottom']} style={styles.safeArea}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {exercise ? (
              <View style={styles.content}>
                <View style={styles.header}>
                  <ThemedText type="subtitle">{exercise.name}</ThemedText>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close exercise details"
                    onPress={onClose}
                    style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
                    <ThemedText type="smallBold">Back</ThemedText>
                  </Pressable>
                </View>

                <ExerciseMedia
                  accessibilityLabel={`${exercise.name} exercise ${
                    showAnimation ? 'animation' : 'thumbnail'
                  }`}
                  animationUrl={exercise.animationUrl}
                  mode={showAnimation ? 'animation' : 'thumbnail'}
                  thumbnailUrl={exercise.thumbnailUrl}
                />

                <ThemedView type="backgroundElement" style={styles.card}>
                  <InfoRow label="Body part" value={exercise.bodyPart || exercise.category} />
                  <InfoRow label="Category" value={exercise.category} />
                  <InfoRow label="Equipment" value={exercise.equipment} />
                  <InfoRow label="Target" value={exercise.target} />
                  <InfoRow label="Muscle group" value={exercise.muscleGroup} />
                  <InfoRow
                    label="Secondary muscles"
                    value={
                      exercise.secondaryMuscles.length > 0
                        ? exercise.secondaryMuscles.join(', ')
                        : 'None listed'
                    }
                  />
                </ThemedView>

                <ThemedView type="backgroundElement" style={styles.card}>
                  <ThemedText type="smallBold">Instructions</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {exercise.instructionsEn || 'No instructions available for this exercise.'}
                  </ThemedText>
                </ThemedView>

                <ThemedView type="backgroundElement" style={styles.card}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Use controlled form. Stop if you feel pain, dizziness, or unusual discomfort.
                  </ThemedText>
                </ThemedView>

                {showAddToWorkout && onAddToWorkout ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${exercise.name} to workout`}
                    onPress={() => onAddToWorkout(exercise)}
                    style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
                    <ThemedText type="smallBold" style={styles.primaryButtonText}>
                      Add to workout
                    </ThemedText>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold">{value || 'Not listed'}</ThemedText>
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
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  card: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  closeButton: {
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  infoRow: {
    gap: Spacing.one,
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
  pressed: {
    opacity: 0.76,
  },
});
