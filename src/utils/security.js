const AUDIT_LOG_KEY = 'ashok_security_audit_log';
const RATE_LIMIT_KEY = 'ashok_security_rate_limits';
const SESSION_HMAC_KEY = 'ashok_session_hmac_secret';
const MAX_AUDIT_EVENTS = 100;

const RATE_LIMIT_MAX_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const BASE_LOCKOUT_MS = 60 * 1000; // 60 seconds, escalates per lockout

const readJson = (storage, key, fallback) => {
    try {
        const raw = storage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
};

const writeJson = (storage, key, value) => {
    try {
        storage.setItem(key, JSON.stringify(value));
    } catch {
        // Ignore storage quota errors
    }
};

const toHex = (buffer) =>
    Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

const fromHex = (hex) => {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return bytes;
};

const constantTimeEqual = (a, b) => {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
        return false;
    }
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
};

// --- Security Audit Logger ---
export const logSecurityEvent = (type, details = '', severity = 'info') => {
    if (typeof window === 'undefined') return;
    const events = readJson(localStorage, AUDIT_LOG_KEY, []);
    const entry = {
        id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        type,
        severity,
        details: sanitizeText(String(details), 240),
    };
    const next = [entry, ...(Array.isArray(events) ? events : [])].slice(0, MAX_AUDIT_EVENTS);
    writeJson(localStorage, AUDIT_LOG_KEY, next);
};

export const getSecurityEvents = () => {
    if (typeof window === 'undefined') return [];
    const events = readJson(localStorage, AUDIT_LOG_KEY, []);
    return Array.isArray(events) ? events : [];
};

export const clearSecurityEvents = () => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(AUDIT_LOG_KEY);
};

// --- Brute-Force & Credential Stuffing Protection ---
export const checkRateLimit = (scope) => {
    if (typeof window === 'undefined') return { allowed: true, retryAfterSeconds: 0 };
    const map = readJson(localStorage, RATE_LIMIT_KEY, {});
    const record = map[scope];
    if (!record) return { allowed: true, retryAfterSeconds: 0 };

    const now = Date.now();
    if (record.lockedUntil && record.lockedUntil > now) {
        return {
            allowed: false,
            retryAfterSeconds: Math.ceil((record.lockedUntil - now) / 1000),
        };
    }

    return { allowed: true, retryAfterSeconds: 0 };
};

export const recordFailedAttempt = (scope, actor = '') => {
    if (typeof window === 'undefined') return { locked: false, retryAfterSeconds: 0 };
    const map = readJson(localStorage, RATE_LIMIT_KEY, {});
    const now = Date.now();
    const prev = map[scope] || { attempts: [], lockoutCount: 0, lockedUntil: 0 };

    const recentAttempts = (prev.attempts || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
    recentAttempts.push(now);

    let lockoutCount = prev.lockoutCount || 0;
    let lockedUntil = prev.lockedUntil || 0;
    let locked = false;

    if (recentAttempts.length >= RATE_LIMIT_MAX_ATTEMPTS) {
        lockoutCount += 1;
        const duration = BASE_LOCKOUT_MS * Math.min(lockoutCount, 5);
        lockedUntil = now + duration;
        locked = true;
        logSecurityEvent(
            'RATE_LIMIT_LOCKOUT',
            `Locked scope "${scope}" for ${Math.round(duration / 1000)}s after repeated failures (${actor || 'unknown'}).`,
            'high'
        );
    }

    map[scope] = {
        attempts: locked ? [] : recentAttempts,
        lockoutCount,
        lockedUntil,
    };
    writeJson(localStorage, RATE_LIMIT_KEY, map);

    return {
        locked,
        remainingAttempts: Math.max(0, RATE_LIMIT_MAX_ATTEMPTS - recentAttempts.length),
        retryAfterSeconds: locked ? Math.ceil((lockedUntil - now) / 1000) : 0,
    };
};

export const clearFailedAttempts = (scope) => {
    if (typeof window === 'undefined') return;
    const map = readJson(localStorage, RATE_LIMIT_KEY, {});
    if (map[scope]) {
        delete map[scope];
        writeJson(localStorage, RATE_LIMIT_KEY, map);
    }
};

// --- PBKDF2-SHA256 Password Hashing (never stores plaintext) ---
export const hashPassword = async (password) => {
    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        enc.encode(password),
        { name: 'PBKDF2' },
        false,
        ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
        {
            name: 'PBKDF2',
            salt,
            iterations: 100000,
            hash: 'SHA-256',
        },
        keyMaterial,
        256
    );
    return `pbkdf2$${toHex(salt)}$${toHex(bits)}`;
};

