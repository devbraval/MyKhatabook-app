import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Platform } from 'react-native';

import { getDatabase } from '@/db/database';
import {
  AppLanguage,
  TRANSLATIONS,
  translate,
  TranslationDictionary,
  TranslationKey,
} from '@/i18n/translations';

const STORAGE_KEY = 'mykhata_language';

function isValidLanguage(val: unknown): val is AppLanguage {
  return val === 'en' || val === 'gu' || val === 'hi';
}

let activeLanguageRef: AppLanguage = 'en';

export function getActiveLanguage(): AppLanguage {
  return activeLanguageRef;
}

function readWebStoredLanguage(): AppLanguage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isValidLanguage(saved)) {
        return saved;
      }
    }
  } catch {
    // Ignore storage access failures in restricted environments.
  }
  return 'en';
}

function writeWebStoredLanguage(lang: AppLanguage): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, lang);
    }
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  } catch {
    // Ignore storage access failures.
  }
}

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => Promise<void>;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  dict: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    const initial = readWebStoredLanguage();
    activeLanguageRef = initial;
    return initial;
  });

  useEffect(() => {
    activeLanguageRef = language;
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  useEffect(() => {
    let active = true;
    async function hydrateLanguage() {
      try {
        const db = await getDatabase();
        const row = await db.getFirstAsync<{ value: string }>(
          'SELECT value FROM app_preferences WHERE key = ? LIMIT 1',
          [STORAGE_KEY]
        );
        if (active && row && isValidLanguage(row.value)) {
          activeLanguageRef = row.value;
          setLanguageState(row.value);
          writeWebStoredLanguage(row.value);
        }
      } catch {
        // Default language 'en' remains active if DB is unavailable.
      }
    }
    hydrateLanguage();
    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback(async (next: AppLanguage) => {
    activeLanguageRef = next;
    setLanguageState(next);
    writeWebStoredLanguage(next);
    try {
      const db = await getDatabase();
      const now = new Date().toISOString();
      await db.runAsync(
        `INSERT INTO app_preferences (key, value, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [STORAGE_KEY, next, now]
      );
    } catch {
      // UI state and web storage already reflect the selected language.
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(language, key, params),
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        dict: TRANSLATIONS[language] ?? TRANSLATIONS.en,
      }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
