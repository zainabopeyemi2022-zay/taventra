const SUPABASE_URL = "https://fchpmrebxqjiprhxvvmo.supabase.co";

const SUPABASE_ANON_KEY = "sb_publishable_1J23SHY15hRWfhZahHpUqw_hREoRsnI";

const taventraSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);