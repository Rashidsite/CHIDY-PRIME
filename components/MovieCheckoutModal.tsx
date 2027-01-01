'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Crown,
  Lock,
  CheckCircle2,
  Phone,
  ShieldCheck,
  Loader2,
  Film,
  Layers,
  Play,
  Download,
  Package,
} from 'lucide-react';
import {
  MovieItem,
  MovieEpisode,
  formatTZS,
  unlockMovieContent,
  isMovieContentUnlocked,
} from '@/lib/movies';

interface MovieCheckoutModalProps {
  movie: MovieItem | null;
  episode?: MovieEpisode | null;
  seasonNumber?: number;
  seasonTitle?: string;
  onClose: () => void;
  onUnlocked: () => void;
}

interface PurchaseOption {
  key: string;
  label: string;
  sublabel: string;
  amount: number;
  scope: 'movie' | 'season' | 'episode' | 'bundle';
  episodesCount?: number;
  badge?: string;
}

export default function MovieCheckoutModal({
  movie,
  episode,
  seasonNumber,
  seasonTitle,
  onClose,
  onUnlocked,
}: MovieCheckoutModalProps) {
  const [phone, setPhone] = useState('');
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const options = useMemo<PurchaseOption[]>(() => {
    if (!movie) return [];
    if (movie.type === 'single') {
      return [
        {
          key: 'full',
          label: 'Nunua Movie Nzima',
          sublabel: 'Tazama online bila kikomo + Download',
          amount: movie.price,
          scope: 'movie',
        },
      ];
    }

    const list: PurchaseOption[] = [];

    // 1. Series Episode Bundles (Vifurushi: mf. 1,000 = vipande 5, 2,000 = vipande 15)
    if (Array.isArray(movie.series_packages) && movie.series_packages.length > 0) {
      movie.series_packages.forEach((pkg, idx) => {
        if (pkg.price > 0 && pkg.episodes_count > 0) {
          list.push({
            key: `bundle-${pkg.id || idx}`,
            label: `${pkg.episodes_count} Vipande (Episodes ${pkg.episodes_count})`,
            sublabel: pkg.label
              ? `${pkg.label} • Stream + Download`
              : `Fungua vipande ${pkg.episodes_count} (Stream + Download)`,
            amount: pkg.price,
            scope: 'bundle',
            episodesCount: pkg.episodes_count,
            badge: idx === 0 ? 'MAARUFU' : undefined,
          });
        }
      });
    }

    const mode = movie.series_pricing_mode || 'both';

    // 2. Single episode option (if enabled)
    if ((mode === 'per_episode' || mode === 'both') && episode && !episode.is_free) {
      const epAmount = episode.price && episode.price > 0 ? episode.price : movie.episode_price || 0;
      if (epAmount > 0) {
        list.push({
          key: 'episode',
          label: `Episode ${episode.episode_number}: ${episode.title}`,
          sublabel: 'Fungua episode hii pekee (Stream + Download)',
          amount: epAmount,
          scope: 'episode',
        });
      }
    }

    // 3. Full season option
    if ((mode === 'per_season' || mode === 'both') && seasonNumber !== undefined) {
      const seasonObj = movie.seasons?.find((s) => s.season_number === seasonNumber);
      const sAmount =
        seasonObj?.price && seasonObj.price > 0 ? seasonObj.price : movie.season_price || 0;
      if (sAmount > 0) {
        list.push({
          key: 'season',
          label: seasonTitle || `Season ${seasonNumber} Nzima`,
          sublabel: 'Episodes zote za season hii (Stream + Download)',
          amount: sAmount,
          scope: 'season',
        });
      }
    }

    // 4. Full series VIP bundle
    if ((mode === 'full_series' || mode === 'both') && movie.price > 0) {
      list.push({
        key: 'full',
        label: 'Series Nzima (VIP Bundle)',
        sublabel: 'Fungua seasons & episodes zote za series hii',
        amount: movie.price,
        scope: 'movie',
        badge: 'VIP',
      });
    }

    if (list.length === 0) {
      list.push({
        key: 'full',
        label: 'Fungua Series Nzima',
        sublabel: 'Stream + Download bila kikomo',
        amount: movie.price || 1000,
        scope: 'movie',
      });
    }

    return list;
  }, [movie, episode, seasonNumber, seasonTitle]);

  const [selectedKey, setSelectedKey] = useState<string>('');

  useEffect(() => {
    if (options.length > 0) {
      setSelectedKey(options[0].key);
    }
    setDone(false);
    setError('');
  }, [movie?.id, options.length]);

  if (!movie) return null;

  const activeOption = options.find((o) => o.key === selectedKey) || options[0];

  const computeBundleEpisodeIds = (count: number): string[] => {
    const allEpisodes: { id: string; seasonNumber: number; ep: MovieEpisode }[] = [];
    (movie.seasons || []).forEach((s) => {
      (s.episodes || []).forEach((ep) => {
        allEpisodes.push({ id: ep.id, seasonNumber: s.season_number, ep });
      });
    });

    const locked = allEpisodes.filter(
      (item) => !isMovieContentUnlocked(movie, item.ep, item.seasonNumber)
    );

    if (locked.length === 0) return [];

    // Prioritize starting from the episode the user clicked, then wrap around
    if (episode) {
      const startIdx = locked.findIndex((i) => i.id === episode.id);
      if (startIdx >= 0) {
        const ordered = [...locked.slice(startIdx), ...locked.slice(0, startIdx)];
        return ordered.slice(0, count).map((i) => i.id);
      }
    }

    return locked.slice(0, count).map((i) => i.id);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanedPhone = phone.replace(/\s+/g, '');
    if (!cleanedPhone || cleanedPhone.length < 9) {
      setError('Tafadhali weka namba sahihi ya simu (mf. 0712345678).');
      return;
    }

    setProcessing(true);
    try {
      // Ready to wire with PressoPay / HarakaPay API
      await new Promise((resolve) => setTimeout(resolve, 1200));

      if (activeOption.scope === 'bundle' && activeOption.episodesCount) {
        const idsToUnlock = computeBundleEpisodeIds(activeOption.episodesCount);
        unlockMovieContent({
          movieId: movie.id,
          scope: 'bundle',
          episodeIds: idsToUnlock,
        });
      } else {
        unlockMovieContent({
          movieId: movie.id,
          scope: activeOption.scope,
          seasonNumber,
          episodeId: episode?.id,
        });
      }

      setDone(true);
      setTimeout(() => {
        onUnlocked();
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(err?.message || 'Malipo yameshindikana. Jaribu tena.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-[#0b0a09] border border-amber-500/40 shadow-[0_0_55px_rgba(217,170,58,0.22)] text-white"
        >
          {/* Top gold shimmer bar */}
          <div className="h-1 w-full bg-gradient-to-r from-amber-600 via-yellow-300 to-amber-600" />

          {/* Close */}
          <button
            onClick={onClose}
            aria-label="Funga"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-amber-200/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="p-6 space-y-5">
            {/* Header */}
            <div className="flex items-start gap-3.5 pr-8">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400/25 to-yellow-600/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Crown className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-400">
                  ChidyPrime Cinema VIP
                </p>
                <h3 className="text-lg font-black text-white leading-tight mt-0.5">
                  {movie.title}
                </h3>
                <p className="text-xs text-stone-400 mt-0.5 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <Play className="w-3 h-3 text-amber-400" /> Stream bila kikomo
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Download className="w-3 h-3 text-amber-400" /> Download
                  </span>
                </p>
              </div>
            </div>

            {done ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-400/40 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                </div>
                <h4 className="text-lg font-black text-white">Umefungua Kikamilifu!</h4>
                <p className="text-xs text-stone-400">
                  Sasa unaweza kuendelea kutazama na ku-download bila kikomo.
                </p>
              </div>
            ) : (
              <form onSubmit={handlePay} className="space-y-4">
                {/* Pricing Options / Vifurushi */}
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300/90">
                    {movie.type === 'series' ? 'Chagua Kifurushi cha Vipande' : 'Kifurushi'}
                  </p>
                  <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                    {options.map((opt) => {
                      const active = opt.key === activeOption.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setSelectedKey(opt.key)}
                          className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                            active
                              ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.18)]'
                              : 'bg-white/[0.03] border-white/10 hover:border-amber-500/40'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div
                              className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                                active ? 'bg-amber-400 text-black' : 'bg-white/5 text-amber-400'
                              }`}
                            >
                              {opt.scope === 'bundle' ? (
                                <Package className="w-3.5 h-3.5" />
                              ) : opt.scope === 'episode' ? (
                                <Play className="w-3.5 h-3.5" />
                              ) : opt.scope === 'season' ? (
                                <Layers className="w-3.5 h-3.5" />
                              ) : (
                                <Film className="w-3.5 h-3.5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-extrabold text-white truncate">
                                  {opt.label}
                                </span>
                                {opt.badge && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-black text-[8px] font-black uppercase">
                                    {opt.badge}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-400 leading-snug">
                                {opt.sublabel}
                              </div>
                            </div>
                          </div>
                          <span className="text-sm font-black text-amber-300 shrink-0">
                            {formatTZS(opt.amount)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Phone Input */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-300 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-amber-400" />
                    Namba ya Simu ya Malipo (M-Pesa / Tigo / Airtel)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Mf. 0712 345 678"
                    className="w-full px-4 py-3 rounded-2xl bg-black/60 border border-white/15 focus:border-amber-400 focus:outline-none text-sm font-semibold text-white placeholder:text-stone-600"
                    required
                  />
                </div>

                {error && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={processing}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.35)] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {processing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Inathibitisha Malipo...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Lipia {formatTZS(activeOption.amount)} &amp; Endelea</span>
                    </>
                  )}
                </button>

                <p className="text-[10px] text-stone-500 text-center flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-500/80" />
                  <span>Malipo salama • Utafunguliwa papo hapo</span>
                </p>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
