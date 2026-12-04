import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { authRepo } from '@/db/repositories';
import { loginOrCreateDemoAccount } from '@/db/seedDemoData';
import { UserProfile } from '@/types/khatabook';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  login: (input: { number: string; password: string }) => Promise<UserProfile>;
  loginDemo: () => Promise<UserProfile>;
  register: (input: {
    name: string;
    businessName: string;
    number: string;
    password: string;
  }) => Promise<UserProfile>;
  updateProfile: (updates: {
    name?: string;
    businessName?: string;
  }) => Promise<UserProfile>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const sessionUser = await authRepo.getSessionUser();
        if (active) {
          setUser(sessionUser);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsHydrating(false);
        }
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (input: { number: string; password: string }) => {
      const loggedIn = await authRepo.login(input);
      setUser(loggedIn);
      return loggedIn;
    },
    []
  );

  const loginDemo = useCallback(async () => {
    const demoUser = await loginOrCreateDemoAccount();
    setUser(demoUser);
    return demoUser;
  }, []);

  const register = useCallback(
    async (input: {
      name: string;
      businessName: string;
      number: string;
      password: string;
    }) => {
      const created = await authRepo.register(input);
      setUser(created);
      return created;
    },
    []
  );

  const updateProfile = useCallback(
    async (updates: { name?: string; businessName?: string }) => {
      if (!user) throw new Error('Not authenticated.');
      const updated = await authRepo.updateProfile(user.id, updates);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const refreshProfile = useCallback(async () => {
    const sessionUser = await authRepo.getSessionUser();
    setUser(sessionUser);
  }, []);

  const logout = useCallback(async () => {
    await authRepo.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isHydrating,
        login,
        loginDemo,
        register,
        updateProfile,
        refreshProfile,
        logout,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
