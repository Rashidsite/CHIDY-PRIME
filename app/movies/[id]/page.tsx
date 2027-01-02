'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Play,
  Download,
  Lock,
  Crown,
  Star,
  Clock,
  Film,
  Layers,
  CheckCircle2,
  Clapperboard,
  Globe,
  Calendar,
} from 'lucide-react';
import {
  MovieItem,
  MovieEpisode,
  MoviesSettings,
  DEFAULT_MOVIES_CATALOG,
  DEFAULT_MOVIES_SETTINGS,
  formatTZS,
  getMovieDisplayPrice,
  isMovieContentUnlocked,
} from '@/lib/movies';
import MoviePlayerModal from '@/components/MoviePlayerModal';
import MovieCheckoutModal from '@/components/MovieCheckoutModal';
import MoviesMaintenanceScreen from '@/components/MoviesMaintenanceScreen';
import { useMoviesRealtime } from '@/hooks/useMoviesRealtime';

const MOVIES_CACHE_KEY = 'chidyprime_movies_catalog_cache_v1';
const MOVIES_SETTINGS_CACHE_KEY = 'chidyprime_movies_settings_cache_v1';

export default function MovieDetailPage() {
  const params = useParams();
  const movieId = String(params?.id || '');

  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [settings, setSettings] = useState<MoviesSettings>(DEFAULT_MOVIES_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [unlockTick, setUnlockTick] = useState(0);
  const [activeSeasonNum, setActiveSeasonNum] = useState(1);

  // Player / Checkout state
  const [playing, setPlaying] = useState<{
    episode?: MovieEpisode | null;
    seasonNumber?: number;
    trailer?: boolean;
  } | null>(null);
  const [checkout, setCheckout] = useState<{
    episode?: MovieEpisode | null;
    seasonNumber?: number;
    seasonTitle?: string;
  } | null>(null);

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

  const movie = useMemo(
    () => movies.find((m) => m.id === movieId) || null,
    [movies, movieId]
  );

  useEffect(() => {
    if (movie?.type === 'series' && movie.seasons?.length) {
      setActiveSeasonNum(movie.seasons[0].season_number);
    }
  }, [movie]);

  const related = useMemo(() => {
    if (!movie) return [];
    return movies.filter((m) => m.id !== movie.id).slice(0, 6);
  }, [movies, movie]);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#060608] text-white flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-amber-500/30 border-t-amber-400 animate-spin" />
        <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300/80">
          Inapakia...
        </p>
      </div>
    );
  }

  if (settings.maintenance_mode) {
    return <MoviesMaintenanceScreen settings={settings} />;
  }

  if (!movie && !loading) {
    return (
      <div className="min-h-screen bg-[#060608] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Film className="w-12 h-12 text-amber-400" />
        <h1 className="text-xl font-black">Movie haikupatikana</h1>
        <Link
          href="/movies"
          className="px-5 py-2.5 rounded-full bg-amber-400 text-black text-xs font-black uppercase tracking-wider"
        >
          Rudi kwenye Movies
        </Link>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen bg-[#060608] text-amber-300 flex items-center justify-center text-sm font-bold animate-pulse">
        Inapakia...
      </div>
    );
  }

  // Re-evaluate unlock status whenever unlockTick changes
  const isFullUnlocked = unlockTick >= 0 && isMovieContentUnlocked(movie);
  const activeSeason =
    movie.seasons?.find((s) => s.season_number === activeSeasonNum) ||
    movie.seasons?.[0] ||
    null;

  const handleSingleDownload = () => {
    if (!isFullUnlocked) {
      setCheckout({});
      return;
    }
    if (movie.download_url) {
      window.open(movie.download_url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleEpisodeDownload = (ep: MovieEpisode, sNum: number) => {
    if (!isMovieContentUnlocked(movie, ep, sNum)) {
      setCheckout({ episode: ep, seasonNumber: sNum, seasonTitle: activeSeason?.title });
      return;
    }
    if (ep.download_url) {
      window.open(ep.download_url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="min-h-screen bg-[#060608] text-white pb-28">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#060608]/80 backdrop-blur-xl border-b border-amber-500/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link
            href="/movies"
            className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-300 hover:text-amber-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Rudi Cinema</span>
          </Link>

          <Link href="/movies" className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-white">
            <Clapperboard className="w-4 h-4 text-amber-400" />
            <span>
              CHIDY<span className="text-amber-400">CINEMA</span>
            </span>
          </Link>
        </div>
      </header>

      {/* Backdrop Banner */}
      <div className="relative w-full h-[260px] sm:h-[380px] overflow-hidden">
        <img
          src={movie.backdrop_url || movie.poster_url}
          alt={movie.title}
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/50 to-transparent" />
      </div>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 -mt-32 sm:-mt-40 relative z-10 space-y-10">
        <div className="flex flex-col md:flex-row gap-6 sm:gap-8">
          {/* Portrait Poster */}
          <div className="w-[155px] sm:w-[210px] shrink-0 mx-auto md:mx-0">
            <div className="aspect-[2/3] rounded-2xl overflow-hidden border-2 border-amber-400/40 shadow-[0_0_40px_rgba(245,158,11,0.22)] bg-[#111]">
              <img
                src={movie.poster_url}
                alt={movie.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Info & CTAs */}
          <div className="flex-1 space-y-4 pt-2 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                {movie.type === 'series' ? 'SERIES' : 'SINGLE MOVIE'}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/15 text-stone-200 text-[10px] font-bold">
                {movie.quality}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/15 text-stone-200 text-[10px] font-bold">
                {movie.genre}
              </span>
              {movie.is_free ? (
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase">
                  BURE
                </span>
              ) : isFullUnlocked ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase">
                  <CheckCircle2 className="w-3 h-3" /> UMEFUNGUA
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-black">
                  <Crown className="w-3 h-3" /> {getMovieDisplayPrice(movie)}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-tight">
              {movie.title}
            </h1>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-stone-300 font-semibold">
              <span className="inline-flex items-center gap-1 text-amber-300 font-black">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {Number(movie.rating || 4.8).toFixed(1)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-amber-400/80" />
                {movie.year}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-400/80" />
                {movie.duration}
              </span>
              <span className="inline-flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-amber-400/80" />
                {movie.language}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-2xl">
              {movie.synopsis}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
              {movie.type === 'single' ? (
                <>
                  <button
                    onClick={() => setPlaying({})}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.35)] transition-all cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-black" />
                    <span>Tazama Sasa</span>
                  </button>

                  {movie.download_url && (
                    <button
                      onClick={handleSingleDownload}
                      className={`inline-flex items-center gap-2 px-5 py-3 rounded-full font-extrabold text-xs uppercase tracking-wider border transition-all cursor-pointer ${
                        isFullUnlocked
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-white/5 border-amber-400/30 text-amber-200 hover:bg-amber-500/15'
                      }`}
                    >
                      {isFullUnlocked ? <Download className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      <span>{isFullUnlocked ? 'Download' : `Download (${formatTZS(movie.price)})`}</span>
                    </button>
                  )}

                  {!isFullUnlocked && (
                    <button
                      onClick={() => setCheckout({})}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-300 font-black text-xs uppercase tracking-wider transition-all cursor-pointer"
                    >
                      <Crown className="w-4 h-4" />
                      <span>Lipia {formatTZS(movie.price)}</span>
                    </button>
                  )}
                </>
              ) : (
                !isFullUnlocked && (
                  <button
                    onClick={() =>
                      setCheckout({
                        seasonNumber: activeSeason?.season_number,
                        seasonTitle: activeSeason?.title,
                      })
                    }
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.35)] transition-all cursor-pointer"
                  >
                    <Crown className="w-4 h-4" />
                    <span>Fungua Series ({getMovieDisplayPrice(movie)})</span>
                  </button>
                )
              )}

              {movie.trailer_url && (
                <button
                  onClick={() => setPlaying({ trailer: true })}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-extrabold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  <Film className="w-4 h-4 text-amber-400" />
                  <span>Trailer</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── SERIES SEASONS & EPISODES ── */}
        {movie.type === 'series' && movie.seasons && movie.seasons.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-amber-400" />
                <h2 className="text-lg font-black uppercase tracking-tight">
                  Seasons &amp; Episodes
                </h2>
              </div>

              {/* Season Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto">
                {movie.seasons.map((s) => {
                  const active = s.season_number === activeSeason?.season_number;
                  return (
                    <button
                      key={s.season_number}
                      onClick={() => setActiveSeasonNum(s.season_number)}
                      className={`px-4 py-1.5 rounded-full text-xs font-black uppercase border transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-black border-amber-300'
                          : 'bg-white/5 border-white/10 text-stone-300 hover:border-amber-400/40'
                      }`}
                    >
                      Season {s.season_number}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeSeason && (
              <div className="space-y-3">
                {activeSeason.episodes.map((ep) => {
                  const epUnlocked = isMovieContentUnlocked(
                    movie,
                    ep,
                    activeSeason.season_number
                  );
                  const epPrice =
                    ep.price && ep.price > 0 ? ep.price : movie.episode_price || movie.price;

                  return (
                    <div
                      key={ep.id}
                      className="rounded-2xl bg-white/[0.03] hover:bg-white/[0.05] border border-white/10 hover:border-amber-400/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300 font-black text-sm flex items-center justify-center shrink-0">
                          {ep.episode_number}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-extrabold text-white truncate">
                              {ep.title}
                            </h3>
                            {ep.is_free ? (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[9px] font-black uppercase">
                                BURE
                              </span>
                            ) : epUnlocked ? (
                              <span className="px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[9px] font-black uppercase">
                                OPEN
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[9px] font-black">
                                {formatTZS(epPrice)}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-400 mt-0.5">
                            {ep.duration || '45m'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() =>
                            setPlaying({ episode: ep, seasonNumber: activeSeason.season_number })
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-xs font-black uppercase tracking-wider hover:brightness-110 transition-all cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-black" />
                          <span>Tazama</span>
                        </button>

                        {ep.download_url && (
                          <button
                            onClick={() => handleEpisodeDownload(ep, activeSeason.season_number)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold border transition-all cursor-pointer ${
                              epUnlocked
                                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                                : 'bg-white/5 border-white/15 text-stone-300 hover:border-amber-400/40'
                            }`}
                          >
                            {epUnlocked ? (
                              <Download className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )}
                            <span className="hidden sm:inline">Download</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Related Movies */}
        {related.length > 0 && (
          <section className="space-y-4 pt-4 border-t border-white/10">
            <h2 className="text-base font-black uppercase tracking-tight text-white">
              Movies Nyingine Utakazopenda
            </h2>
            <div className="flex gap-3.5 overflow-x-auto pb-2">
              {related.map((m) => (
                <Link
                  key={m.id}
                  href={`/movies/${m.id}`}
                  className="shrink-0 w-[130px] sm:w-[155px] space-y-1.5 group"
                >
                  <div className="aspect-[2/3] rounded-xl overflow-hidden border border-white/10 group-hover:border-amber-400/60 transition-all">
                    <img
                      src={m.poster_url}
                      alt={m.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <p className="text-xs font-bold text-stone-200 group-hover:text-amber-300 truncate">
                    {m.title}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Player Modal */}
      <MoviePlayerModal
        movie={playing ? movie : null}
        episode={playing?.episode}
        seasonNumber={playing?.seasonNumber}
        streamUrlOverride={playing?.trailer ? movie.trailer_url : undefined}
        titleOverride={playing?.trailer ? `${movie.title} — Trailer` : undefined}
        isUnlocked={
          Boolean(playing?.trailer) ||
          isMovieContentUnlocked(movie, playing?.episode, playing?.seasonNumber)
        }
        onClose={() => setPlaying(null)}
        onRequestPay={() => {
          const ep = playing?.episode;
          const sNum = playing?.seasonNumber;
          setPlaying(null);
          setCheckout({ episode: ep, seasonNumber: sNum, seasonTitle: activeSeason?.title });
        }}
      />

      {/* Checkout Modal */}
      <MovieCheckoutModal
        movie={checkout ? movie : null}
        episode={checkout?.episode}
        seasonNumber={checkout?.seasonNumber}
        seasonTitle={checkout?.seasonTitle}
        onClose={() => setCheckout(null)}
        onUnlocked={() => setUnlockTick((t) => t + 1)}
      />
    </div>
  );
}
