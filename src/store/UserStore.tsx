import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";

const USER_KEY = "pulse.user.v1";
const SETTINGS_KEY = "medicore.settings.v1";

export type UserGoals = {
  steps: number;
  sleepHours: number;
  waterGlasses: number;
};

export type UserProfile = {
  name: string;
  email: string;
  condition: string;
  age?: string;
  bloodType?: string;
  allergies?: string;
  emergencyContact?: string;
  goals?: UserGoals;
  createdAt: string;
};

export type AppSettings = {
  units: "metric" | "imperial";
  notificationsEnabled: boolean;
  reminderLeadMinutes: number;
  lowStockThreshold: number;
  highContrast: boolean;
  desktopFrameMode: boolean;
};

export const DEFAULT_GOALS: UserGoals = {
  steps: 8000,
  sleepHours: 8,
  waterGlasses: 8,
};

export const DEFAULT_SETTINGS: AppSettings = {
  units: "metric",
  notificationsEnabled: true,
  reminderLeadMinutes: 10,
  lowStockThreshold: 14,
  highContrast: false,
  desktopFrameMode: false,
};

type UserCtx = {
  user: UserProfile | null;
  settings: AppSettings;
  isOnboarded: boolean;
  setUser: (profile: UserProfile) => void;
  updateUser: (partial: Partial<UserProfile>) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  clearUser: () => void;
};

const UserContext = createContext<UserCtx | null>(null);

function loadUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      const legacyName = localStorage.getItem("userName");
      if (legacyName) {
        const migrated: UserProfile = {
          name: legacyName,
          email: "",
          condition: "",
          goals: DEFAULT_GOALS,
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem(USER_KEY, JSON.stringify(migrated));
        localStorage.removeItem("userName");
        return migrated;
      }
      return null;
    }
    const parsed = JSON.parse(raw) as UserProfile;
    return {
      ...parsed,
      goals: { ...DEFAULT_GOALS, ...(parsed.goals ?? {}) },
    };
  } catch {
    return null;
  }
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUserState] = useState<UserProfile | null>(() => loadUser());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  useEffect(() => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      localStorage.setItem("userName", user.name);
    } else {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem("userName");
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    document.documentElement.classList.toggle("high-contrast", settings.highContrast);
  }, [settings]);

  const setUser = useCallback((profile: UserProfile) => {
    setUserState({
      ...profile,
      goals: { ...DEFAULT_GOALS, ...(profile.goals ?? {}) },
    });
  }, []);

  const updateUser = useCallback((partial: Partial<UserProfile>) => {
    setUserState((prev) =>
      prev
        ? {
            ...prev,
            ...partial,
            goals: partial.goals ? { ...DEFAULT_GOALS, ...prev.goals, ...partial.goals } : prev.goals,
          }
        : null
    );
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const clearUser = useCallback(() => {
    setUserState(null);
  }, []);

  const value: UserCtx = {
    user,
    settings,
    isOnboarded: !!user,
    setUser,
    updateUser,
    updateSettings,
    clearUser,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export const useUser = () => {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within UserProvider");
  return ctx;
};
