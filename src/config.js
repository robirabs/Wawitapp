import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/+esm';

export const SUPABASE_URL = 'https://jcvmwgremnieurtohrew.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_3E7TN-VYahKHJwQ4TPlWAQ_dvKRkJBZ';

export const APK_LATEST_URL = 'https://github.com/robirabs/Wawitapp/releases/latest';
export const GITHUB_REPO_URL = 'https://github.com/robirabs/Wawitapp';
export const CONTACT_EMAIL = 'robertoseminarioi@gmail.com';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'wawitapp-web-auth',
  },
});
