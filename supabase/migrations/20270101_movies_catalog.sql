-- Optional relational migration for ChidyPrime Movies & Series
-- Note: The app currently works immediately using site_settings ('movies_catalog_v1').
-- You can run this migration later in Supabase SQL Editor if you want dedicated SQL tables.

CREATE TABLE IF NOT EXISTS public.movies (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  synopsis TEXT DEFAULT '',
  type TEXT NOT NULL DEFAULT 'single' CHECK (type IN ('single', 'series')),
  poster_url TEXT NOT NULL,
  backdrop_url TEXT,
  trailer_url TEXT,
  stream_url TEXT,
  download_url TEXT,
  genre TEXT NOT NULL DEFAULT 'Action',
  language TEXT NOT NULL DEFAULT 'Imetafsiriwa (Swahili)',
  year INT NOT NULL DEFAULT 2026,
  duration TEXT DEFAULT '1h 45m',
  quality TEXT DEFAULT '1080p',
  rating NUMERIC(3, 2) DEFAULT 4.80,
  is_free BOOLEAN NOT NULL DEFAULT FALSE,
  price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  series_pricing_mode TEXT DEFAULT 'both' CHECK (series_pricing_mode IN ('per_episode', 'per_season', 'full_series', 'both')),
  episode_price NUMERIC(12, 2) DEFAULT 0.00,
  season_price NUMERIC(12, 2) DEFAULT 0.00,
  preview_seconds INT NOT NULL DEFAULT 300,
  is_featured BOOLEAN DEFAULT FALSE,
  is_trending BOOLEAN DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.movie_seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  movie_id TEXT NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  season_number INT NOT NULL,
  title TEXT NOT NULL,
  price NUMERIC(12, 2),
  UNIQUE (movie_id, season_number)
);

CREATE TABLE IF NOT EXISTS public.movie_episodes (
  id TEXT PRIMARY KEY,
  season_id UUID NOT NULL REFERENCES public.movie_seasons(id) ON DELETE CASCADE,
  movie_id TEXT NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  episode_number INT NOT NULL,
  title TEXT NOT NULL,
  duration TEXT,
  stream_url TEXT NOT NULL,
  download_url TEXT,
  thumbnail_url TEXT,
  is_free BOOLEAN DEFAULT FALSE,
  price NUMERIC(12, 2) DEFAULT 0.00
);

ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movie_seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movie_episodes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Published movies viewable by everyone"
  ON public.movies FOR SELECT
  USING (status = 'published');

CREATE POLICY "Movie seasons viewable by everyone"
  ON public.movie_seasons FOR SELECT
  USING (TRUE);

CREATE POLICY "Movie episodes viewable by everyone"
  ON public.movie_episodes FOR SELECT
  USING (TRUE);
