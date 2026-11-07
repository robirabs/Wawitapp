-- =====================================================================
-- ESQUEMA DE BASE DE DATOS SUPABASE (PostgreSQL) PARA WAWITAPP
-- =====================================================================

-- 1. Tabla de Perfiles de Usuario (sin coordenadas GPS, ubicación manual)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    manual_location TEXT NOT NULL, -- Ej: "Centro, Madrid" o "Majadahonda, Madrid"
    baby_birth_date DATE NOT NULL, -- Formato ISO YYYY-MM-DD, usado para el límite de 36 meses
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Vista o función auxiliar en SQL para verificar modo histórico (≥ 36 meses)
CREATE OR REPLACE FUNCTION public.is_user_in_historical_mode(birth_date DATE)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        EXTRACT(YEAR FROM AGE(CURRENT_DATE, birth_date)) * 12 +
        EXTRACT(MONTH FROM AGE(CURRENT_DATE, birth_date))
    ) >= 36;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 2. Tabla de Donaciones (Economía Circular 100% Gratuita)
CREATE TABLE IF NOT EXISTS public.donations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    donor_name TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Pañales', 'Ropa', 'Juguetes', 'Cuna/Carritos')),
    image_url TEXT,
    manual_location TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'RESERVED', 'DONATED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabla de Solicitudes de Donación (Bloqueada en RLS si el solicitante tiene bebé >= 36 meses)
CREATE TABLE IF NOT EXISTS public.donation_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donation_id UUID NOT NULL REFERENCES public.donations(id) ON DELETE CASCADE,
    requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(donation_id, requester_id)
);

-- 4. Muro de la Comunidad Wawitapp
CREATE TABLE IF NOT EXISTS public.community_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    author_name TEXT NOT NULL,
    author_avatar_url TEXT,
    content TEXT NOT NULL,
    likes_count INTEGER NOT NULL DEFAULT 0,
    comments_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Foros de Apoyo (Hilos y Respuestas con Upvotes + Recetas Fijadas)
CREATE TABLE IF NOT EXISTS public.forum_threads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id TEXT NOT NULL CHECK (category_id IN ('RECETAS', 'SUENO', 'ESTIMULACION')),
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    author_name TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    upvotes_count INTEGER NOT NULL DEFAULT 0,
    replies_count INTEGER NOT NULL DEFAULT 0,
    is_recipe BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.forum_replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    thread_id UUID NOT NULL REFERENCES public.forum_threads(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    author_name TEXT NOT NULL,
    content TEXT NOT NULL,
    upvotes_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pinned_recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    thread_id UUID NOT NULL REFERENCES public.forum_threads(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, thread_id)
);

-- 6. Chat Privado en Tiempo Real (Coordinación de Donaciones)
CREATE TABLE IF NOT EXISTS public.chat_rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donation_id UUID REFERENCES public.donations(id) ON DELETE SET NULL,
    donation_title TEXT NOT NULL,
    donor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    contact_name TEXT NOT NULL,
    last_message TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seguridad RLS para impedir solicitudes de donación en Modo Histórico (≥ 36 meses)
ALTER TABLE public.donation_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Solo usuarios en Modo Activo (< 36 meses) pueden solicitar donaciones"
ON public.donation_requests
FOR INSERT
TO authenticated
WITH CHECK (
    auth.uid() = requester_id
    AND NOT public.is_user_in_historical_mode(
        (SELECT baby_birth_date FROM public.profiles WHERE id = auth.uid())
    )
);
