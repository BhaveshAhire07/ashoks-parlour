import { getLocalTodayISO } from '../utils/time';
import {
    hashPassword,
    logSecurityEvent,
    sanitizePhone,
    sanitizeText,
    signSessionPayload,
    validateStrongPassword,
    verifyPasswordHash,
    verifySessionPayload,
} from '../utils/security';

const USERS_KEY = 'ashok_local_users';
const SESSION_KEY = 'ashok_local_session';
const BOOKINGS_KEY = 'ashok_local_bookings';
export const LOCAL_BOOKINGS_EVENT = 'ashok-local-bookings-updated';

// Local fallback auth is strictly restricted to development mode
export const isLocalFallbackAllowed = Boolean(import.meta.env.DEV);

const readJson = (storage, key, fallback) => {
    try {
        const raw = storage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
};

const writeJson = (storage, key, value) => {
    storage.setItem(key, JSON.stringify(value));
};

export const isSupabaseNetworkError = (err) => {
    if (!err) return false;
    const msg = String(err.message || err).toLowerCase();
    return (
        msg.includes('failed to fetch') ||
        msg.includes('networkerror') ||
        msg.includes('network request failed') ||
        msg.includes('load failed') ||
        msg.includes('fetch')
    );
};

const getLocalUsers = () => {
    const users = readJson(localStorage, USERS_KEY, []);
    return Array.isArray(users) ? users : [];
};

export const localHasAdmin = () => {
    return getLocalUsers().some((u) => u.role === 'admin' && Boolean(u.passwordHash || u.password));
};

const migrateLegacyUserIfNeeded = async (users, targetUser) => {
    if (!targetUser || targetUser.passwordHash || !targetUser.password) {
        return targetUser;
    }
    const passwordHash = await hashPassword(targetUser.password);
    const upgraded = users.map((u) => {
        if (u.id !== targetUser.id) return u;
        const next = { ...u, passwordHash };
        delete next.password;
        return next;
    });
    writeJson(localStorage, USERS_KEY, upgraded);
    return { ...targetUser, passwordHash };
};

const ensureBookingsSeeded = () => {
    const existing = readJson(localStorage, BOOKINGS_KEY, null);
    if (Array.isArray(existing)) return existing;
    const today = getLocalTodayISO();
    const seed = [
        {
            id: 'demo-booking-1',
            user_id: 'demo-client-1',
            customer_name: 'Rahul Patil',
            customer_phone: '9823011223',
            customer_email: 'rahul@example.com',
            services: ['Hair Cut', 'Beard Styling'],
            category: 'Hair',
            professional_name: 'Bapuji Ahire',
            date: today,
            time: '17:30',
            type: 'Individual',
            total_price: '₹250',
            status: 'Confirmed',
            created_at: new Date().toISOString(),
        },
        {
            id: 'demo-booking-2',
            user_id: 'demo-client-2',
            customer_name: 'Sameer Deshmukh',
            customer_phone: '9765044556',
            customer_email: 'sameer@example.com',
            services: ['Facials & Cleanup'],
            category: 'Face',
            professional_name: 'Gitesh Ahire',
            date: today,
            time: '19:00',
            type: 'Individual',
            total_price: '₹500',
            status: 'Pending',
            created_at: new Date().toISOString(),
        },
    ];
    writeJson(localStorage, BOOKINGS_KEY, seed);
    return seed;
};

const toPublicUser = (record) => ({
    id: record.id,
    email: record.email,
    name: record.name,
    phone: record.phone || '',
    role: record.role || 'user',
    isLocalMode: true,
});

const persistSignedSession = async (publicUser) => {
    const envelope = await signSessionPayload(publicUser);
    writeJson(sessionStorage, SESSION_KEY, envelope);
    localStorage.removeItem(SESSION_KEY);
};

export const localGetSessionUser = async () => {
    if (!isLocalFallbackAllowed) return null;
    const envelope = readJson(sessionStorage, SESSION_KEY, null);
    if (!envelope) return null;
    const verified = await verifySessionPayload(envelope);
    if (!verified) {
        sessionStorage.removeItem(SESSION_KEY);
        return null;
    }
    return { ...verified, isLocalMode: true };
};

export const localLogin = async (email, password) => {
    if (!isLocalFallbackAllowed) {
        return { success: false, error: 'Authentication service is unavailable.' };
    }
    const normalized = String(email || '').trim().toLowerCase();
    const users = getLocalUsers();
    let found = users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) {
        return { success: false, error: 'Invalid email or password.' };
    }

    if (!found.passwordHash && found.password) {
        found = await migrateLegacyUserIfNeeded(users, found);
    }

    if (!found.passwordHash) {
        return { success: false, error: 'Invalid email or password.' };
    }

    const valid = await verifyPasswordHash(password, found.passwordHash);
    if (!valid) {
        return { success: false, error: 'Invalid email or password.' };
    }

    const publicUser = toPublicUser(found);
    await persistSignedSession(publicUser);
    return { success: true, user: publicUser, role: publicUser.role };
};

