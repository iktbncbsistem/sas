// js/supabase-config.js
const SUPABASE_URL = 'https://zschpplwautgiwdfwkau.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpzY2hwcGx3YXV0Z2l3ZGZ3a2F1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2NjM2OTYsImV4cCI6MjExMjIzOTY5Nn0.lBsoMSag5HS06yynvZDi80VyZPEr_BKCO3y6Fj51S9c';

// Inisialisasi klien Supabase (jangan simpan PII dalam localStorage selain token sesi)
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});
