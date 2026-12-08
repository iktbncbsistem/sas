// js/supabase-config.js
const SUPABASE_URL = 'https://zschpplwautgiwdfwkau.supabase.co';
const SUPABASE_ANON_KEY = 'MASUKKAN_ANON_KEY_ANDA_DI_SINI';

// Inisialisasi klien Supabase (jangan simpan PII dalam localStorage selain token sesi)
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});
