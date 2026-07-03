import { type Href, DarkTheme, DefaultTheme, Stack, ThemeProvider, router, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { hasCompletedOnboarding } from '@/storage/userProfileStorage';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const pathname = usePathname();

  useEffect(() => {
    let isMounted = true;

    hasCompletedOnboarding().then((completed) => {
      if (!isMounted) {
        return;
      }

      if (!completed && pathname !== '/onboarding') {
        router.replace('/onboarding' as Href);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [pathname]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerBackTitle: 'Back',
        }}>
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ title: 'Beyond Limit' }} />
        <Stack.Screen name="templates/[templateId]" options={{ title: 'Workout Template' }} />
        <Stack.Screen name="builder" options={{ title: 'Create Workout' }} />
        <Stack.Screen name="explore" options={{ title: 'Exercise Library' }} />
        <Stack.Screen name="history" options={{ title: 'History' }} />
        <Stack.Screen name="statistics" options={{ title: 'Statistics' }} />
        <Stack.Screen name="achievements" options={{ title: 'Achievements' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="workout/[templateId]" options={{ title: 'Active Workout' }} />
        <Stack.Screen name="summary" options={{ title: 'Workout Summary', headerBackVisible: false }} />
      </Stack>
    </ThemeProvider>
  );
}
