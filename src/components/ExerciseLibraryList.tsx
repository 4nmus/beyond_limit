import { ReactElement, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ExerciseMedia } from '@/components/ExerciseMedia';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { ExerciseDefinition, exerciseLibrary } from '@/data/exercises';
import { useTheme } from '@/hooks/use-theme';
import { UserProfile } from '@/types/userProfile';
import { limitationLabels } from '@/utils/profileLabels';

type ExerciseLibraryListProps = {
  footer?: ReactElement;
  onAddExercise?: (exercise: ExerciseDefinition) => void;
  onOpenExercise: (exercise: ExerciseDefinition) => void;
  profile?: UserProfile | null;
  selectedExerciseIds?: Set<string>;
  showAddButtons?: boolean;
};

export function ExerciseLibraryList({
  footer,
  onAddExercise,
  onOpenExercise,
  profile,
  selectedExerciseIds,
  showAddButtons = false,
}: ExerciseLibraryListProps) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const timeoutId = setTimeout(() => setDebouncedQuery(query.trim().toLowerCase()), 180);

    return () => clearTimeout(timeoutId);
  }, [query]);

  const filteredExercises = useMemo(
    () =>
      prioritizeExercises(
        exerciseLibrary.filter(
        (exercise) =>
          debouncedQuery.length === 0 || exercise.name.toLowerCase().includes(debouncedQuery),
      ),
        profile,
      ),
    [debouncedQuery, profile],
  );

  return (
    <FlatList
      contentContainerStyle={styles.listContent}
      data={filteredExercises}
      initialNumToRender={12}
      keyExtractor={(item) => item.id}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={
        <ThemedView type="backgroundElement" style={styles.emptyCard}>
          <ThemedText type="small" themeColor="textSecondary">
            No exercises found. Try a different name.
          </ThemedText>
        </ThemedView>
      }
      ListFooterComponent={footer}
      ListHeaderComponent={
        <View style={styles.header}>
          <TextInput
            accessibilityLabel="Search exercises"
            maxLength={60}
            onChangeText={setQuery}
            placeholder="Search exercise name"
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.searchInput,
              {
                backgroundColor: theme.backgroundElement,
                borderColor: theme.backgroundSelected,
                color: theme.text,
              },
            ]}
            value={query}
          />
        </View>
      }
      maxToRenderPerBatch={12}
      renderItem={({ item }) => (
        <ExerciseListCard
          exercise={item}
          isSelected={selectedExerciseIds?.has(item.id) ?? false}
          onAddExercise={onAddExercise}
          onOpenExercise={onOpenExercise}
          profile={profile}
          showAddButton={showAddButtons}
        />
      )}
      removeClippedSubviews
      windowSize={9}
    />
  );
}

type ExerciseListCardProps = {
  exercise: ExerciseDefinition;
  isSelected: boolean;
  onAddExercise?: (exercise: ExerciseDefinition) => void;
  onOpenExercise: (exercise: ExerciseDefinition) => void;
  profile?: UserProfile | null;
  showAddButton: boolean;
};

function ExerciseListCard({
  exercise,
  isSelected,
  onAddExercise,
  onOpenExercise,
  profile,
  showAddButton,
}: ExerciseListCardProps) {
  const theme = useTheme();
  const cardStyle = [
    styles.card,
    {
      backgroundColor: theme.backgroundElement,
      borderColor: isSelected ? '#3c87f7' : theme.backgroundSelected,
    },
    isSelected && styles.cardSelected,
  ];

  const cardContent = (
    <>
      <View style={styles.mediaFrame}>
        <ExerciseMedia
          accessibilityLabel={`${exercise.name} animation`}
          animationUrl={exercise.animationUrl}
          mode="animation"
          thumbnailUrl={exercise.thumbnailUrl}
        />
      </View>
      <View style={styles.cardText}>
        <ThemedText type="smallBold" numberOfLines={2}>
          {exercise.name}
        </ThemedText>
        <ExerciseProfileLabels exercise={exercise} profile={profile} />
      </View>
      {showAddButton ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${exercise.name}`}
          accessibilityState={{ disabled: isSelected, selected: isSelected }}
          disabled={isSelected}
          onPress={() => onAddExercise?.(exercise)}
          style={({ pressed }) => [
            styles.addButton,
            isSelected && styles.addButtonDisabled,
            pressed && !isSelected && styles.pressed,
          ]}>
          <ThemedText type="smallBold" style={isSelected ? undefined : styles.addButtonText}>
            {isSelected ? 'Added' : 'Add'}
          </ThemedText>
        </Pressable>
      ) : null}
    </>
  );

  if (showAddButton) {
    return <View style={cardStyle}>{cardContent}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View ${exercise.name}`}
      onPress={() => onOpenExercise(exercise)}
      style={({ pressed }) => [cardStyle, pressed && styles.pressed]}>
      {cardContent}
    </Pressable>
  );
}