export const localVerifyPassword = async (email, password) => {
    if (!isLocalFallbackAllowed) {
        return { success: false, error: 'Authentication service is unavailable.' };
    }
    const normalized = String(email || '').trim().toLowerCase();
    const users = getLocalUsers();
    let found = users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) {
        return { success: false, error: 'Incorrect password.' };
    }

    if (!found.passwordHash && found.password) {
        found = await migrateLegacyUserIfNeeded(users, found);
    }

    if (!found.passwordHash) {
        return { success: false, error: 'Incorrect password.' };
    }

    const valid = await verifyPasswordHash(password, found.passwordHash);
    if (!valid) {
        return { success: false, error: 'Incorrect password.' };
    }
    return { success: true };
};

export const localRegister = async ({ name, email, password, phone }) => {
    if (!isLocalFallbackAllowed) {
        return { success: false, error: 'Authentication service is unavailable.' };
    }
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized) return { success: false, error: 'Email is required.' };

    const passwordError = validateStrongPassword(password);
    if (passwordError) {
        return { success: false, error: passwordError };
    }

    const users = getLocalUsers();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
        return { success: false, error: 'An account with this email already exists.' };
    }

    const passwordHash = await hashPassword(password);
    const newUser = {
        id: `local-user-${Date.now()}`,
        email: normalized,
        passwordHash,
        name: sanitizeText(name, 80) || normalized.split('@')[0],
        phone: sanitizePhone(phone),
        role: 'user',
    };

    writeJson(localStorage, USERS_KEY, [...users, newUser]);
    const publicUser = toPublicUser(newUser);
    await persistSignedSession(publicUser);
    return { success: true, user: publicUser };
};

export const localSetupAdmin = async ({ name, email, password, phone }) => {
    if (!isLocalFallbackAllowed) {
        return { success: false, error: 'Local admin setup is disabled in production.' };
    }
    if (localHasAdmin()) {
        logSecurityEvent('ADMIN_SETUP_BLOCKED', 'Attempted local admin setup when an admin already exists.', 'high');
        return { success: false, error: 'An admin account already exists.' };
    }
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized) return { success: false, error: 'Admin email is required.' };

    const passwordError = validateStrongPassword(password);
    if (passwordError) {
        return { success: false, error: passwordError };
    }

    const users = getLocalUsers();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
        return { success: false, error: 'An account with this email already exists.' };
    }

    const passwordHash = await hashPassword(password);
    const adminUser = {
        id: `local-admin-${Date.now()}`,
        email: normalized,
        passwordHash,
        name: sanitizeText(name, 80) || 'Admin',
        phone: sanitizePhone(phone),
        role: 'admin',
    };

    writeJson(localStorage, USERS_KEY, [...users, adminUser]);
    const publicUser = toPublicUser(adminUser);
    await persistSignedSession(publicUser);
    logSecurityEvent('LOCAL_ADMIN_INITIALIZED', `Local admin initialized for ${normalized}.`, 'info');
    return { success: true, user: publicUser };
};

export const localUpdateProfile = async (userId, { name, phone }) => {
    const cleanName = sanitizeText(name, 80);
    const cleanPhone = sanitizePhone(phone);
    const users = getLocalUsers();
    const nextUsers = users.map((u) =>
        u.id === userId ? { ...u, name: cleanName, phone: cleanPhone } : u
    );
    writeJson(localStorage, USERS_KEY, nextUsers);

    const session = await localGetSessionUser();
    if (session && session.id === userId) {
        const updated = { ...session, name: cleanName, phone: cleanPhone };
        await persistSignedSession(updated);
        return { success: true, user: updated };
    }
    return { success: true };
};

export const localResetPassword = (email) => {
    const normalized = String(email || '').trim().toLowerCase();
    const users = getLocalUsers();
    const exists = users.some((u) => u.email.toLowerCase() === normalized);
    // Return uniform message to prevent account enumeration
    if (!exists) {
        return { success: true };
    }
    return { success: true };
};

export const localLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
};

export const localGetBookings = (userId = null) => {
    if (!isLocalFallbackAllowed) return [];
    const all = ensureBookingsSeeded();
    const sorted = [...all].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return userId ? sorted.filter((b) => b.user_id === userId) : sorted;
};

export const localCreateBooking = (payload) => {
    if (!isLocalFallbackAllowed) return null;
    const all = ensureBookingsSeeded();
    const newBooking = {
        id: `local-booking-${Date.now()}`,
        created_at: new Date().toISOString(),
        status: 'Pending',
        ...payload,
        customer_name: sanitizeText(payload.customer_name, 80),
        customer_phone: sanitizePhone(payload.customer_phone),
    };
    const next = [newBooking, ...all];
    writeJson(localStorage, BOOKINGS_KEY, next);
    window.dispatchEvent(new CustomEvent(LOCAL_BOOKINGS_EVENT));
    return newBooking;
};

export const localUpdateBookingStatus = (id, status) => {
    if (!isLocalFallbackAllowed) return;
    const all = ensureBookingsSeeded();
    const next = all.map((b) => (b.id === id ? { ...b, status } : b));
    writeJson(localStorage, BOOKINGS_KEY, next);
    window.dispatchEvent(new CustomEvent(LOCAL_BOOKINGS_EVENT));
};

export const localDeleteBooking = (id) => {
    if (!isLocalFallbackAllowed) return;
    const all = ensureBookingsSeeded();
    const next = all.filter((b) => b.id !== id);
    writeJson(localStorage, BOOKINGS_KEY, next);
    window.dispatchEvent(new CustomEvent(LOCAL_BOOKINGS_EVENT));
};
