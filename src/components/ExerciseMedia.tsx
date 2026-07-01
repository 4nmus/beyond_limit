import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ExerciseMediaProps = {
  accessibilityLabel: string;
  animationUrl?: string;
  mode: 'thumbnail' | 'animation';
  thumbnailUrl?: string;
};

export function ExerciseMedia({
  accessibilityLabel,
  animationUrl,
  mode,
  thumbnailUrl,
}: ExerciseMediaProps) {
  const theme = useTheme();
  const [isLoading, setIsLoading] = useState(false);
  const [didFail, setDidFail] = useState(false);
  const sourceUrl = mode === 'animation' ? animationUrl || thumbnailUrl : thumbnailUrl;
  const fallbackUrl = thumbnailUrl && thumbnailUrl !== sourceUrl ? thumbnailUrl : undefined;
  const source = useMemo(() => (sourceUrl ? { uri: sourceUrl } : undefined), [sourceUrl]);
  const fallbackSource = useMemo(() => (fallbackUrl ? { uri: fallbackUrl } : undefined), [fallbackUrl]);

  if (!sourceUrl) {
    return (
      <View style={[styles.media, styles.emptyMedia, { backgroundColor: theme.backgroundSelected }]}>
        <ThemedText type="small" themeColor="textSecondary">
          No media available
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={[styles.media, { backgroundColor: theme.backgroundSelected }]}>
      {didFail && fallbackSource ? (
        <Image
          accessibilityLabel={`${accessibilityLabel} thumbnail`}
          cachePolicy="disk"
          contentFit="cover"
          source={fallbackSource}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Image
          accessibilityLabel={accessibilityLabel}
          cachePolicy="disk"
          contentFit="cover"
          onError={() => {
            setDidFail(true);
            setIsLoading(false);
          }}
          onLoadEnd={() => setIsLoading(false)}
          onLoadStart={() => {
            setDidFail(false);
            setIsLoading(true);
          }}
          placeholder={fallbackSource}
          source={source}
          style={StyleSheet.absoluteFill}
        />
      )}
      {isLoading ? (
        <View style={[styles.loadingOverlay, styles.loadingOverlayThemed]}>
          <ActivityIndicator />
        </View>
      ) : null}
      {didFail && !fallbackSource ? (
        <View style={[styles.loadingOverlay, styles.emptyMedia, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="small" themeColor="textSecondary">
            Media unavailable
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  media: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  emptyMedia: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.three,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingOverlayThemed: {
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
});
