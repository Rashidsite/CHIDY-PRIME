'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Lock,
  Crown,
  Download,
  Clock,
  AlertCircle,
  Play,
} from 'lucide-react';
import {
  MovieItem,
  MovieEpisode,
  PREVIEW_SECONDS_DEFAULT,
  parseStreamSource,
  formatSecondsMMSS,
  formatTZS,
} from '@/lib/movies';

interface MoviePlayerModalProps {
  movie: MovieItem | null;
  episode?: MovieEpisode | null;
  seasonNumber?: number;
  titleOverride?: string;
  streamUrlOverride?: string;
  downloadUrlOverride?: string;
  isUnlocked: boolean;
  onClose: () => void;
  onRequestPay: () => void;
}

export default function MoviePlayerModal({
  movie,
  episode,
  seasonNumber,
  titleOverride,
  streamUrlOverride,
  downloadUrlOverride,
  isUnlocked,
  onClose,
  onRequestPay,
}: MoviePlayerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewLimit = useMemo(
    () => (movie?.preview_seconds && movie.preview_seconds > 0 ? movie.preview_seconds : PREVIEW_SECONDS_DEFAULT),
    [movie]
  );

  const [elapsed, setElapsed] = useState(0);
  const [lockedOut, setLockedOut] = useState(false);

  const effectiveUrl = streamUrlOverride || episode?.stream_url || movie?.stream_url || '';
  const effectiveDownload =
    downloadUrlOverride || episode?.download_url || movie?.download_url || '';
  const parsed = useMemo(() => parseStreamSource(effectiveUrl), [effectiveUrl]);
  const displayTitle =
    titleOverride ||
    (episode
      ? `${movie?.title} — S${seasonNumber ?? 1}E${episode.episode_number}: ${episode.title}`
      : movie?.title || '');

  // Reset state whenever content changes or user unlocks it
  useEffect(() => {
    setElapsed(0);
    setLockedOut(false);
  }, [movie?.id, episode?.id, isUnlocked, effectiveUrl]);

  // Enforce preview limit for iframe / YouTube streams
  useEffect(() => {
    if (!movie || isUnlocked || lockedOut || parsed.kind === 'video' || parsed.kind === 'none') {
      return;
    }

    const timer = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= previewLimit) {
          setLockedOut(true);
          clearInterval(timer);
          return previewLimit;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [movie, isUnlocked, lockedOut, parsed.kind, previewLimit]);

  // Escape key closes modal
  useEffect(() => {
    if (!movie) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [movie, onClose]);

  if (!movie) return null;

  const remaining = Math.max(0, previewLimit - elapsed);
  const previewMinutes = Math.round(previewLimit / 60);

  const handleVideoTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || isUnlocked) return;
    const current = vid.currentTime;
    setElapsed(current);
    if (current >= previewLimit) {
      vid.pause();
      vid.currentTime = previewLimit;
      setLockedOut(true);
    }
  };

  const handleVideoSeeked = () => {
    const vid = videoRef.current;
    if (!vid || isUnlocked) return;
    if (vid.currentTime >= previewLimit) {
      vid.pause();
      vid.currentTime = previewLimit;
      setElapsed(previewLimit);
      setLockedOut(true);
    }
  };

  const handleDownloadClick = () => {
    if (!isUnlocked) {
      onRequestPay();
      return;
    }
    if (!effectiveDownload) return;
    window.open(effectiveDownload, '_blank', 'noopener,noreferrer');
  };

  const displayPrice =
    movie.type === 'series' && episode?.price && episode.price > 0
      ? formatTZS(episode.price)
      : movie.type === 'series' && movie.episode_price && movie.episode_price > 0
      ? `Kuanzia ${formatTZS(movie.episode_price)}`
      : formatTZS(movie.price);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[110] flex flex-col bg-black/95 backdrop-blur-lg">
        {/* Top Cinema Control Bar */}
        <div className="flex items-center justify-between gap-3 px-4 md:px-6 py-3.5 bg-gradient-to-b from-black/90 to-transparent border-b border-amber-500/15 shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-400">
              {isUnlocked ? 'ChidyPrime Cinema • Full Access' : `Free Preview • Dakika ${previewMinutes}`}
            </p>
            <h3 className="text-sm md:text-base font-black text-white truncate">
              {displayTitle}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Live Preview Countdown Badge */}
            {!isUnlocked && !lockedOut && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-xs font-black tabular-nums">
                <Clock className="w-3.5 h-3.5 animate-pulse" />
                <span className="hidden sm:inline">Preview:</span>
                <span>{formatSecondsMMSS(remaining)}</span>
              </div>
            )}

            {/* Pay button while in preview */}
            {!isUnlocked && !lockedOut && (
              <button
                onClick={onRequestPay}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-xs font-black uppercase tracking-wider hover:brightness-110 transition-all cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Lipia ({displayPrice})</span>
              </button>
            )}

            {/* Download */}
            {effectiveDownload && (
              <button
                onClick={handleDownloadClick}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border transition-all cursor-pointer ${
                  isUnlocked
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-white/5 border-white/15 text-stone-300 hover:border-amber-400/50 hover:text-amber-300'
                }`}
                title={isUnlocked ? 'Download Movie' : 'Lipia ili u-download'}
              >
                {isUnlocked ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span className="hidden md:inline">Download</span>
              </button>
            )}

            <button
              onClick={onClose}
              aria-label="Funga Player"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Player Stage */}
        <div className="relative flex-1 flex items-center justify-center p-2 md:p-6 overflow-hidden">
          <div className="relative w-full max-w-5xl aspect-video rounded-2xl overflow-hidden bg-black border border-amber-500/25 shadow-[0_0_60px_rgba(0,0,0,0.9)]">
            {parsed.kind === 'none' ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 gap-2 p-6 text-center">
                <AlertCircle className="w-8 h-8 text-amber-400" />
                <p className="text-sm font-bold text-white">Link ya video haijawekwa bado.</p>
                <p className="text-xs text-stone-400">
                  Admin anaweza kuongeza Stream URL kwenye sehemu ya Admin Movies.
                </p>
              </div>
            ) : lockedOut ? (
              /* Backdrop dimmed behind lock card */
              <div className="w-full h-full bg-black/90 relative">
                {(movie.backdrop_url || movie.poster_url) && (
                  <img
                    src={movie.backdrop_url || movie.poster_url}
                    alt={movie.title}
                    className="w-full h-full object-cover opacity-20 blur-sm"
                  />
                )}
              </div>
            ) : parsed.kind === 'video' ? (
              <video
                ref={videoRef}
                src={parsed.src}
                controls
                autoPlay
                playsInline
                controlsList={isUnlocked ? undefined : 'nodownload'}
                onTimeUpdate={handleVideoTimeUpdate}
                onSeeked={handleVideoSeeked}
                className="w-full h-full bg-black"
                poster={movie.backdrop_url || movie.poster_url}
              />
            ) : (
              <iframe
                src={parsed.src}
                title={displayTitle}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}

            {/* ── 5-MINUTE PREVIEW EXPIRED PAYWALL OVERLAY ── */}
            {lockedOut && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
              >
                <div className="max-w-md w-full rounded-3xl bg-[#0e0c09]/95 border border-amber-400/50 p-6 md:p-8 text-center space-y-4 shadow-[0_0_50px_rgba(245,158,11,0.28)]">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400/25 to-yellow-600/15 border border-amber-400/50 mx-auto flex items-center justify-center">
                    <Lock className="w-8 h-8 text-amber-400" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-amber-400">
                      Preview Imemalizika
                    </p>
                    <h4 className="text-xl font-black text-white leading-tight">
                      Muda wako wa dakika {previewMinutes} umeisha!
                    </h4>
                    <p className="text-xs text-stone-300 leading-relaxed">
                      Ili kuendelea kutazama <span className="text-amber-300 font-bold">{movie.title}</span> hadi mwisho pamoja na ku-download, tafadhali lipia sasa.
                    </p>
                  </div>

                  <button
                    onClick={onRequestPay}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Crown className="w-4 h-4" />
                    <span>Lipia Sasa ({displayPrice}) &amp; Endelea</span>
                  </button>

                  <button
                    onClick={onClose}
                    className="text-xs font-bold text-stone-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Rudi kwenye orodha ya Movies
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Bottom mobile pay bar during preview */}
        {!isUnlocked && !lockedOut && (
          <div className="sm:hidden px-4 pb-4 flex items-center justify-between gap-3 bg-gradient-to-t from-black to-transparent">
            <div className="text-[11px] text-stone-300 flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-amber-400" />
              <span>Preview: {formatSecondsMMSS(remaining)}</span>
            </div>
            <button
              onClick={onRequestPay}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-black text-xs font-black uppercase tracking-wider cursor-pointer"
            >
              Lipia ({displayPrice})
            </button>
          </div>
        )}
      </div>
    </AnimatePresence>
  );
}
