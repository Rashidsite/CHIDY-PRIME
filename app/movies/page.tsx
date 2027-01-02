'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  Film,
  Gamepad2,
  Search,
  Play,
  Info,
  Star,
  Crown,
  Sparkles,
  Flame,
  Layers,
  Clock,
  ChevronRight,
  Gift,
  Clapperboard,
  X,
} from 'lucide-react';
import {
  MovieItem,
  MoviesSettings,
  DEFAULT_MOVIES_CATALOG,
  DEFAULT_MOVIES_SETTINGS,
  getMovieDisplayPrice,
  isMovieContentUnlocked,
} from '@/lib/movies';
import MoviePlayerModal from '@/components/MoviePlayerModal';
import MovieCheckoutModal from '@/components/MovieCheckoutModal';
import MoviesMaintenanceScreen from '@/components/MoviesMaintenanceScreen';
import { useMoviesRealtime } from '@/hooks/useMoviesRealtime';

const FILTER_CHIPS = [
  { id: 'ALL', label: 'Zote' },
  { id: 'SINGLE', label: 'Single Movies' },
  { id: 'SERIES', label: 'Series' },
  { id: 'FREE', label: 'Bure (Free)' },
  { id: 'Action', label: 'Action' },
  { id: 'Drama', label: 'Drama' },
  { id: 'Horror', label: 'Horror' },
  { id: 'Sci-Fi', label: 'Sci-Fi' },
  { id: 'Comedy', label: 'Comedy' },
  { id: 'Bongo / Tanzania', label: 'Bongo / TZ' },
];

