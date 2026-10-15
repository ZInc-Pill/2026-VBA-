import { createClient } from '@supabase/supabase-js';

const env = import.meta.env;
const url = env.VITE_SUPABASE_URL || '';
const ref = env.VITE_CMS_PROJECT_REF || '';
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
let valid = false;
try { valid = env.VITE_CMS_ENV === 'development' && !!ref && new URL(url).hostname === `${ref}.supabase.co` && key.startsWith('sb_publishable_'); } catch { /* Configuration screen fails closed. */ }
export const projectRef = ref;
export const client = valid ? createClient(url, key, {
  auth: { persistSession: true, storage: window.sessionStorage, storageKey: `vba-cms-${ref}`, autoRefreshToken: true, detectSessionInUrl: false },
}) : null;
