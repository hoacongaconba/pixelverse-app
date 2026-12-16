'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface UserPreferenceState {
  theme: string;
  crtFilter: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  controlLayout: string;
  activeAvatarSpriteId: string | null;
  activeShipSpriteId: string | null;
  activeHeroSpriteId: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: string;
  isDemo: boolean;
  preference?: UserPreferenceState | null;
}

export interface EquippedSprites {
  avatar: { id: string; size: number; pixels: string[] } | null;
  ship: { id: string; size: number; pixels: string[] } | null;
  hero: { id: string; size: number; pixels: string[] } | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  equipped: EquippedSprites;
  loading: boolean;
  refreshUser: () => Promise<void>;
  loginDemo: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const EMPTY_EQUIPPED: EquippedSprites = { avatar: null, ship: null, hero: null };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [equipped, setEquipped] = useState<EquippedSprites>(EMPTY_EQUIPPED);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) {
        setUser(null);
        setEquipped(EMPTY_EQUIPPED);
        return;
      }
      const data = (await res.json()) as { user: AuthUser | null };
      setUser(data.user);
      if (data.user) {
        const statsRes = await fetch('/api/account/stats', { cache: 'no-store' });
        if (statsRes.ok) {
          const stats = (await statsRes.json()) as { equipped?: EquippedSprites };
          setEquipped(stats.equipped ?? EMPTY_EQUIPPED);
        }
      } else {
        setEquipped(EMPTY_EQUIPPED);
      }
    } catch {
      setUser(null);
      setEquipped(EMPTY_EQUIPPED);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const loginDemo = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      if (!res.ok) return false;
      await refreshUser();
      return true;
    } catch {
      return false;
    }
  }, [refreshUser]);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setEquipped(EMPTY_EQUIPPED);
  }, []);

  const value = useMemo(
    () => ({ user, equipped, loading, refreshUser, loginDemo, logout }),
    [user, equipped, loading, refreshUser, loginDemo, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
