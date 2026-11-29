import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { normalizeAvatarFields } from '@/lib/avatar';
import type { AuthState, UserProfile, UserRole } from '@/types/auth';

const AuthContext = createContext<AuthState | null>(null);

function profileFromSupabaseUser(user: User): UserProfile {
  const metadata = user.user_metadata || {};
  const email = user.email || '';
  const emailLower = email.toLowerCase();
  const displayName = metadata.display_name || metadata.name || metadata.full_name || email.split('@')[0] || 'User';
  const bio = (metadata.bio as string) || '';

  const isCreatorAccount = user.id === '3375e2f7-c77a-458d-b6aa-ae2aca636b16' || emailLower === 'ilogchon500@gmail.com';
  const isRezn1rAccount = user.id === '8366e1a3-f9a4-44ca-8425-7af932c4fe66' || emailLower.startsWith('rezn1r');

  const role: UserRole = isCreatorAccount
    ? 'admin'
    : isRezn1rAccount
    ? 'contributor'
    : ((metadata.role as UserRole) || 'user');

  const rawUrl = isCreatorAccount
    ? (metadata.avatar_url || 'https://gthbvhefwctugvmouqrg.supabase.co/storage/v1/object/public/avatars/3375e2f7-c77a-458d-b6aa-ae2aca636b16/avatar-f93617eb-ef2b-404e-9b34-049e1f1949be.webp')
    : metadata.avatar_url;

  const avatar = normalizeAvatarFields({
    avatarUrl: rawUrl,
    avatarStoragePath: metadata.avatar_storage_path,
  });

  const wallStripIds = Array.isArray(metadata.wall_strip_ids) ? metadata.wall_strip_ids : undefined;

  return {
    id: user.id,
    email,
    displayName,
    bio,
    avatarUrl: avatar.avatarUrl,
    avatarStoragePath: avatar.avatarStoragePath,
    role,
    wallStripIds,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

function getLocalProfile(userId: string): { displayName?: string; bio?: string; avatarUrl?: string | null; avatarStoragePath?: string | null; wallStripIds?: string[] } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`pinksnap_user_profile_${userId}`);
    const nameOnly = localStorage.getItem(`pinksnap_user_name_${userId}`);
    const bioOnly = localStorage.getItem(`pinksnap_user_bio_${userId}`);
    const avatarOnly = localStorage.getItem(`pinksnap_user_avatar_${userId}`);
    const isCleared = localStorage.getItem(`pinksnap_avatar_cleared_${userId}`) === 'true';
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      ...parsed,
      ...(nameOnly ? { displayName: nameOnly } : {}),
      ...(bioOnly ? { bio: bioOnly } : {}),
      ...(isCleared ? { avatarUrl: null, avatarStoragePath: null } : (avatarOnly ? { avatarUrl: avatarOnly } : {})),
    };
  } catch {
    return null;
  }
}

function saveLocalProfile(userId: string, data: { displayName?: string; bio?: string; avatarUrl?: string | null; avatarStoragePath?: string | null; wallStripIds?: string[] }) {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalProfile(userId) || {};
    const updated = { ...current, ...data };
    localStorage.setItem(`pinksnap_user_profile_${userId}`, JSON.stringify(updated));
    if (data.displayName) {
      localStorage.setItem(`pinksnap_user_name_${userId}`, data.displayName);
    }
    if (data.bio !== undefined) {
      if (data.bio) {
        localStorage.setItem(`pinksnap_user_bio_${userId}`, data.bio);
      } else {
        localStorage.removeItem(`pinksnap_user_bio_${userId}`);
      }
    }
    if (data.avatarUrl !== undefined) {
      if (data.avatarUrl) {
        localStorage.setItem(`pinksnap_user_avatar_${userId}`, data.avatarUrl);
        localStorage.removeItem(`pinksnap_avatar_cleared_${userId}`);
      } else {
        localStorage.removeItem(`pinksnap_user_avatar_${userId}`);
        localStorage.setItem(`pinksnap_avatar_cleared_${userId}`, 'true');
      }
    }
  } catch {}
}

