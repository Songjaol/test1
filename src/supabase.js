import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from '../shared/supabase';

const url = import.meta.env.VITE_SUPABASE_URL || SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_KEY || SUPABASE_KEY;

// 아직 연결하지 않았으면 null이고, 앱은 로그인 없는 체험 화면으로만 동작한다.
export const supabase = url && key ? createClient(url, key) : null;
