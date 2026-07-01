import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseDetailModal } from '@/components/ExerciseDetailModal';
import { ExerciseLibraryList } from '@/components/ExerciseLibraryList';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { ExerciseDefinition } from '@/data/exercises';
import { useAppSettings } from '@/hooks/use-app-settings';
import { getUserProfile } from '@/storage/userProfileStorage';
import { UserProfile } from '@/types/userProfile';

export default function ExerciseLibraryScreen() {
  const { settings } = useAppSettings();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<ExerciseDefinition | null>(null);

  useEffect(() => {
    getUserProfile().then(setProfile);
  }, []);

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        <View style={styles.content}>
          <View style={styles.header}>
            <ThemedText type="subtitle">Exercise Library</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Browse common exercises. Profile matches appear first when possible.
            </ThemedText>
          </View>
          <ExerciseLibraryList onOpenExercise={setSelectedExercise} profile={profile} />
        </View>
      </SafeAreaView>
      <ExerciseDetailModal
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
        showAnimation={settings.app.showExerciseAnimations}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    alignItems: 'center',
    padding: Spacing.three,
    paddingTop: Spacing.four,
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flex: 1,
    gap: Spacing.three,
  },
  header: {
    gap: Spacing.two,
  },
});