function ExerciseProfileLabels({
  exercise,
  profile,
}: {
  exercise: ExerciseDefinition;
  profile?: UserProfile | null;
}) {
  if (!profile) {
    return null;
  }

  const labels: string[] = [];
  const equipment = exercise.equipment.toLowerCase();
  const name = exercise.name.toLowerCase();
  const searchableText = `${name} ${exercise.bodyPart} ${exercise.target} ${exercise.muscleGroup} ${exercise.secondaryMuscles.join(' ')}`.toLowerCase();

  if (profile.availableEquipment.includes('none') && equipment.includes('body weight')) {
    labels.push('No equipment');
  }

  if (profile.availableEquipment.includes('pull_up_bar') && name.includes('pull')) {
    labels.push('Pull-up bar');
  }

  const cautionLabels = profile.limitations
    .filter((limitation) => limitation !== 'none')
    .filter((limitation) => searchableText.includes(limitation.replace('_', ' ')))
    .map((limitation) => `${limitationLabels[limitation]} caution`);

  labels.push(...cautionLabels);

  if (labels.length === 0) {
    return null;
  }

  return (
    <View style={styles.labelRow}>
      {Array.from(new Set(labels))
        .slice(0, 2)
        .map((label) => (
          <View key={label} style={styles.labelPill}>
            <ThemedText type="smallBold" style={styles.labelText}>
              {label}
            </ThemedText>
          </View>
        ))}
    </View>
  );
}

function prioritizeExercises(exercises: ExerciseDefinition[], profile?: UserProfile | null) {
  if (!profile) {
    return exercises;
  }

  return [...exercises].sort((first, second) => {
    const firstScore = getExerciseProfileScore(first, profile);
    const secondScore = getExerciseProfileScore(second, profile);
    return secondScore - firstScore || first.name.localeCompare(second.name);
  });
}

function getExerciseProfileScore(exercise: ExerciseDefinition, profile: UserProfile) {
  let score = 0;
  const equipment = exercise.equipment.toLowerCase();
  const name = exercise.name.toLowerCase();

  if (profile.availableEquipment.includes('none') && equipment.includes('body weight')) {
    score += 8;
  }

  if (profile.availableEquipment.includes('pull_up_bar') && name.includes('pull')) {
    score += 6;
  }

  if (profile.focusAreas.includes('core') && exercise.bodyPart.toLowerCase().includes('waist')) {
    score += 5;
  }

  if (profile.focusAreas.includes('upper_body') && ['chest', 'back', 'upper arms'].includes(exercise.bodyPart)) {
    score += 4;
  }

  return score;
}

const styles = StyleSheet.create({
  listContent: {
    gap: Spacing.three,
    paddingBottom: Spacing.four,
  },
  header: {
    gap: Spacing.three,
  },
  searchInput: {
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  card: {
    minHeight: 128,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  cardSelected: {
    borderWidth: 2,
  },
  mediaFrame: {
    width: 96,
  },
  cardText: {
    flex: 1,
    gap: Spacing.one,
  },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
  },
  labelPill: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  labelText: {
    fontSize: 12,
    lineHeight: 16,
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
  addButtonDisabled: {
    borderColor: '#9CA3AF',
  },
  addButtonText: {
    color: '#1D4ED8',
  },
  emptyCard: {
    borderRadius: 8,
    padding: Spacing.three,
  },
  pressed: {
    opacity: 0.76,
  },
});
