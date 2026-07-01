import { useCallback, useEffect, useState } from 'react';

import {
  defaultAppSettings,
  getAppSettings,
  resetAppSettings,
  saveAppSettings,
} from '@/storage/appSettingsStorage';
import { AppSettings } from '@/types/settings';

export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(defaultAppSettings);
  const [isLoading, setIsLoading] = useState(true);

  const reloadSettings = useCallback(async () => {
    setIsLoading(true);
    setSettings(await getAppSettings());
    setIsLoading(false);
  }, []);

  useEffect(() => {
    reloadSettings();
  }, [reloadSettings]);

  const updateSettings = useCallback(
    async (updater: AppSettings | ((current: AppSettings) => AppSettings)) => {
      setSettings((currentSettings) => {
        const nextSettings =
          typeof updater === 'function' ? updater(currentSettings) : updater;

        saveAppSettings(nextSettings)
          .then(setSettings)
          .catch((error) => console.warn('Unable to save app settings.', error));

        return nextSettings;
      });
    },
    [],
  );

  const resetSettings = useCallback(async () => {
    setSettings(await resetAppSettings());
  }, []);

  return {
    isLoading,
    reloadSettings,
    resetSettings,
    settings,
    updateSettings,
  };
}
