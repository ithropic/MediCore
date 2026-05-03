import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";

const USER_KEY = "pulse.user.v1";

export type UserProfile = {
  name: string;
  email: string;
  condition: string;
  createdAt: string;
};

type UserCtx = {
  user: UserProfile | null;
  isOnboarded: boolean;
  setUser: (profile: UserProfile) => void;
  updateUser: (partial: Partial<UserProfile>) => void;
  clearUser: () => void;
};

const UserContext = createContext<UserCtx | null>(null);

function loadUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      // Migrate from old "userName" key if it exists
      const legacyName = localStorage.getItem("userName");
      if (legacyName) {
        const migrated: UserProfile = {
          name: legacyName,
          email: "",
          condition: "",
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem(USER_KEY, JSON.stringify(migrated));
        localStorage.removeItem("userName");
        return migrated;
      }
      return null;
    }
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUserState] = useState<UserProfile | null>(() => loadUser());

  // Persist on every change
  useEffect(() => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      // Keep the legacy key in sync so nothing breaks
      localStorage.setItem("userName", user.name);
    } else {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem("userName");
    }
  }, [user]);

  const setUser = useCallback((profile: UserProfile) => {
    setUserState(profile);
  }, []);

  const updateUser = useCallback((partial: Partial<UserProfile>) => {
    setUserState((prev) => (prev ? { ...prev, ...partial } : null));
  }, []);

  const clearUser = useCallback(() => {
    setUserState(null);
  }, []);

  const value: UserCtx = {
    user,
    isOnboarded: !!user,
    setUser,
    updateUser,
    clearUser,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export const useUser = () => {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within UserProvider");
  return ctx;
};
