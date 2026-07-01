import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getTotalSets, WorkoutTemplate } from '@/data/workoutTemplates';

type WorkoutCardProps = {
  labels?: string[];
  template: WorkoutTemplate;
  onCustomize?: () => void;
  onStart: () => void;
};

export function WorkoutCard({ labels = [], template, onCustomize, onStart }: WorkoutCardProps) {
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.content}>
          <ThemedText type="smallBold">{template.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {template.description}
          </ThemedText>
          {labels.length > 0 ? (
            <View style={styles.labelRow}>
              {labels.map((label) => (
                <View key={label} style={styles.labelPill}>
                  <ThemedText type="smallBold" style={styles.labelText}>
                    {label}
                  </ThemedText>
                </View>
              ))}
            </View>
          ) : null}
        </View>
        <View style={styles.meta}>
          <ThemedText type="smallBold">{getTotalSets(template)} sets</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {template.exercises.length} exercises
          </ThemedText>
        </View>
      </View>
      <View style={styles.actionRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Start ${template.name}`}
          onPress={onStart}
          style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
          <ThemedText type="smallBold" style={styles.primaryButtonText}>
            Start
          </ThemedText>
        </Pressable>
        {onCustomize ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Customize ${template.name}`}
            onPress={onCustomize}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <ThemedText type="smallBold">Customize</ThemedText>
          </Pressable>
        ) : null}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.76,
  },
  card: {
    borderRadius: 8,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  content: {
    flex: 1,
    gap: Spacing.one,
  },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    paddingTop: Spacing.one,
  },
  labelPill: {
    borderRadius: 8,
    backgroundColor: '#1D4ED8',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  labelText: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 16,
  },
  meta: {
    alignItems: 'flex-end',
    gap: Spacing.one,
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  primaryButton: {
    minHeight: 44,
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
    minHeight: 44,
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
});