function MoviePosterCard({
  movie,
  unlocked,
}: {
  movie: MovieItem;
  unlocked: boolean;
}) {
  const priceLabel = getMovieDisplayPrice(movie);

  return (
    <Link
      href={`/movies/${movie.id}`}
      className="group relative shrink-0 w-[148px] sm:w-[172px] md:w-[186px] flex flex-col gap-2 focus:outline-none"
    >
      {/* Vertical 2:3 Portrait Poster */}
      <div className="relative aspect-[2/3] w-full rounded-2xl overflow-hidden bg-[#12100d] border border-amber-500/15 group-hover:border-amber-400/70 transition-all duration-300 shadow-[0_12px_30px_rgba(0,0,0,0.65)] group-hover:shadow-[0_0_28px_rgba(245,158,11,0.28)] group-hover:-translate-y-1">
        {movie.poster_url ? (
          <img
            src={movie.poster_url}
            alt={movie.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-950/40 to-black text-amber-500/50">
            <Film className="w-10 h-10" />
          </div>
        )}

        {/* Dark bottom gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />

        {/* Top-left badge: Type / Quality */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {movie.type === 'series' && (
            <span className="px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-md border border-amber-400/50 text-amber-300 text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1">
              <Layers className="w-2.5 h-2.5" />
              SERIES
            </span>
          )}
          <span className="px-1.5 py-0.5 rounded-md bg-black/70 backdrop-blur-sm border border-white/15 text-stone-200 text-[9px] font-extrabold uppercase w-fit">
            {movie.quality || 'HD'}
          </span>
        </div>

        {/* Top-right badge: Free / Unlocked / Price */}
        <div className="absolute top-2 right-2">
          {movie.is_free ? (
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/90 text-black text-[9px] font-black uppercase tracking-wider shadow-sm">
              BURE
            </span>
          ) : unlocked ? (
            <span className="px-2 py-0.5 rounded-md bg-amber-400/90 text-black text-[9px] font-black uppercase tracking-wider shadow-sm">
              OPEN
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-md border border-amber-400/45 text-amber-300 text-[9px] font-black tracking-tight shadow-sm inline-flex items-center gap-0.5">
              <Crown className="w-2.5 h-2.5 text-amber-400" />
              {priceLabel}
            </span>
          )}
        </div>

        {/* Play hover circle */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-12 h-12 rounded-full bg-amber-400/95 text-black flex items-center justify-center shadow-[0_0_25px_rgba(245,158,11,0.65)] scale-90 group-hover:scale-100 transition-transform">
            <Play className="w-5 h-5 fill-black ml-0.5" />
          </div>
        </div>

        {/* Bottom rating */}
        <div className="absolute bottom-2 inset-x-2 flex items-center justify-between text-[10px]">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/70 text-amber-300 font-black">
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
            {Number(movie.rating || 4.8).toFixed(1)}
          </span>
        </div>
      </div>

      {/* Clean minimal caption underneath */}
      <div className="px-0.5">
        <h4 className="text-xs sm:text-[13px] font-extrabold text-stone-100 group-hover:text-amber-300 transition-colors truncate leading-snug">
          {movie.title}
        </h4>
        <p className="text-[10px] text-stone-400 font-medium truncate">
          {movie.year} • {movie.genre}
        </p>
      </div>
    </Link>
  );
}

function MovieCarouselRow({
  title,
  subtitle,
  icon,
  movies,
  unlockTick,
}: {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  movies: MovieItem[];
  unlockTick: number;
}) {
  if (movies.length === 0) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-2 px-1">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-400 shrink-0">
            {icon}
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white tracking-tight uppercase">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[11px] text-stone-400 font-medium leading-tight">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <span className="text-[10px] font-bold text-amber-400/80 uppercase tracking-wider inline-flex items-center gap-0.5 shrink-0">
          {movies.length} <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </div>

      <div className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-3 pt-1 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-amber-500/30">
        {movies.map((m) => (
          <div key={`${m.id}-${unlockTick}`} className="snap-start">
            <MoviePosterCard movie={m} unlocked={isMovieContentUnlocked(m)} />
          </div>
        ))}
      </div>
    </section>
  );
}

const MOVIES_CACHE_KEY = 'chidyprime_movies_catalog_cache_v1';
const MOVIES_SETTINGS_CACHE_KEY = 'chidyprime_movies_settings_cache_v1';

export default function MoviesHubPage() {
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [settings, setSettings] = useState<MoviesSettings>(DEFAULT_MOVIES_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [unlockTick, setUnlockTick] = useState(0);

  // Player & checkout states
  const [playingMovie, setPlayingMovie] = useState<MovieItem | null>(null);
  const [playingTrailer, setPlayingTrailer] = useState(false);
  const [checkoutMovie, setCheckoutMovie] = useState<MovieItem | null>(null);

  const loadMovies = useCallback(async () => {
    try {
      const res = await fetch(`/api/movies?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data?.success && Array.isArray(data.movies)) {
        const nextMovies = data.movies.length > 0 ? data.movies : DEFAULT_MOVIES_CATALOG;
        setMovies(nextMovies);
        try {
          localStorage.setItem(MOVIES_CACHE_KEY, JSON.stringify(nextMovies));
        } catch {}
      }
      if (data?.settings && typeof data.settings === 'object') {
        const nextSettings = { ...DEFAULT_MOVIES_SETTINGS, ...data.settings };
        setSettings(nextSettings);
        try {
          localStorage.setItem(MOVIES_SETTINGS_CACHE_KEY, JSON.stringify(nextSettings));
        } catch {}
      }
    } catch {
      setMovies((prev) => (prev.length > 0 ? prev : DEFAULT_MOVIES_CATALOG));
    } finally {
      setLoading(false);
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    // Restore cached real catalog & settings immediately (zero default flash!)
    try {
      const cachedMovies = localStorage.getItem(MOVIES_CACHE_KEY);
      const cachedSettings = localStorage.getItem(MOVIES_SETTINGS_CACHE_KEY);
      if (cachedMovies) {
        const parsed = JSON.parse(cachedMovies);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMovies(parsed);
          setLoading(false);
          setHydrated(true);
        }
      }
      if (cachedSettings) {
        const parsedS = JSON.parse(cachedSettings);
        if (parsedS && typeof parsedS === 'object') {
          setSettings({ ...DEFAULT_MOVIES_SETTINGS, ...parsedS });
          setHydrated(true);
        }
      }
    } catch {}

    loadMovies();
    const onUnlock = () => setUnlockTick((t) => t + 1);
    window.addEventListener('chidyprime_movie_unlocked', onUnlock);
    return () => window.removeEventListener('chidyprime_movie_unlocked', onUnlock);
  }, [loadMovies]);

  const handleSettingsChange = useCallback((next: MoviesSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(MOVIES_SETTINGS_CACHE_KEY, JSON.stringify(next));
    } catch {}
  }, []);

  useMoviesRealtime(handleSettingsChange, loadMovies);

  const featuredMovie = useMemo(() => {
    return movies.find((m) => m.is_featured) || movies[0] || null;
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movies.filter((m) => {
      if (activeFilter === 'SINGLE' && m.type !== 'single') return false;
      if (activeFilter === 'SERIES' && m.type !== 'series') return false;
      if (activeFilter === 'FREE' && !m.is_free) return false;
      if (
        !['ALL', 'SINGLE', 'SERIES', 'FREE'].includes(activeFilter) &&
        m.genre.toLowerCase() !== activeFilter.toLowerCase()
      ) {
        return false;
      }

      if (q) {
        const hay = `${m.title} ${m.synopsis} ${m.genre} ${m.language} ${m.year}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [movies, search, activeFilter]);

  const trendingMovies = useMemo(() => movies.filter((m) => m.is_trending), [movies]);
  const singleMovies = useMemo(() => movies.filter((m) => m.type === 'single'), [movies]);
  const seriesMovies = useMemo(() => movies.filter((m) => m.type === 'series'), [movies]);
  const freeMovies = useMemo(() => movies.filter((m) => m.is_free), [movies]);

  const isFiltering = activeFilter !== 'ALL' || search.trim().length > 0;

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#060608] text-white flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-amber-500/30 border-t-amber-400 animate-spin" />
        <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300/80">
          Inapakia Cinema...
        </p>
      </div>
    );
  }

  if (settings.maintenance_mode) {
    return <MoviesMaintenanceScreen settings={settings} />;
  }

  return (
    <div className="min-h-screen bg-[#060608] text-white pb-28 selection:bg-amber-400 selection:text-black">
      {/* Subtle ambient gold glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-amber-500/[0.09] blur-[130px]" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[400px] rounded-full bg-yellow-600/[0.06] blur-[120px]" />
      </div>

      {/* ── CINEMA TOP HEADER (Gold/Obsidian) ── */}
      <header className="sticky top-0 z-40 bg-[#060608]/85 backdrop-blur-xl border-b border-amber-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link href="/movies" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-600 text-black flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.45)]">
              <Clapperboard className="w-5 h-5" />
            </div>
            <div className="leading-none">
              <div className="text-sm sm:text-base font-black tracking-tight uppercase text-white">
                CHIDY<span className="text-amber-400">PRIME</span>
              </div>
              <div className="text-[9px] font-black uppercase tracking-[0.22em] text-amber-400/90 mt-0.5">
                VIP CINEMA
              </div>
            </div>
          </Link>

          {/* Search (Desktop) */}
          <div className="hidden md:flex flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-amber-400/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tafuta movie au series..."
              className="w-full pl-10 pr-8 py-2 rounded-full bg-white/[0.05] border border-amber-500/20 focus:border-amber-400 focus:outline-none text-xs font-semibold text-white placeholder:text-stone-500 transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mode Switcher: Games | Movies */}
          <div className="flex items-center p-1 rounded-full bg-white/[0.05] border border-white/10 shrink-0">
            <Link
              href="/front"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-extrabold text-stone-300 hover:text-white transition-colors"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Games</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-[11px] font-black shadow-[0_0_15px_rgba(245,158,11,0.35)]">
              <Film className="w-3.5 h-3.5" />
              <span>Movies</span>
            </span>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-4 pb-3">
          <div className="relative">
            <Search className="w-4 h-4 text-amber-400/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tafuta movie au series..."
              className="w-full pl-10 pr-8 py-2 rounded-full bg-white/[0.05] border border-amber-500/20 focus:border-amber-400 focus:outline-none text-xs font-semibold text-white placeholder:text-stone-500"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── HERO BANNER (Featured Movie) ── */}
      {!isFiltering && featuredMovie && (
        <section className="relative w-full min-h-[420px] sm:min-h-[500px] flex items-end overflow-hidden border-b border-amber-500/15">
          {/* Backdrop image */}
          <img
            src={featuredMovie.backdrop_url || featuredMovie.poster_url}
            alt={featuredMovie.title}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          {/* Cinematic dark-gold gradients */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/55 to-[#060608]/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060608] via-[#060608]/60 to-transparent" />

          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 pb-8 sm:pb-12 pt-24 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider shadow-[0_0_18px_rgba(245,158,11,0.45)]">
                <Sparkles className="w-3 h-3" />
                Kali ya Wiki
              </span>
              <span className="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-amber-400/30 text-amber-200 text-[10px] font-bold">
                {featuredMovie.quality} • {featuredMovie.year}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-stone-200 text-[10px] font-bold">
                {featuredMovie.language}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/70 border border-amber-400/30 text-amber-300 text-[10px] font-black">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {featuredMovie.rating}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white max-w-2xl leading-[1.08]">
              {featuredMovie.title}
            </h1>

            <p className="text-xs sm:text-sm text-stone-300 max-w-xl leading-relaxed line-clamp-3">
              {featuredMovie.synopsis}
            </p>

            {/* Price notice for paid movies */}
            {!featuredMovie.is_free && !isMovieContentUnlocked(featuredMovie) && (
              <p className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" />
                <span>Bei: {getMovieDisplayPrice(featuredMovie)}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => {
                  setPlayingTrailer(false);
                  setPlayingMovie(featuredMovie);
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider shadow-[0_0_30px_rgba(245,158,11,0.4)] transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-black" />
                <span>Tazama Sasa</span>
              </button>

              {featuredMovie.trailer_url && (
                <button
                  onClick={() => {
                    setPlayingTrailer(true);
                    setPlayingMovie(featuredMovie);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 border border-amber-400/30 text-white font-extrabold text-xs uppercase tracking-wider backdrop-blur-md transition-all cursor-pointer"
                >
                  <Film className="w-4 h-4 text-amber-400" />
                  <span>Trailer</span>
                </button>
              )}

              <Link
                href={`/movies/${featuredMovie.id}`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 text-stone-100 font-extrabold text-xs uppercase tracking-wider backdrop-blur-md transition-all"
              >
                <Info className="w-4 h-4 text-amber-300" />
                <span>Maelezo &amp; Download</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── MAIN CONTENT ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
        {/* Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {FILTER_CHIPS.map((chip) => {
            const active = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                onClick={() => setActiveFilter(chip.id)}
                className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-extrabold transition-all border cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black border-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.35)]'
                    : 'bg-white/[0.04] border-white/10 text-stone-300 hover:border-amber-400/40 hover:text-amber-200'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Loading skeleton hint */}
        {loading && movies.length === 0 ? (
          <div className="py-20 text-center text-amber-300 text-sm font-bold animate-pulse">
            Inapakia movies...
          </div>
        ) : isFiltering ? (
          /* Filtered Grid View */
          <section className="space-y-4">
            <h2 className="text-base font-black uppercase text-white">
              Matokeo ({filteredMovies.length})
            </h2>
            {filteredMovies.length === 0 ? (
              <div className="rounded-3xl bg-white/[0.03] border border-white/10 p-12 text-center space-y-2">
                <Film className="w-8 h-8 text-amber-400/60 mx-auto" />
                <p className="text-sm font-bold text-white">Hakuna movie iliyopatikana</p>
                <p className="text-xs text-stone-400">Jaribu neno jingine au badilisha filter.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {filteredMovies.map((m) => (
                  <MoviePosterCard
                    key={`${m.id}-${unlockTick}`}
                    movie={m}
                    unlocked={isMovieContentUnlocked(m)}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          /* Netflix-style Carousels */
          <div className="space-y-10">
            <MovieCarouselRow
              title="Trending Sasa"
              subtitle="Movies & Series zinazoangaliwa zaidi"
              icon={<Flame className="w-4 h-4" />}
              movies={trendingMovies.length > 0 ? trendingMovies : movies}
              unlockTick={unlockTick}
            />

            <MovieCarouselRow
              title="Single Movies Kali"
              subtitle="Tazama online au download"
              icon={<Film className="w-4 h-4" />}
              movies={singleMovies}
              unlockTick={unlockTick}
            />

            <MovieCarouselRow
              title="Series za Moto"
              subtitle="Chagua episode, season, au series nzima"
              icon={<Layers className="w-4 h-4" />}
              movies={seriesMovies}
              unlockTick={unlockTick}
            />

            <MovieCarouselRow
              title="Za Bure (Free Watch)"
              subtitle="Tazama na download bila malipo"
              icon={<Gift className="w-4 h-4" />}
              movies={freeMovies}
              unlockTick={unlockTick}
            />
          </div>
        )}
      </main>

      {/* Player Modal */}
      <MoviePlayerModal
        movie={playingMovie}
        streamUrlOverride={playingTrailer ? playingMovie?.trailer_url : undefined}
        titleOverride={playingTrailer ? `${playingMovie?.title} — Trailer` : undefined}
        isUnlocked={
          playingTrailer || (playingMovie ? isMovieContentUnlocked(playingMovie) : false)
        }
        onClose={() => {
          setPlayingMovie(null);
          setPlayingTrailer(false);
        }}
        onRequestPay={() => {
          const target = playingMovie;
          setPlayingMovie(null);
          setPlayingTrailer(false);
          if (target) setCheckoutMovie(target);
        }}
      />

      {/* Checkout Modal */}
      <MovieCheckoutModal
        movie={checkoutMovie}
        onClose={() => setCheckoutMovie(null)}
        onUnlocked={() => setUnlockTick((t) => t + 1)}
      />
    </div>
  );
}
