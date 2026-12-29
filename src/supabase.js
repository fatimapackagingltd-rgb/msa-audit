import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const url = 'https://sxeulvtcetiywieqsesd.supabase.co';
const anonKey = 'sb_publishable_ZPrGKqrzlqn8YVfTYC8DOA_Wb9Dfs2I';

export const supabase = createClient(url, anonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});