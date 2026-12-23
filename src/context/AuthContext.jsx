import React, { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured, isOAuthProviderEnabled } from '../lib/supabaseClient';
import {
    isLocalFallbackAllowed,
    isSupabaseNetworkError,
    localGetSessionUser,
    localHasAdmin,
    localLogin,
    localLogout,
    localRegister,
    localResetPassword,
    localSetupAdmin,
    localUpdateProfile,
    localVerifyPassword,
} from '../lib/localStore';
import {
    checkRateLimit,
    clearFailedAttempts,
    logSecurityEvent,
    recordFailedAttempt,
    sanitizePhone,
    sanitizeText,
    validateStrongPassword,
} from '../utils/security';
import { AuthContext } from './useAuth';

const fetchUserProfile = async (authUser) => {
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();

    return {
        id: authUser.id,
        email: authUser.email,
        name: sanitizeText(
            profile?.name ||
            authUser.user_metadata?.full_name ||
            authUser.user_metadata?.name ||
            authUser.email?.split('@')[0] ||
            'Customer',
            80
        ),
        phone: sanitizePhone(profile?.phone || authUser.user_metadata?.phone || ''),
        role: profile?.role || 'user',
        isLocalMode: false,
    };
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isOfflineMode, setIsOfflineMode] = useState(!isSupabaseConfigured && isLocalFallbackAllowed);
    const [hasLocalAdmin, setHasLocalAdmin] = useState(() => localHasAdmin());

    useEffect(() => {
        let isMounted = true;

        const initSession = async () => {
            const localSession = isLocalFallbackAllowed ? await localGetSessionUser() : null;

            if (!isSupabaseConfigured || !supabase) {
                if (isMounted) {
                    setIsOfflineMode(isLocalFallbackAllowed);
                    setUser(localSession);
                    setLoading(false);
                }
                return;
            }

            try {
                const { data: { session }, error } = await supabase.auth.getSession();
                if (!isMounted) return;

                if (error && isSupabaseNetworkError(error) && isLocalFallbackAllowed) {
                    setIsOfflineMode(true);
                    setUser(localSession);
                } else if (session?.user) {
                    const profileUser = await fetchUserProfile(session.user);
                    if (isMounted) {
                        setIsOfflineMode(false);
                        setUser(profileUser);
                    }
                } else if (localSession && isLocalFallbackAllowed) {
                    setUser(localSession);
                    setIsOfflineMode(true);
                } else if (import.meta.env.VITE_SUPABASE_URL && isLocalFallbackAllowed) {
                    const controller = new AbortController();
                    const timer = setTimeout(() => controller.abort(), 2000);
                    fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/health`, {
                        method: 'GET',
                        signal: controller.signal,
                    })
                        .catch(() => {
                            if (isMounted) setIsOfflineMode(true);
                        })
                        .finally(() => clearTimeout(timer));
                }
            } catch (err) {
                if (isMounted && isSupabaseNetworkError(err) && isLocalFallbackAllowed) {
                    setIsOfflineMode(true);
                    setUser(localSession);
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        initSession();

        if (!isSupabaseConfigured || !supabase) {
            return () => {
                isMounted = false;
            };
        }

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (_event, session) => {
                if (!isMounted) return;
                if (session?.user) {
                    const profileUser = await fetchUserProfile(session.user);
                    if (isMounted) {
                        setIsOfflineMode(false);
                        setUser(profileUser);
                    }
                } else {
                    const localSession = isLocalFallbackAllowed ? await localGetSessionUser() : null;
                    if (isMounted && !localSession) {
                        setUser(null);
                    }
                }
            }
        );

        return () => {
            isMounted = false;
            subscription.unsubscribe();
        };
    }, []);

    const login = async (email, password) => {
        const rate = checkRateLimit('login');
        if (!rate.allowed) {
            return {
                success: false,
                error: `Too many failed attempts. Try again in ${rate.retryAfterSeconds}s.`,
            };
        }

        const cleanEmail = String(email || '').trim().toLowerCase();

        if (isSupabaseConfigured && supabase) {
            try {
                const { data, error } = await supabase.auth.signInWithPassword({
                    email: cleanEmail,
                    password,
                });
                if (!error) {
                    const authUser = data.user;
                    if (!authUser) return { success: false, error: 'Authentication failed.' };
                    const profileUser = await fetchUserProfile(authUser);
                    localLogout();
                    clearFailedAttempts('login');
                    if (profileUser.role === 'admin') {
                        logSecurityEvent('ADMIN_LOGIN_SUCCESS', `Admin signed in: ${profileUser.email}`, 'info');
                    }
                    setIsOfflineMode(false);
                    setUser(profileUser);
                    return { success: true, role: profileUser.role };
                }

                if (!isSupabaseNetworkError(error)) {
                    const status = recordFailedAttempt('login', cleanEmail);
                    logSecurityEvent('FAILED_LOGIN', `Failed sign-in attempt for ${cleanEmail}`, 'medium');
                    if (status.locked) {
                        return {
                            success: false,
                            error: `Too many failed attempts. Locked for ${status.retryAfterSeconds}s.`,
                        };
                    }
                    return { success: false, error: error.message };
                }
            } catch (err) {
                if (!isSupabaseNetworkError(err)) {
                    return { success: false, error: err?.message || 'Sign in failed.' };
                }
            }
        }

        if (!isLocalFallbackAllowed) {
            return { success: false, error: 'Authentication service is currently unreachable.' };
        }

        setIsOfflineMode(true);
        const localRes = await localLogin(cleanEmail, password);
        if (localRes.success) {
            clearFailedAttempts('login');
            if (localRes.role === 'admin') {
                logSecurityEvent('ADMIN_LOGIN_SUCCESS', `Local admin signed in: ${cleanEmail}`, 'info');
            }
            setUser(localRes.user);
            return localRes;
        }

        if (!localHasAdmin()) {
            return {
                success: false,
                error: "Account not found. For first-time local setup, click 'Initialize Local Admin' below.",
            };
        }

        const status = recordFailedAttempt('login', cleanEmail);
        logSecurityEvent('FAILED_LOGIN', `Failed sign-in attempt for ${cleanEmail}`, 'medium');
        if (status.locked) {
            return {
                success: false,
                error: `Too many failed attempts. Locked for ${status.retryAfterSeconds}s.`,
            };
        }
        return localRes;
    };

    const register = async (name, email, password, phone) => {
        const cleanName = sanitizeText(name, 80);
        const cleanEmail = String(email || '').trim().toLowerCase();
        const cleanPhone = sanitizePhone(phone);

        const passwordError = validateStrongPassword(password);
        if (passwordError) {
            return { success: false, error: passwordError };
        }

        if (isSupabaseConfigured && supabase) {
            try {
                const { data, error } = await supabase.auth.signUp({
                    email: cleanEmail,
                    password,
                    options: {
                        data: { name: cleanName, phone: cleanPhone }
                    }
                });
                if (!error) {
                    setIsOfflineMode(false);
                    return { success: true, needsConfirmation: !data?.session };
                }

                if (!isSupabaseNetworkError(error)) {
                    return { success: false, error: error.message };
                }
            } catch (err) {
                if (!isSupabaseNetworkError(err)) {
                    return { success: false, error: err?.message || 'Registration failed.' };
                }
            }
        }

        if (!isLocalFallbackAllowed) {
            return { success: false, error: 'Registration service is currently unreachable.' };
        }

        setIsOfflineMode(true);
        const localRes = await localRegister({
            name: cleanName,
            email: cleanEmail,
            password,
            phone: cleanPhone,
        });
        if (localRes.success) {
            setUser(localRes.user);
            return { success: true, needsConfirmation: false };
        }
        return localRes;
    };

    const setupLocalAdmin = async ({ name, email, password, phone }) => {
        if (!isLocalFallbackAllowed) {
            return { success: false, error: 'Unavailable in production.' };
        }
        const res = await localSetupAdmin({ name, email, password, phone });
        if (res.success) {
            clearFailedAttempts('login');
            setHasLocalAdmin(true);
            setUser(res.user);
        }
        return res;
    };

    const resetPassword = async (email) => {
        const rate = checkRateLimit('reset');
        if (!rate.allowed) {
            return {
                success: false,
                error: `Please wait ${rate.retryAfterSeconds}s before requesting another reset.`,
            };
        }

        const cleanEmail = String(email || '').trim().toLowerCase();

        if (isSupabaseConfigured && supabase && !isOfflineMode) {
            try {
                const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
                    redirectTo: `${window.location.origin}/login`,
                });
                if (!error) {
                    recordFailedAttempt('reset', cleanEmail);
                    return { success: true };
                }
                if (!isSupabaseNetworkError(error)) {
                    return { success: false, error: error.message };
                }
            } catch (err) {
                if (!isSupabaseNetworkError(err)) {
                    return { success: false, error: err?.message || 'Reset failed.' };
                }
            }
        }

        if (!isLocalFallbackAllowed) {
            return { success: false, error: 'Password reset service is currently unreachable.' };
        }

        setIsOfflineMode(true);
        return localResetPassword(cleanEmail);
    };

    const updateProfile = async ({ name, phone }) => {
        if (!user) return { success: false, error: 'Not authenticated' };
        const cleanName = sanitizeText(name, 80);
        const cleanPhone = sanitizePhone(phone);

        if (user.isLocalMode || isOfflineMode || !isSupabaseConfigured || !supabase) {
            const res = await localUpdateProfile(user.id, { name: cleanName, phone: cleanPhone });
            if (res.success && res.user) {
                setUser(res.user);
            } else {
                setUser((prev) => (prev ? { ...prev, name: cleanName, phone: cleanPhone } : prev));
            }
            return res;
        }

        const { error } = await supabase
            .from('profiles')
            .update({ name: cleanName, phone: cleanPhone })
            .eq('id', user.id);

        if (error) return { success: false, error: error.message };
        setUser((prev) => (prev ? { ...prev, name: cleanName, phone: cleanPhone } : prev));
        return { success: true };
    };

    const verifyPassword = async (password) => {
        if (!user?.email) return { success: false, error: 'Not authenticated.' };

        const rate = checkRateLimit('admin_export');
        if (!rate.allowed) {
            return {
                success: false,
                error: `Too many failed verification attempts. Try again in ${rate.retryAfterSeconds}s.`,
            };
        }

        if (user.isLocalMode || isOfflineMode || !isSupabaseConfigured || !supabase) {
            const res = await localVerifyPassword(user.email, password);
            if (res.success) {
                clearFailedAttempts('admin_export');
                return res;
            }
            const status = recordFailedAttempt('admin_export', user.email);
            logSecurityEvent('ADMIN_EXPORT_DENIED', `Failed admin export password check for ${user.email}`, 'high');
            if (status.locked) {
                return { success: false, error: `Locked for ${status.retryAfterSeconds}s after repeated failures.` };
            }
            return res;
        }

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email: user.email,
                password,
            });
            if (!error) {
                clearFailedAttempts('admin_export');
                return { success: true };
            }
            if (!isSupabaseNetworkError(error)) {
                const status = recordFailedAttempt('admin_export', user.email);
                logSecurityEvent('ADMIN_EXPORT_DENIED', `Failed admin export password check for ${user.email}`, 'high');
                if (status.locked) {
                    return { success: false, error: `Locked for ${status.retryAfterSeconds}s after repeated failures.` };
                }
                return { success: false, error: 'Incorrect admin password.' };
            }
        } catch (err) {
            if (!isSupabaseNetworkError(err)) {
                return { success: false, error: err?.message || 'Verification failed.' };
            }
        }

        return { success: false, error: 'Unable to verify password.' };
    };

    const loginWithProvider = async (provider) => {
        const label = provider === 'apple' ? 'Apple' : 'Google';
        if (!isSupabaseConfigured || !supabase) {
            return { success: false, error: `${label} login requires a connected Supabase project.` };
        }

        const providerEnabled = await isOAuthProviderEnabled(provider);
        if (providerEnabled === false) {
            return {
                success: false,
                error: `${label} Sign-In is not enabled in Supabase yet. Enable it in Supabase Dashboard → Authentication → Providers → ${label}, or sign in with Email.`,
            };
        }

        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider,
                options: {
                    redirectTo: `${window.location.origin}/home`,
                },
            });
            if (error) {
                return { success: false, error: error.message || `Unable to start ${label} login.` };
            }
            return { success: true };
        } catch (err) {
            if (isSupabaseNetworkError(err)) {
                return { success: false, error: 'Authentication service is currently unreachable.' };
            }
            return { success: false, error: err?.message || `Unable to start ${label} login.` };
        }
    };

    const loginWithGoogle = () => loginWithProvider('google');
    const loginWithApple = () => loginWithProvider('apple');

    const logout = async () => {
        localLogout();
        if (isSupabaseConfigured && supabase) {
            try {
                await supabase.auth.signOut();
            } catch {
                // Ignore network errors during sign out
            }
        }
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isOfflineMode,
                canSetupLocalAdmin: isOfflineMode && isLocalFallbackAllowed && !hasLocalAdmin,
                login,
                loginWithGoogle,
                loginWithApple,
                register,
                setupLocalAdmin,
                resetPassword,
                updateProfile,
                verifyPassword,
                logout,
                loading,
            }}
        >
            {!loading && children}
        </AuthContext.Provider>
    );
};
