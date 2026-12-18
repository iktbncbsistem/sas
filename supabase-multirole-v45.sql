-- ============================================================================
-- NAIK TARAF SUPABASE SAS IKTBN CHEMBONG v4.5
-- Multi-Peranan Pegawai (PS, PP, PVS, PPD, PPL, Admin) & Penugasan Kumpulan
-- Jalankan SEKALI SAHAJA di dalam Supabase -> SQL Editor -> Run
-- ============================================================================

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS roles jsonb DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS verifier_assignments jsonb DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS phone text,
    ADD COLUMN IF NOT EXISTS account_status text DEFAULT 'Aktif',
    ADD COLUMN IF NOT EXISTS is_blocked boolean DEFAULT false,
    ADD COLUMN IF NOT EXISTS last_sign_in_at timestamptz;

ALTER TABLE public.submissions
    ADD COLUMN IF NOT EXISTS ppl_id uuid REFERENCES public.profiles(id),
    ADD COLUMN IF NOT EXISTS ppl_verified_at timestamptz,
    ADD COLUMN IF NOT EXISTS ppl_comment text;

NOTIFY pgrst, 'reload schema';
