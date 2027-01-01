import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { fetchCurrentProfile } from "../services/authService";
import { isSupabaseConfigured, supabase } from "../services/supabase";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState(null);

  const loadBackendProfile = useCallback(async (accessToken) => {
    if (!accessToken) {
      setProfile(null);
      setProfileError(null);
      return;
    }
    try {
      const data = await fetchCurrentProfile(accessToken);
      setProfile(data);
      setProfileError(null);
    } catch (err) {
      setProfileError(err.message || "Could not load user profile from backend.");
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const currentSession = data?.session || null;
        setSession(currentSession);
        setUser(currentSession?.user || null);
        if (currentSession?.access_token) {
          loadBackendProfile(currentSession.access_token);
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession || null);
      setUser(nextSession?.user || null);
      if (nextSession?.access_token) {
        loadBackendProfile(nextSession.access_token);
      } else {
        setProfile(null);
        setProfileError(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadBackendProfile]);

  const signIn = useCallback(async (email, password) => {
    if (!supabase) {
      throw new Error(
        "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env."
      );
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    return data;
  }, []);

  const signUp = useCallback(async ({ email, password, fullName }) => {
    if (!supabase) {
      throw new Error(
        "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env."
      );
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
        },
      },
    });
    if (error) throw error;
    return data;
  }, []);

  const resetPassword = useCallback(async (email) => {
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase.auth.resetPasswordForEmail(
    email.trim(),
    {
      redirectTo: `${window.location.origin}/reset-password`,
    }
  );

  if (error) throw error;
  return data;
}, []);

const updatePassword = useCallback(async (newPassword) => {
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (error) throw error;
  return data;
}, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      profileError,
      loading,
      isAuthenticated: Boolean(session?.access_token && user),
      isSupabaseConfigured,
      signIn,
      signUp,
      resetPassword,
      updatePassword,
      signOut,
      refreshProfile: () => loadBackendProfile(session?.access_token),
    }),
    [
      session,
      user,
      profile,
      profileError,
      loading,
      signIn,
      signUp,
      resetPassword,
      updatePassword,
      signOut,
      loadBackendProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
