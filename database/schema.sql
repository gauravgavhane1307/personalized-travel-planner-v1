-- Personalized Travel Itinerary Planner
-- Supabase PostgreSQL Schema & Row Level Security Policies
-- Note: Do not execute automatically; apply via Supabase SQL Editor or migrations.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- Utility Trigger Function: Maintain updated_at timestamps
-- =============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- =============================================================================
-- 1. profiles
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    avatar_url TEXT,
    default_currency TEXT NOT NULL DEFAULT 'USD',
    preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- Automatically create a profile when a Supabase auth user registers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
        NEW.raw_user_meta_data ->> 'avatar_url'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- =============================================================================
-- 2. trips
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.trips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    destination TEXT NOT NULL,
    country TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    travellers_count INTEGER NOT NULL DEFAULT 1 CHECK (travellers_count >= 1 AND travellers_count <= 50),
    budget_total NUMERIC(12, 2) CHECK (budget_total IS NULL OR budget_total >= 0),
    currency TEXT NOT NULL DEFAULT 'USD',
    travel_style TEXT,
    status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('draft', 'planned', 'active', 'completed', 'archived')),
    summary TEXT,
    cover_image_url TEXT,
    preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
    budget_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
    transportation_info JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_trips_dates CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_trips_user_id ON public.trips(user_id);
CREATE INDEX IF NOT EXISTS idx_trips_user_created_at ON public.trips(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trips_destination ON public.trips(destination);
CREATE INDEX IF NOT EXISTS idx_trips_dates ON public.trips(start_date, end_date);

DROP TRIGGER IF EXISTS trg_trips_updated_at ON public.trips;
CREATE TRIGGER trg_trips_updated_at
    BEFORE UPDATE ON public.trips
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 3. itineraries
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.itineraries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    day_number INTEGER NOT NULL CHECK (day_number >= 1),
    date DATE,
    theme TEXT,
    area_focus TEXT,
    morning_activities JSONB NOT NULL DEFAULT '[]'::jsonb,
    afternoon_activities JSONB NOT NULL DEFAULT '[]'::jsonb,
    evening_activities JSONB NOT NULL DEFAULT '[]'::jsonb,
    daily_budget JSONB NOT NULL DEFAULT '{}'::jsonb,
    transportation_notes TEXT,
    route_summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_itineraries_trip_day UNIQUE (trip_id, day_number)
);

CREATE INDEX IF NOT EXISTS idx_itineraries_trip_id ON public.itineraries(trip_id);
CREATE INDEX IF NOT EXISTS idx_itineraries_trip_day ON public.itineraries(trip_id, day_number);

