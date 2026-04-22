import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('環境変数 VITE_SUPABASE_URL と VITE_SUPABASE_ANON_KEY が設定されていません。');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
