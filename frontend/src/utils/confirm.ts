import { Alert, Platform } from 'react-native';

import { getActiveLanguage } from '@/context/LanguageContext';
import { TRANSLATIONS } from '@/i18n/translations';

export function confirmAction(
  title: string,
  message: string,
  onConfirm: () => void | Promise<void>,
  labels?: { cancel?: string; confirm?: string }
): void {
  if (Platform.OS === 'web') {
    const confirmed =
      typeof window !== 'undefined' && typeof window.confirm === 'function'
        ? window.confirm(`${title}\n\n${message}`)
        : true;
    if (confirmed) {
      void onConfirm();
    }
    return;
  }

  const dict = TRANSLATIONS[getActiveLanguage()] ?? TRANSLATIONS.en;
  Alert.alert(title, message, [
    { text: labels?.cancel ?? dict.cancel, style: 'cancel' },
    {
      text: labels?.confirm ?? dict.delete,
      style: 'destructive',
      onPress: () => {
        void onConfirm();
      },
    },
  ]);
}