DROP TRIGGER IF EXISTS trg_itineraries_updated_at ON public.itineraries;
CREATE TRIGGER trg_itineraries_updated_at
    BEFORE UPDATE ON public.itineraries
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 4. saved_places
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.saved_places (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    trip_id UUID REFERENCES public.trips(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    destination TEXT NOT NULL,
    category TEXT,
    area TEXT,
    address TEXT,
    description TEXT,
    image_url TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    notes TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_places_user_id ON public.saved_places(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_places_trip_id ON public.saved_places(trip_id);
CREATE INDEX IF NOT EXISTS idx_saved_places_destination ON public.saved_places(user_id, destination);

DROP TRIGGER IF EXISTS trg_saved_places_updated_at ON public.saved_places;
CREATE TRIGGER trg_saved_places_updated_at
    BEFORE UPDATE ON public.saved_places
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 5. recommendation_history
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.recommendation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
    recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
    provider TEXT,
    model TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recommendation_history_user_id ON public.recommendation_history(user_id);
CREATE INDEX IF NOT EXISTS idx_recommendation_history_user_created ON public.recommendation_history(user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_recommendation_history_updated_at ON public.recommendation_history;
CREATE TRIGGER trg_recommendation_history_updated_at
    BEFORE UPDATE ON public.recommendation_history
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- 6. trip_shares
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.trip_shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    share_token TEXT NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    allow_copy BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ,
    view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trip_shares_trip_id ON public.trip_shares(trip_id);
CREATE INDEX IF NOT EXISTS idx_trip_shares_token ON public.trip_shares(share_token);
CREATE INDEX IF NOT EXISTS idx_trip_shares_created_by ON public.trip_shares(created_by);

DROP TRIGGER IF EXISTS trg_trip_shares_updated_at ON public.trip_shares;
CREATE TRIGGER trg_trip_shares_updated_at
    BEFORE UPDATE ON public.trip_shares
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itineraries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_shares ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- RLS Policies: profiles
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own"
    ON public.profiles FOR DELETE
    USING (auth.uid() = id);

-- -----------------------------------------------------------------------------
-- RLS Policies: trips
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "trips_select_own" ON public.trips;
CREATE POLICY "trips_select_own"
    ON public.trips FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "trips_insert_own" ON public.trips;
CREATE POLICY "trips_insert_own"
    ON public.trips FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "trips_update_own" ON public.trips;
CREATE POLICY "trips_update_own"
    ON public.trips FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "trips_delete_own" ON public.trips;
CREATE POLICY "trips_delete_own"
    ON public.trips FOR DELETE
    USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- RLS Policies: itineraries (ownership inherited from parent trip)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "itineraries_select_own" ON public.itineraries;
CREATE POLICY "itineraries_select_own"
    ON public.itineraries FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.trips
            WHERE trips.id = itineraries.trip_id
              AND trips.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "itineraries_insert_own" ON public.itineraries;
CREATE POLICY "itineraries_insert_own"
    ON public.itineraries FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.trips
            WHERE trips.id = itineraries.trip_id
              AND trips.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "itineraries_update_own" ON public.itineraries;
CREATE POLICY "itineraries_update_own"
    ON public.itineraries FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.trips
            WHERE trips.id = itineraries.trip_id
              AND trips.user_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.trips
            WHERE trips.id = itineraries.trip_id
              AND trips.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "itineraries_delete_own" ON public.itineraries;
CREATE POLICY "itineraries_delete_own"
    ON public.itineraries FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.trips
            WHERE trips.id = itineraries.trip_id
              AND trips.user_id = auth.uid()
        )
    );

-- -----------------------------------------------------------------------------
-- RLS Policies: saved_places
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "saved_places_select_own" ON public.saved_places;
CREATE POLICY "saved_places_select_own"
    ON public.saved_places FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "saved_places_insert_own" ON public.saved_places;
CREATE POLICY "saved_places_insert_own"
    ON public.saved_places FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "saved_places_update_own" ON public.saved_places;
CREATE POLICY "saved_places_update_own"
    ON public.saved_places FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "saved_places_delete_own" ON public.saved_places;
CREATE POLICY "saved_places_delete_own"
    ON public.saved_places FOR DELETE
    USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- RLS Policies: recommendation_history
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "recommendation_history_select_own" ON public.recommendation_history;
CREATE POLICY "recommendation_history_select_own"
    ON public.recommendation_history FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "recommendation_history_insert_own" ON public.recommendation_history;
CREATE POLICY "recommendation_history_insert_own"
    ON public.recommendation_history FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "recommendation_history_update_own" ON public.recommendation_history;
CREATE POLICY "recommendation_history_update_own"
    ON public.recommendation_history FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "recommendation_history_delete_own" ON public.recommendation_history;
CREATE POLICY "recommendation_history_delete_own"
    ON public.recommendation_history FOR DELETE
    USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- RLS Policies: trip_shares
-- Owners manage their own share links; token-based public reads are resolved
-- strictly through a specific share token via backend service-role lookup or
-- the security-definer function below (never via open table listing).
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "trip_shares_select_own" ON public.trip_shares;
CREATE POLICY "trip_shares_select_own"
    ON public.trip_shares FOR SELECT
    USING (
        auth.uid() = created_by
        AND EXISTS (
            SELECT 1 FROM public.trips
            WHERE trips.id = trip_shares.trip_id
              AND trips.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "trip_shares_insert_own" ON public.trip_shares;
CREATE POLICY "trip_shares_insert_own"
    ON public.trip_shares FOR INSERT
    WITH CHECK (
        auth.uid() = created_by
        AND EXISTS (
            SELECT 1 FROM public.trips
            WHERE trips.id = trip_shares.trip_id
              AND trips.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "trip_shares_update_own" ON public.trip_shares;
CREATE POLICY "trip_shares_update_own"
    ON public.trip_shares FOR UPDATE
    USING (auth.uid() = created_by)
    WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "trip_shares_delete_own" ON public.trip_shares;
CREATE POLICY "trip_shares_delete_own"
    ON public.trip_shares FOR DELETE
    USING (auth.uid() = created_by);

-- =============================================================================
-- Secure Shared Trip Access Helper (Token-Scoped)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.get_shared_trip_by_token(p_share_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_share RECORD;
    v_trip JSONB;
    v_itineraries JSONB;
BEGIN
    SELECT *
    INTO v_share
    FROM public.trip_shares
    WHERE share_token = p_share_token
      AND is_active = TRUE
      AND (expires_at IS NULL OR expires_at > NOW())
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    UPDATE public.trip_shares
    SET view_count = view_count + 1
    WHERE id = v_share.id;

    SELECT jsonb_build_object(
        'id', t.id,
        'title', t.title,
        'destination', t.destination,
        'country', t.country,
        'start_date', t.start_date,
        'end_date', t.end_date,
        'travellers_count', t.travellers_count,
        'budget_total', t.budget_total,
        'currency', t.currency,
        'travel_style', t.travel_style,
        'summary', t.summary,
        'cover_image_url', t.cover_image_url,
        'budget_breakdown', t.budget_breakdown,
        'transportation_info', t.transportation_info,
        'created_at', t.created_at
    )
    INTO v_trip
    FROM public.trips t
    WHERE t.id = v_share.trip_id;

    IF v_trip IS NULL THEN
        RETURN NULL;
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', i.id,
                'day_number', i.day_number,
                'date', i.date,
                'theme', i.theme,
                'area_focus', i.area_focus,
                'morning_activities', i.morning_activities,
                'afternoon_activities', i.afternoon_activities,
                'evening_activities', i.evening_activities,
                'daily_budget', i.daily_budget,
                'transportation_notes', i.transportation_notes,
                'route_summary', i.route_summary,
                'notes', i.notes
            )
            ORDER BY i.day_number ASC
        ),
        '[]'::jsonb
    )
    INTO v_itineraries
    FROM public.itineraries i
    WHERE i.trip_id = v_share.trip_id;

    RETURN jsonb_build_object(
        'share', jsonb_build_object(
            'share_token', v_share.share_token,
            'allow_copy', v_share.allow_copy,
            'expires_at', v_share.expires_at,
            'view_count', v_share.view_count + 1
        ),
        'trip', v_trip,
        'itineraries', v_itineraries
    );
END;
$$;