export const verifyPasswordHash = async (password, storedHash) => {
    if (!storedHash || typeof storedHash !== 'string' || !storedHash.startsWith('pbkdf2$')) {
        return false;
    }
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    const [, saltHex, hashHex] = parts;
    try {
        const salt = fromHex(saltHex);
        const enc = new TextEncoder();
        const keyMaterial = await crypto.subtle.importKey(
            'raw',
            enc.encode(password),
            { name: 'PBKDF2' },
            false,
            ['deriveBits']
        );
        const bits = await crypto.subtle.deriveBits(
            {
                name: 'PBKDF2',
                salt,
                iterations: 100000,
                hash: 'SHA-256',
            },
            keyMaterial,
            256
        );
        return constantTimeEqual(toHex(bits), hashHex);
    } catch {
        return false;
    }
};

// --- Session Integrity Signing (detects localStorage role tampering) ---
const getSessionHmacSecret = () => {
    let secret = sessionStorage.getItem(SESSION_HMAC_KEY);
    if (!secret) {
        const bytes = new Uint8Array(32);
        crypto.getRandomValues(bytes);
        secret = toHex(bytes);
        sessionStorage.setItem(SESSION_HMAC_KEY, secret);
    }
    return secret;
};

const computeHmac = async (payloadStr) => {
    const secret = getSessionHmacSecret();
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payloadStr));
    return toHex(sig);
};

export const signSessionPayload = async (userObj) => {
    const payloadStr = JSON.stringify(userObj);
    const sig = await computeHmac(payloadStr);
    return { payload: userObj, sig };
};

export const verifySessionPayload = async (envelope) => {
    if (!envelope || !envelope.payload || !envelope.sig) return null;
    try {
        const expected = await computeHmac(JSON.stringify(envelope.payload));
        if (!constantTimeEqual(expected, envelope.sig)) {
            logSecurityEvent(
                'SESSION_TAMPER_DETECTED',
                'Local session integrity signature mismatch detected. Session invalidated.',
                'critical'
            );
            return null;
        }
        return envelope.payload;
    } catch {
        return null;
    }
};

// --- Input & Spreadsheet Sanitization ---
export const sanitizeText = (value, maxLength = 120) => {
    if (value === null || value === undefined) return '';
    return Array.from(String(value))
        .filter((ch) => {
            const code = ch.charCodeAt(0);
            return code >= 32 && code !== 127 && ch !== '<' && ch !== '>';
        })
        .join('')
        .trim()
        .slice(0, maxLength);
};

export const sanitizePhone = (value) => {
    if (!value) return '';
    return String(value).replace(/[^\d+\-\s()]/g, '').trim().slice(0, 20);
};

export const validateStrongPassword = (password) => {
    if (!password || password.length < 8) {
        return 'Password must be at least 8 characters long.';
    }
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
        return 'Password must include uppercase, lowercase, and at least one number.';
    }
    return null;
};

// Prevents CSV / Excel Formula Injection (CWE-1236)
export const sanitizeSpreadsheetValue = (value) => {
    if (typeof value === 'number') return value;
    const str = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(str)) {
        return `'${str}`;
    }
    return str;
};
