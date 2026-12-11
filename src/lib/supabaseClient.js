import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const isProxiedSupabase =
    import.meta.env.PROD &&
    typeof window !== 'undefined' &&
    !['localhost', '127.0.0.1'].includes(window.location.hostname);

// Route production Supabase traffic through Vercel's /sb edge proxy so regional ISP DNS blocks on *.supabase.co cannot break auth/DB
const effectiveSupabaseUrl = isProxiedSupabase
    ? `${window.location.origin}/sb`
    : supabaseUrl;

export const supabase = isSupabaseConfigured
    ? createClient(effectiveSupabaseUrl, supabaseAnonKey)
    : null;
