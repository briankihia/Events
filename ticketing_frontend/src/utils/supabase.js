import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey || supabaseAnonKey === 'your_anon_key_here') {
  console.warn('Supabase credentials missing. Banner uploads will fail.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