async function resolveUserProfile(sbUser: User, preferCloud = false): Promise<UserProfile> {
  const localCache = preferCloud ? null : getLocalProfile(sbUser.id);
  const metadata = sbUser.user_metadata || {};
  const email = sbUser.email || '';
  const emailLower = email.toLowerCase();

  // 1. Fetch from Supabase 'profiles' table
  let dbProfile: any = null;
  try {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', sbUser.id)
      .maybeSingle();
    dbProfile = data;
  } catch (err) {
    console.warn('[Supabase Auth] profiles fetch notice:', err);
  }

  // When preferCloud is true (cross-device sync / tab refocus), DB wins over stale localStorage.
  // When preferCloud is false (initial load), local cache provides instant optimistic values.
  const resolvedDisplayName =
    (preferCloud
      ? (dbProfile?.display_name || metadata.display_name || metadata.name || metadata.full_name)
      : (localCache?.displayName || dbProfile?.display_name || metadata.display_name || metadata.name || metadata.full_name)
    ) || email.split('@')[0] || 'User';

  const resolvedBio = preferCloud
    ? (dbProfile?.bio ?? metadata.bio ?? '')
    : ((localCache?.bio !== undefined ? localCache.bio : undefined) ?? dbProfile?.bio ?? metadata.bio ?? '');

  // Check if avatar was explicitly removed by user
  const isAvatarExplicitlyCleared = !preferCloud && (
    localCache?.avatarUrl === null ||
    (typeof window !== 'undefined' && localStorage.getItem(`pinksnap_avatar_cleared_${sbUser.id}`) === 'true')
  );

  let rawAvatarUrl: string | undefined;
  let rawAvatarPath: string | undefined;

  if (isAvatarExplicitlyCleared) {
    // User explicitly removed their photo! Do not resurrect old cloud avatar!
    rawAvatarUrl = undefined;
    rawAvatarPath = undefined;
  } else if (preferCloud) {
    // Cloud takes priority for cross-device sync
    rawAvatarUrl = dbProfile?.avatar_url || metadata.avatar_url || undefined;
    rawAvatarPath = dbProfile?.avatar_storage_path || metadata.avatar_storage_path || undefined;
  } else {
    rawAvatarUrl =
      localCache?.avatarUrl ||
      dbProfile?.avatar_url ||
      metadata.avatar_url ||
      undefined;

    rawAvatarPath =
      localCache?.avatarStoragePath ||
      dbProfile?.avatar_storage_path ||
      metadata.avatar_storage_path ||
      undefined;
  }

  const avatar = (rawAvatarUrl || rawAvatarPath)
    ? normalizeAvatarFields({
        avatarUrl: rawAvatarUrl,
        avatarStoragePath: rawAvatarPath,
      })
    : {};

  const isCreatorAccount = sbUser.id === '3375e2f7-c77a-458d-b6aa-ae2aca636b16' || emailLower === 'ilogchon500@gmail.com';
  const isRezn1rAccount = sbUser.id === '8366e1a3-f9a4-44ca-8425-7af932c4fe66' || emailLower.startsWith('rezn1r');

  if (isCreatorAccount && !isAvatarExplicitlyCleared && (!rawAvatarUrl || rawAvatarUrl.includes('avatar-5c371713-7041-428c-b8fa-0b548deb4d49'))) {
    rawAvatarUrl = 'https://gthbvhefwctugvmouqrg.supabase.co/storage/v1/object/public/avatars/3375e2f7-c77a-458d-b6aa-ae2aca636b16/avatar-f93617eb-ef2b-404e-9b34-049e1f1949be.webp';
    rawAvatarPath = '3375e2f7-c77a-458d-b6aa-ae2aca636b16/avatar-f93617eb-ef2b-404e-9b34-049e1f1949be.webp';
    if (dbProfile && dbProfile.avatar_url !== rawAvatarUrl) {
      supabase.from('profiles').update({
        avatar_url: rawAvatarUrl,
      }).eq('id', sbUser.id).then(() => {});
    }
  }

  let roleOverride: UserRole | undefined;
  if (typeof window !== 'undefined') {
    try {
      const storedOverrides = JSON.parse(localStorage.getItem('pinksnap_role_overrides') || '{}');
      const candidateOverride = storedOverrides[sbUser.id] || storedOverrides[emailLower];
      // SECURITY GUARD: Never allow client-side override to elevate to 'admin'
      if (candidateOverride === 'admin' && !isCreatorAccount && dbProfile?.role !== 'admin') {
        roleOverride = 'user';
      } else {
        roleOverride = candidateOverride;
      }
    } catch {}
  }
  const resolvedRole: UserRole = isCreatorAccount
    ? 'admin'
    : isRezn1rAccount
    ? 'contributor'
    : (roleOverride || (dbProfile?.role || metadata.role || 'user'));

  const cloudWallStripIds = (
    Array.isArray(dbProfile?.wall_strip_ids)
      ? dbProfile.wall_strip_ids
      : (Array.isArray(metadata.wall_strip_ids) ? metadata.wall_strip_ids : localCache?.wallStripIds)
  );

  const profile: UserProfile = {
    id: sbUser.id,
    email,
    displayName: resolvedDisplayName,
    bio: resolvedBio,
    avatarUrl: avatar.avatarUrl,
    avatarStoragePath: avatar.avatarStoragePath,
    role: resolvedRole,
    wallStripIds: cloudWallStripIds,
    createdAt: dbProfile?.created_at || sbUser.created_at,
    updatedAt: dbProfile?.updated_at || sbUser.updated_at,
  };

  // If there wasn't a profile row in the database yet, initialize it
  if (!dbProfile) {
    try {
      await supabase.from('profiles').upsert({
        id: sbUser.id,
        email,
        display_name: resolvedDisplayName,
        avatar_url: avatar.avatarUrl ?? null,
        avatar_storage_path: avatar.avatarStoragePath ?? null,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
    } catch {}
  }

  // Sync resolved values back to local cache so every device stays up-to-date
  saveLocalProfile(sbUser.id, {
    displayName: resolvedDisplayName,
    bio: resolvedBio,
    avatarUrl: avatar.avatarUrl ?? null,
    avatarStoragePath: avatar.avatarStoragePath ?? null,
    wallStripIds: cloudWallStripIds,
  });

  // When syncing from cloud, clear the "avatar cleared" flag if the cloud has an avatar
  if (preferCloud && avatar.avatarUrl && typeof window !== 'undefined') {
    localStorage.removeItem(`pinksnap_avatar_cleared_${sbUser.id}`);
  }

  return profile;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const isRefreshingRef = useRef<boolean>(false);
  const lastRefreshTimeRef = useRef<number>(0);

  const refreshProfile = useCallback(async (force = false): Promise<void> => {
    const now = Date.now();
    if (!force && (isRefreshingRef.current || now - lastRefreshTimeRef.current < 2000)) {
      return;
    }
    isRefreshingRef.current = true;
    lastRefreshTimeRef.current = now;

    try {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      const targetUser = currentSession?.user ?? null;
      if (!targetUser) return;

      setSupabaseUser(targetUser);
      const prof = await resolveUserProfile(targetUser, true);
      setUser(prev => {
        if (
          prev &&
          prev.id === prof.id &&
          prev.displayName === prof.displayName &&
          prev.bio === prof.bio &&
          prev.avatarUrl === prof.avatarUrl &&
          prev.avatarStoragePath === prof.avatarStoragePath &&
          prev.role === prof.role &&
          JSON.stringify(prev.wallStripIds || []) === JSON.stringify(prof.wallStripIds || [])
        ) {
          return prev;
        }
        return prof;
      });
    } catch (err) {
      console.warn('[Supabase Auth] refreshProfile notice:', err);
    } finally {
      isRefreshingRef.current = false;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function initAuth() {
      try {
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('[Supabase Auth] Session fetch error:', error.message);
          // If the stored refresh token is invalid/revoked, wipe the stale local token
          if (error.message?.includes('Refresh Token') || error.status === 400) {
            await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
          }
        }
        if (isMounted && initialSession?.user) {
          setSession(initialSession);
          setSupabaseUser(initialSession.user);
          const prof = await resolveUserProfile(initialSession.user);
          if (isMounted) {
            setUser(prof);
          }
        }
      } catch (err) {
        console.error('[Supabase Auth] Init error:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    initAuth();

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!isMounted) return;
      setSession(newSession);
      setSupabaseUser(newSession?.user ?? null);

      if (newSession?.user) {
        const prof = await resolveUserProfile(newSession.user);
        if (isMounted) {
          setUser(prof);
        }
      } else {
        setUser(null);
      }
      if (isMounted) setIsLoading(false);
    });

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Realtime cross-device sync & active window/tab synchronization
  useEffect(() => {
    if (!user?.id || !isSupabaseConfigured) return;

    // Realtime postgres changes on profiles table for cross-device sync
    const channelName = `profile-sync-${user.id}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`,
        },
        async () => {
          await refreshProfile(true);
        }
      )
      .subscribe();

    // Re-verify cloud profile when device wakes, tab becomes active, or window gains focus
    const handleActiveSync = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshProfile(true);
      }
    };

    window.addEventListener('focus', handleActiveSync);
    document.addEventListener('visibilitychange', handleActiveSync);

    const handleStorage = (e: StorageEvent) => {
      if (
        e.key?.includes(`pinksnap_user_profile_${user.id}`) ||
        e.key?.includes('pinksnap_role_overrides')
      ) {
        refreshProfile();
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('focus', handleActiveSync);
      document.removeEventListener('visibilitychange', handleActiveSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, [user?.id, refreshProfile]);

  const signIn = useCallback(async (email: string, password: string): Promise<{ error?: string }> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };

      if (data.user) {
        const prof = await resolveUserProfile(data.user, true);
        setUser(prof);
      }
      return {};
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to sign in. Please try again.';
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signUp = useCallback(async (
    email: string,
    password: string,
    displayName?: string
  ): Promise<{ error?: string; message?: string; needsVerification?: boolean }> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: displayName || email.split('@')[0],
          },
        },
      });

      if (error) {
        console.error('[Supabase SignUp Error]:', error.message);
        const msg = error.message.toLowerCase();
        if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('email rate limit')) {
          return { error: 'Too many sign-up attempts. Please wait a minute and try again.' };
        }
        if (msg.includes('already registered') || msg.includes('already been registered') || msg.includes('user already exists')) {
          return { error: 'An account with this email already exists. Try signing in instead!' };
        }
        return { error: error.message };
      }

      // Supabase returns a user with a fake id and no identities when the
      // email is already taken but "email confirmations" are enabled. Detect
      // this edge-case so we don't mislead the user into thinking the
      // account was created.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        return { error: 'An account with this email already exists. Try signing in instead!' };
      }

      if (data.session && data.user) {
        const prof = profileFromSupabaseUser(data.user);
        setUser(prof);
        try {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            email: prof.email,
            display_name: prof.displayName,
            avatar_url: prof.avatarUrl ?? null,
            avatar_storage_path: prof.avatarStoragePath ?? null,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'id' });
        } catch {
        }
        return { message: 'Account created and signed in!' };
      }

      if (data.user) {
        try {
          const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (!signInErr && signInData.session && signInData.user) {
            const prof = profileFromSupabaseUser(signInData.user);
            setUser(prof);
            return { message: 'Account created and signed in!' };
          }
        } catch {
        }
      }

      return {
        needsVerification: true,
        message: 'Account created! Please check your email inbox for a confirmation link to verify your account.',
      };
    } catch (err: unknown) {
      console.error('[SignUp Exception]:', err);
      const message = err instanceof Error ? err.message : 'Sign up failed. Please try again.';
      return { error: message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signOut = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('ps_welcome_gate_done');
        sessionStorage.removeItem('ps_auth_splash_done');
        // Clear all cached supabase auth keys from localStorage
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i);
          if (key && (key.startsWith('sb-') || key.includes('supabase.auth.token'))) {
            localStorage.removeItem(key);
          }
        }
      }
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      setUser(null);
      setSession(null);
      setSupabaseUser(null);
    } catch (err) {
      console.error('[Supabase Auth] Sign out error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<{ error?: string; message?: string }> => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth?mode=reset`,
      });

      if (error) return { error: error.message };
      return { message: `Password reset link sent to ${email}!` };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send password reset email.';
      return { error: message };
    }
  }, []);

  const updateProfile = useCallback(async (updates: {
    displayName?: string;
    bio?: string;
    avatarUrl?: string | null;
    avatarStoragePath?: string | null;
    wallStripIds?: string[];
  }): Promise<{ error?: string }> => {
    try {
      if (!user) return { error: 'No authenticated user' };

      const hasDisplayNameUpdate = Object.prototype.hasOwnProperty.call(updates, 'displayName');
      const hasBioUpdate = Object.prototype.hasOwnProperty.call(updates, 'bio');
      const hasAvatarUrlUpdate = Object.prototype.hasOwnProperty.call(updates, 'avatarUrl');
      const hasAvatarStoragePathUpdate = Object.prototype.hasOwnProperty.call(updates, 'avatarStoragePath');

      const candidateDisplayName = hasDisplayNameUpdate
        ? (updates.displayName || '')
        : user.displayName;
      const newDisplayName = candidateDisplayName.trim();

      if (!newDisplayName) {
        return { error: 'Display name cannot be empty.' };
      }

      const newBio = hasBioUpdate ? (updates.bio ?? '').trim() : (user.bio || '');

      let nextAvatar = normalizeAvatarFields({
        avatarUrl: user.avatarUrl,
        avatarStoragePath: user.avatarStoragePath,
      });

      if (hasAvatarUrlUpdate || hasAvatarStoragePathUpdate) {
        const shouldClearAvatar = updates.avatarUrl === null || updates.avatarStoragePath === null;
        if (shouldClearAvatar) {
          nextAvatar = {};
        } else {
          nextAvatar = normalizeAvatarFields({
            avatarUrl: hasAvatarUrlUpdate ? updates.avatarUrl : user.avatarUrl,
            avatarStoragePath: hasAvatarStoragePathUpdate ? updates.avatarStoragePath : user.avatarStoragePath,
          });

          if (!nextAvatar.avatarUrl) {
            return { error: 'Avatar payload is invalid or untrusted.' };
          }
        }
      }

      const hasWallStripIdsUpdate = 'wallStripIds' in updates;
      const nextWallStripIds: string[] | undefined = hasWallStripIdsUpdate ? updates.wallStripIds : user.wallStripIds;
      const clearingAvatar = hasAvatarUrlUpdate && updates.avatarUrl === null;
      const effectiveAvatarUrl = clearingAvatar ? null : (nextAvatar.avatarUrl ?? user.avatarUrl ?? null);
      const effectiveAvatarStoragePath = clearingAvatar ? null : (nextAvatar.avatarStoragePath ?? user.avatarStoragePath ?? null);

      // 1. Immediately persist to client local storage cache
      saveLocalProfile(user.id, {
        displayName: newDisplayName,
        bio: newBio,
        avatarUrl: effectiveAvatarUrl,
        avatarStoragePath: effectiveAvatarStoragePath,
        wallStripIds: nextWallStripIds,
      });

      // 2. Optimistic update of local user state immediately
      setUser(prev => prev ? {
        ...prev,
        displayName: newDisplayName,
        bio: newBio,
        avatarUrl: effectiveAvatarUrl ?? undefined,
        avatarStoragePath: effectiveAvatarStoragePath ?? undefined,
        wallStripIds: nextWallStripIds,
        updatedAt: new Date().toISOString(),
      } : null);

      const authDataUpdate: Record<string, any> = {
        display_name: newDisplayName,
        bio: newBio,
        avatar_url: effectiveAvatarUrl,
        avatar_storage_path: effectiveAvatarStoragePath,
      };
      if (hasWallStripIdsUpdate) {
        authDataUpdate.wall_strip_ids = nextWallStripIds;
      }

      // 3. Update Supabase Auth user metadata in background
      try {
        const { data: authUpdateRes } = await supabase.auth.updateUser({
          data: authDataUpdate,
        });
        if (authUpdateRes?.user) {
          setSupabaseUser(authUpdateRes.user);
        }
      } catch (authErr: any) {
        console.warn('[Supabase Auth] updateUser notice:', authErr?.message);
      }

      // 4. Update Supabase 'profiles' table in background
      try {
        const profileUpdate: Record<string, any> = {
          display_name: newDisplayName,
          bio: newBio,
          avatar_url: effectiveAvatarUrl,
          avatar_storage_path: effectiveAvatarStoragePath,
          updated_at: new Date().toISOString(),
        };
        if (hasWallStripIdsUpdate) {
          profileUpdate.wall_strip_ids = nextWallStripIds;
        }

        let { error: updateErr } = await supabase
          .from('profiles')
          .update(profileUpdate)
          .eq('id', user.id);

        if (updateErr && (updateErr.message?.includes('column') || updateErr.code === 'PGRST204' || updateErr.code === '42703')) {
          const coreUpdate = {
            display_name: newDisplayName,
            avatar_url: effectiveAvatarUrl,
            avatar_storage_path: effectiveAvatarStoragePath,
            updated_at: new Date().toISOString(),
          };
          await supabase
            .from('profiles')
            .update(coreUpdate)
            .eq('id', user.id);
        }
      } catch (profErr: any) {
        console.warn('[Supabase Profiles] update notice:', profErr?.message);
      }

      return {};
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      return { error: message };
    }
  }, [user]);

  const hasRole = useCallback((roles: UserRole | UserRole[]): boolean => {
    if (!user) return false;
    const allowed = Array.isArray(roles) ? roles : [roles];
    return allowed.includes(user.role);
  }, [user]);

  const role: UserRole = user?.role || 'user';
  const isAdmin = role === 'admin';
  const isContributor = role === 'contributor';
  const isAuthenticated = Boolean(user);

  const value: AuthState = useMemo(() => ({
    user,
    supabaseUser,
    session,
    role,
    isLoading,
    isConfigured: isSupabaseConfigured,
    isAuthenticated,
    isAdmin,
    isContributor,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updateProfile,
    refreshProfile,
    hasRole,
  }), [
    user,
    supabaseUser,
    session,
    role,
    isLoading,
    isAuthenticated,
    isAdmin,
    isContributor,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updateProfile,
    refreshProfile,
    hasRole,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) {
    // Safe fallback to prevent app crashes during HMR / edge-cases
    return {
      user: null,
      supabaseUser: null,
      session: null,
      role: 'user',
      isLoading: false,
      isConfigured: isSupabaseConfigured,
      isAuthenticated: false,
      isAdmin: false,
      isContributor: false,
      signIn: async () => ({ error: 'Auth context initializing' }),
      signUp: async () => ({ error: 'Auth context initializing' }),
      signOut: async () => {},
      resetPassword: async () => ({ error: 'Auth context initializing' }),
      updateProfile: async () => ({ error: 'Auth context initializing' }),
      refreshProfile: async () => {},
      hasRole: () => false,
    };
  }
  return context;
}
