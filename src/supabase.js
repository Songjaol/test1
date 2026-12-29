import { createClient } from '@supabase/supabase-js';
import * as shared from '../shared/supabase';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || shared.SUPABASE_URL;
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY || shared.SUPABASE_KEY;

// 연결 정보가 없으면 null이고, 앱은 로그인 없는 체험 화면으로만 동작한다.
export const supabase = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
