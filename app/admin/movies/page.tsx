'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Film,
  Plus,
  Edit3,
  Trash2,
  X,
  Crown,
  Gift,
  Sparkles,
  ExternalLink,
  Layers,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Save,
  Wrench,
  Power,
} from 'lucide-react';
import {
  MovieItem,
  MoviesSettings,
  DEFAULT_MOVIES_SETTINGS,
  MovieSeason,
  MovieEpisode,
  SeriesPackage,
  SeriesPricingMode,
  MOVIE_GENRES,
  MOVIE_LANGUAGES,
  MOVIE_QUALITIES,
  PREVIEW_SECONDS_DEFAULT,
  formatTZS,
  getMovieDisplayPrice,
} from '@/lib/movies';

function createEmptyMovie(): Partial<MovieItem> {
  return {
    title: '',
    synopsis: '',
    type: 'single',
    poster_url: '',
    backdrop_url: '',
    trailer_url: '',
    stream_url: '',
    download_url: '',
    genre: 'Action',
    language: 'Imetafsiriwa (Swahili)',
    year: new Date().getFullYear(),
    duration: '1h 50m',
    quality: '1080p',
    rating: 4.8,
    is_free: false,
    price: 1500,
    series_pricing_mode: 'both',
    series_packages: [
      { id: 'pkg-5', label: 'Kifurushi cha Kuanza', episodes_count: 5, price: 1000 },
      { id: 'pkg-10', label: 'Kifurushi cha Kati', episodes_count: 10, price: 1500 },
      { id: 'pkg-15', label: 'Kifurushi Kikubwa', episodes_count: 15, price: 2000 },
    ],
    episode_price: 1000,
    season_price: 3000,
    preview_seconds: PREVIEW_SECONDS_DEFAULT,
    is_featured: false,
    is_trending: true,
    status: 'published',
    seasons: [],
  };
}

export default function AdminMoviesPage() {
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [settings, setSettings] = useState<MoviesSettings>(DEFAULT_MOVIES_SETTINGS);
  const [togglingMaintenance, setTogglingMaintenance] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'single' | 'series' | 'free' | 'paid'>('all');

  // Form modal
  const [editing, setEditing] = useState<Partial<MovieItem> | null>(null);
  const [isNew, setIsNew] = useState(false);

  const loadMovies = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/movies?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data?.success && Array.isArray(data.movies)) {
        setMovies(data.movies);
      }
      if (data?.settings && typeof data.settings === 'object') {
        setSettings({ ...DEFAULT_MOVIES_SETTINGS, ...data.settings });
      }
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.message || 'Imeshindikana kupakia movies.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMovies();
  }, []);

  const flash = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const handleToggleMaintenance = async () => {
    const nextVal = !settings.maintenance_mode;
    setTogglingMaintenance(true);
    try {
      const res = await fetch('/api/admin/movies', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maintenance_mode: nextVal,
          maintenance_title: settings.maintenance_title,
          maintenance_message: settings.maintenance_message,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Imeshindikana kubadili Maintenance Mode.');
      }
      setSettings(data.settings);
      flash(
        'ok',
        nextVal
          ? 'Maintenance Mode IMEWASHWA — Ukurasa wa Movies umefungwa kwa wateja.'
          : 'Maintenance Mode IMEZIMWA — Ukurasa wa Movies umerudi hewani!'
      );
    } catch (err: any) {
      flash('err', err?.message || 'Imeshindikana kubadili hali.');
    } finally {
      setTogglingMaintenance(false);
    }
  };

  const stats = useMemo(() => {
    return {
      total: movies.length,
      single: movies.filter((m) => m.type === 'single').length,
      series: movies.filter((m) => m.type === 'series').length,
      free: movies.filter((m) => m.is_free).length,
      paid: movies.filter((m) => !m.is_free).length,
    };
  }, [movies]);

  const visibleMovies = useMemo(() => {
    return movies.filter((m) => {
      if (filterType === 'single') return m.type === 'single';
      if (filterType === 'series') return m.type === 'series';
      if (filterType === 'free') return m.is_free;
      if (filterType === 'paid') return !m.is_free;
      return true;
    });
  }, [movies, filterType]);

  const openCreate = () => {
    setIsNew(true);
    setEditing(createEmptyMovie());
  };

  const openEdit = (movie: MovieItem) => {
    setIsNew(false);
    setEditing(JSON.parse(JSON.stringify(movie)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim()) {
      flash('err', 'Tafadhali andika jina la movie au series.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/movies', {
        method: isNew ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'Imeshindikana kuhifadhi.');
      }
      setMovies(data.movies);
      setEditing(null);
      flash('ok', isNew ? 'Movie imeongezwa kikamilifu!' : 'Marekebisho yamehifadhiwa!');
    } catch (err: any) {
      flash('err', err?.message || 'Kuna hitilafu imetokea.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (movie: MovieItem) => {
    if (!confirm(`Una uhakika unataka kufuta "${movie.title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/movies?id=${encodeURIComponent(movie.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data?.success && Array.isArray(data.movies)) {
        setMovies(data.movies);
        flash('ok', `"${movie.title}" imefutwa.`);
      }
    } catch {
      flash('err', 'Imeshindikana kufuta movie.');
    }
  };

  const toggleFreePaid = async (movie: MovieItem) => {
    const nextFree = !movie.is_free;
    try {
      const res = await fetch('/api/admin/movies', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: movie.id,
          is_free: nextFree,
          price: nextFree ? 0 : movie.price > 0 ? movie.price : 1500,
        }),
      });
      const data = await res.json();
      if (data?.success && Array.isArray(data.movies)) {
        setMovies(data.movies);
        flash('ok', `${movie.title} sasa ni ${nextFree ? 'BURE' : 'YA KULIPIA'}.`);
      }
    } catch {
      flash('err', 'Imeshindikana kubadili hali.');
    }
  };

  // Series Packages (Vifurushi) Helpers
  const addPackage = () => {
    if (!editing) return;
    const pkgs: SeriesPackage[] = [...(editing.series_packages || [])];
    pkgs.push({
      id: `pkg-${Date.now()}`,
      label: '',
      episodes_count: 5,
      price: 1000,
    });
    setEditing({ ...editing, series_packages: pkgs });
  };

  const updatePackage = (idx: number, patch: Partial<SeriesPackage>) => {
    if (!editing) return;
    const pkgs = [...(editing.series_packages || [])];
    pkgs[idx] = { ...pkgs[idx], ...patch };
    setEditing({ ...editing, series_packages: pkgs });
  };

  const removePackage = (idx: number) => {
    if (!editing) return;
    const pkgs = (editing.series_packages || []).filter((_, i) => i !== idx);
    setEditing({ ...editing, series_packages: pkgs });
  };

  // Series Builder Helpers
  const addSeason = () => {
    if (!editing) return;
    const seasons = [...(editing.seasons || [])];
    const nextNum = seasons.length + 1;
    seasons.push({
      season_number: nextNum,
      title: `Season ${nextNum}`,
      price: editing.season_price || 3000,
      episodes: [],
    });
    setEditing({ ...editing, seasons });
  };

  const removeSeason = (sIdx: number) => {
    if (!editing) return;
    const seasons = (editing.seasons || []).filter((_, i) => i !== sIdx);
    setEditing({ ...editing, seasons });
  };

  const addEpisode = (sIdx: number) => {
    if (!editing) return;
    const seasons = [...(editing.seasons || [])];
    const season = { ...seasons[sIdx] };
    const eps = [...(season.episodes || [])];
    const epNum = eps.length + 1;
    eps.push({
      id: `ep-${Date.now()}-${epNum}`,
      episode_number: epNum,
      title: `Episode ${epNum}`,
      duration: '45m',
      stream_url: '',
      download_url: '',
      is_free: epNum === 1,
      price: editing.episode_price || 1000,
    });
    season.episodes = eps;
    seasons[sIdx] = season;
    setEditing({ ...editing, seasons });
  };

  const updateEpisode = (sIdx: number, eIdx: number, patch: Partial<MovieEpisode>) => {
    if (!editing) return;
    const seasons = [...(editing.seasons || [])];
    const season = { ...seasons[sIdx] };
    const eps = [...season.episodes];
    eps[eIdx] = { ...eps[eIdx], ...patch };
    season.episodes = eps;
    seasons[sIdx] = season;
    setEditing({ ...editing, seasons });
  };

  const removeEpisode = (sIdx: number, eIdx: number) => {
    if (!editing) return;
    const seasons = [...(editing.seasons || [])];
    const season = { ...seasons[sIdx] };
    season.episodes = season.episodes.filter((_, i) => i !== eIdx);
    seasons[sIdx] = season;
    setEditing({ ...editing, seasons });
  };

  return (
    <div className="space-y-6 text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400/25 to-yellow-600/15 border border-amber-400/40 flex items-center justify-center text-amber-400">
            <Film className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">
              Movies &amp; Series <span className="text-amber-400">VIP CMS</span>
            </h1>
            <p className="text-xs text-slate-400">
              Dhibiti single movies, series, preview ya dakika 5, na bei za bure / kulipia.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/movies"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-extrabold text-amber-300 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Fungua Cinema</span>
          </Link>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-black text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(245,158,11,0.3)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ongeza Movie</span>
          </button>
        </div>
      </div>

      {/* Notice Banner */}
      {notice && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-2xl border text-xs font-bold ${
            notice.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
          }`}
        >
          {notice.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* ── MAINTENANCE MODE SWITCH ── */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
          settings.maintenance_mode
            ? 'bg-amber-500/15 border-amber-400/60 shadow-[0_0_25px_rgba(245,158,11,0.2)]'
            : 'bg-slate-900/90 border-slate-800'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              settings.maintenance_mode
                ? 'bg-amber-400 text-black'
                : 'bg-slate-800 text-emerald-400 border border-slate-700'
            }`}
          >
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-black uppercase text-white tracking-tight">
                Maintenance Mode (Ukurasa wa Movies)
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                  settings.maintenance_mode
                    ? 'bg-amber-400 text-black'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}
              >
                {settings.maintenance_mode ? 'IMEWASHWA (IMEFUNGWA)' : 'IKO HEWANI (LIVE)'}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {settings.maintenance_mode
                ? 'Wateja wanaona ujumbe wa maboresho badala ya movies. Zima swichi ukirudi!'
                : 'Washa swichi hii kufunga ukurasa wa Movies kwa muda wakati unafanya marekebisho.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleMaintenance}
          disabled={togglingMaintenance}
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-wider transition-all shrink-0 cursor-pointer disabled:opacity-60 ${
            settings.maintenance_mode
              ? 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_20px_rgba(16,185,129,0.3)]'
              : 'bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-black shadow-[0_0_20px_rgba(245,158,11,0.3)]'
          }`}
        >
          {togglingMaintenance ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Power className="w-4 h-4" />
          )}
          <span>{settings.maintenance_mode ? 'Zima Maintenance' : 'Washa Maintenance'}</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Jumla', val: stats.total, color: 'text-white', span: 'col-span-2 sm:col-span-1' },
          { label: 'Single', val: stats.single, color: 'text-amber-300', span: '' },
          { label: 'Series', val: stats.series, color: 'text-yellow-300', span: '' },
          { label: 'Bure', val: stats.free, color: 'text-emerald-300', span: '' },
          { label: 'Za Kulipia', val: stats.paid, color: 'text-amber-400', span: '' },
        ].map((s) => (
          <div
            key={s.label}
            className={`rounded-2xl bg-slate-900/90 border border-slate-800 p-4 text-center ${s.span}`}
          >
            <div className={`text-2xl font-black ${s.color}`}>{s.val}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
              {s.label}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all', label: 'Zote' },
          { id: 'single', label: 'Single Movies' },
          { id: 'series', label: 'Series' },
          { id: 'paid', label: 'Za Kulipia' },
          { id: 'free', label: 'Za Bure' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilterType(f.id as any)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition-all cursor-pointer ${
              filterType === f.id
                ? 'bg-amber-400 text-black border-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-amber-500/40'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Movies List */}
      {loading ? (
        <div className="py-16 flex flex-col items-center gap-2 text-slate-400 text-xs font-bold">
          <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
          <span>Inapakia catalog...</span>
        </div>
      ) : visibleMovies.length === 0 ? (
        <div className="rounded-3xl bg-slate-900/60 border border-slate-800 p-12 text-center space-y-3">
          <Film className="w-10 h-10 text-amber-400/50 mx-auto" />
          <p className="text-sm font-bold text-slate-200">Hakuna movie kwenye kundi hili.</p>
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-amber-400 text-black text-xs font-black uppercase cursor-pointer"
          >
            Ongeza Movie ya Kwanza
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleMovies.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 p-4 flex gap-4 transition-all"
            >
              <div className="w-20 h-28 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shrink-0">
                {m.poster_url ? (
                  <img src={m.poster_url} alt={m.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-600">
                    <Film className="w-6 h-6" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 text-[9px] font-black uppercase">
                      {m.type === 'series' ? 'SERIES' : 'SINGLE'}
                    </span>
                    {m.is_featured && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[9px] font-black uppercase">
                        <Sparkles className="w-2.5 h-2.5" /> HERO
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${
                        m.status === 'published'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-slate-700 text-slate-300'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <h3 className="text-sm font-black text-white truncate">{m.title}</h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    {m.genre} • {m.year} • {getMovieDisplayPrice(m)}
                  </p>
                  {!m.is_free && (
                    <p className="text-[10px] text-amber-400/90 font-semibold mt-0.5 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Preview: {Math.round((m.preview_seconds || 300) / 60)} min
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => toggleFreePaid(m)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase border transition-all cursor-pointer ${
                      m.is_free
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                    }`}
                    title="Bonyeza kubadili Bure / Ya Kulipia"
                  >
                    {m.is_free ? <Gift className="w-3 h-3" /> : <Crown className="w-3 h-3" />}
                    <span>{m.is_free ? 'Bure' : 'Kulipia'}</span>
                  </button>

                  <button
                    onClick={() => openEdit(m)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>

                  <Link
                    href={`/movies/${m.id}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[10px] font-bold"
                  >
                    <ExternalLink className="w-3 h-3" /> Angalia
                  </Link>

                  <button
                    onClick={() => handleDelete(m)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[10px] font-bold cursor-pointer ml-auto"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── ADD / EDIT MODAL ── */}
      {editing && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overscroll-contain">
          <div className="w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-3xl bg-[#0c101a] border border-amber-500/35 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
              <div>
                <h2 className="text-base font-black uppercase text-white">
                  {isNew ? 'Ongeza Movie / Series Mpya' : `Hariri: ${editing.title}`}
                </h2>
                <p className="text-[11px] text-amber-400/90 font-semibold">
                  Weka maelezo, media links, hali ya bure/kulipia, na bei.
                </p>
              </div>
              <button
                onClick={() => setEditing(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSave} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-6">
              {/* Type Selector */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'single', label: 'Single Movie', sub: 'Filamu moja tu', icon: Film },
                  { id: 'series', label: 'Series', sub: 'Seasons & Episodes', icon: Layers },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = editing.type === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEditing({ ...editing, type: opt.id as any })}
                      className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-500/15 border-amber-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${active ? 'text-amber-400' : 'text-slate-500'}`} />
                      <div>
                        <div className="text-xs font-black uppercase">{opt.label}</div>
                        <div className="text-[10px] opacity-80">{opt.sub}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">Jina la Movie / Series *</label>
                  <input
                    type="text"
                    required
                    value={editing.title || ''}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="Mf. Shadow Protocol: Dar Night"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">Maelezo (Synopsis)</label>
                  <textarea
                    rows={3}
                    value={editing.synopsis || ''}
                    onChange={(e) => setEditing({ ...editing, synopsis: e.target.value })}
                    placeholder="Andika maelezo mafupi ya kuvutia..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">Genre</label>
                  <select
                    value={editing.genre || 'Action'}
                    onChange={(e) => setEditing({ ...editing, genre: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white"
                  >
                    {MOVIE_GENRES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">Lugha / Tafsiri</label>
                  <select
                    value={editing.language || 'Imetafsiriwa (Swahili)'}
                    onChange={(e) => setEditing({ ...editing, language: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white"
                  >
                    {MOVIE_LANGUAGES.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">Mwaka</label>
                  <input
                    type="number"
                    value={editing.year || 2026}
                    onChange={(e) => setEditing({ ...editing, year: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">Muda (mf. 2h 10m)</label>
                  <input
                    type="text"
                    value={editing.duration || ''}
                    onChange={(e) => setEditing({ ...editing, duration: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">Ubora</label>
                  <select
                    value={editing.quality || '1080p'}
                    onChange={(e) => setEditing({ ...editing, quality: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white"
                  >
                    {MOVIE_QUALITIES.map((q) => (
                      <option key={q} value={q}>{q}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">Rating (1-5)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    value={editing.rating ?? 4.8}
                    onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white"
                  />
                </div>
              </div>

              {/* Media URLs */}
              <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                  Picha &amp; Trailer
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-300">Poster URL (Wima 2:3)</label>
                    <input
                      type="url"
                      value={editing.poster_url || ''}
                      onChange={(e) => setEditing({ ...editing, poster_url: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-300">Backdrop URL (Pana 16:9)</label>
                    <input
                      type="url"
                      value={editing.backdrop_url || ''}
                      onChange={(e) => setEditing({ ...editing, backdrop_url: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-bold text-slate-300">Trailer URL (YouTube au MP4)</label>
                    <input
                      type="url"
                      value={editing.trailer_url || ''}
                      onChange={(e) => setEditing({ ...editing, trailer_url: e.target.value })}
                      placeholder="https://youtube.com/watch?v=..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Monetization Section */}
              <div className="rounded-2xl bg-amber-500/[0.06] border border-amber-500/35 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                      Malipo &amp; Preview (Dakika 5)
                    </h3>
                    <p className="text-[10px] text-slate-400">
                      Washa Bure au Ya Kulipia na weka bei unayotaka.
                    </p>
                  </div>

                  {/* Free / Paid Toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        is_free: !editing.is_free,
                        price: !editing.is_free ? 0 : editing.price || 1500,
                      })
                    }
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black uppercase border transition-all cursor-pointer ${
                      editing.is_free
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-amber-400 text-black border-amber-300'
                    }`}
                  >
                    {editing.is_free ? <Gift className="w-4 h-4" /> : <Crown className="w-4 h-4" />}
                    <span>{editing.is_free ? 'BURE (FREE)' : 'YA KULIPIA (PAID)'}</span>
                  </button>
                </div>

                {!editing.is_free && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-300">
                        Muda wa kucheza kabla ya kufunga (Dakika — haionekani kwa mteja)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={Math.round((editing.preview_seconds || 300) / 60)}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            preview_seconds: Math.max(1, Number(e.target.value)) * 60,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-amber-500/30 text-xs text-white"
                      />
                    </div>

                    {editing.type === 'single' ? (
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-amber-300">
                          Bei ya Movie Hii (TSh)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editing.price || 0}
                          onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                          className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-amber-500/40 text-xs text-white font-bold"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-amber-300">
                            Mtindo wa Bei ya Series
                          </label>
                          <select
                            value={editing.series_pricing_mode || 'both'}
                            onChange={(e) =>
                              setEditing({
                                ...editing,
                                series_pricing_mode: e.target.value as SeriesPricingMode,
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-amber-500/30 text-xs text-white"
                          >
                            <option value="both">Zote (Episode / Season / Full)</option>
                            <option value="per_episode">Kwa Episode tu</option>
                            <option value="per_season">Kwa Season tu</option>
                            <option value="full_series">Series Nzima (Bundle)</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-300">Bei ya Episode 1 (TSh)</label>
                          <input
                            type="number"
                            min={0}
                            value={editing.episode_price || 0}
                            onChange={(e) =>
                              setEditing({ ...editing, episode_price: Number(e.target.value) })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-300">Bei ya Season 1 (TSh)</label>
                          <input
                            type="number"
                            min={0}
                            value={editing.season_price || 0}
                            onChange={(e) =>
                              setEditing({ ...editing, season_price: Number(e.target.value) })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                          />
                        </div>
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-amber-300">
                            Bei ya Series Nzima / VIP Bundle (TSh)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={editing.price || 0}
                            onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-amber-500/40 text-xs text-white font-bold"
                          />
                        </div>

                        {/* Vifurushi vya Vipande (Bundles) */}
                        <div className="sm:col-span-2 pt-3 border-t border-amber-500/20 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h4 className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                                Vifurushi vya Vipande (mf. 1,000 = Vipande 5, 2,000 = Vipande 15)
                              </h4>
                              <p className="text-[10px] text-slate-400">
                                Mteja akibonyeza kulipia atachagua kifurushi anachotaka.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={addPackage}
                              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400 text-black text-[10px] font-black uppercase cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> Ongeza Kifurushi
                            </button>
                          </div>

                          <div className="space-y-2">
                            {(editing.series_packages || []).map((pkg, pIdx) => (
                              <div
                                key={pkg.id || pIdx}
                                className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end rounded-xl bg-slate-950 border border-amber-500/25 p-2.5"
                              >
                                <div className="col-span-1 sm:col-span-3">
                                  <label className="text-[9px] font-bold text-slate-400 block">Vipande</label>
                                  <input
                                    type="number"
                                    min={1}
                                    value={pkg.episodes_count}
                                    onChange={(e) =>
                                      updatePackage(pIdx, { episodes_count: Math.max(1, Number(e.target.value)) })
                                    }
                                    className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                                  />
                                </div>
                                <div className="col-span-1 sm:col-span-4">
                                  <label className="text-[9px] font-bold text-amber-300 block">Bei (TSh)</label>
                                  <input
                                    type="number"
                                    min={0}
                                    value={pkg.price}
                                    onChange={(e) =>
                                      updatePackage(pIdx, { price: Math.max(0, Number(e.target.value)) })
                                    }
                                    className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-xs font-bold text-amber-200"
                                  />
                                </div>
                                <div className="col-span-2 sm:col-span-4">
                                  <label className="text-[9px] font-bold text-slate-400 block">Jina (Hiari)</label>
                                  <input
                                    type="text"
                                    value={pkg.label || ''}
                                    onChange={(e) => updatePackage(pIdx, { label: e.target.value })}
                                    placeholder="Mf. Kifurushi cha Kati"
                                    className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                                  />
                                </div>
                                <div className="col-span-2 sm:col-span-1 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => removePackage(pIdx)}
                                    className="inline-flex items-center gap-1 p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer text-[10px] font-bold"
                                    title="Futa kifurushi"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span className="sm:hidden">Futa</span>
                                  </button>
                                </div>
                              </div>
                            ))}
                            {(editing.series_packages || []).length === 0 && (
                              <p className="text-[10px] text-slate-500 italic">
                                Hakuna vifurushi bado — bonyeza &quot;Ongeza Kifurushi&quot; kuweka bei kama 1,000 = Vipande 5.
                              </p>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Single Movie Links */}
              {editing.type === 'single' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-300">
                      Stream URL (MP4 / YouTube / Drive)
                    </label>
                    <input
                      type="url"
                      value={editing.stream_url || ''}
                      onChange={(e) => setEditing({ ...editing, stream_url: e.target.value })}
                      placeholder="https://.../movie.mp4"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-300">Download URL</label>
                    <input
                      type="url"
                      value={editing.download_url || ''}
                      onChange={(e) => setEditing({ ...editing, download_url: e.target.value })}
                      placeholder="https://.../download"
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
              ) : (
                /* Series Seasons & Episodes Builder */
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-amber-300">
                      Seasons &amp; Episodes
                    </h3>
                    <button
                      type="button"
                      onClick={addSeason}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[11px] font-black cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Ongeza Season
                    </button>
                  </div>

                  {(editing.seasons || []).map((season: MovieSeason, sIdx: number) => (
                    <div
                      key={sIdx}
                      className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="text"
                          value={season.title}
                          onChange={(e) => {
                            const next = [...(editing.seasons || [])];
                            next[sIdx] = { ...next[sIdx], title: e.target.value };
                            setEditing({ ...editing, seasons: next });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => addEpisode(sIdx)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-black cursor-pointer"
                          >
                            + Episode
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSeason(sIdx)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 text-[10px] font-black cursor-pointer"
                          >
                            Futa Season
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {season.episodes.map((ep, eIdx) => (
                          <div
                            key={ep.id}
                            className="rounded-xl bg-slate-950 border border-slate-800 p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                          >
                            <input
                              type="text"
                              value={ep.title}
                              onChange={(e) => updateEpisode(sIdx, eIdx, { title: e.target.value })}
                              placeholder="Jina la Episode"
                              className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                            />
                            <input
                              type="url"
                              value={ep.stream_url}
                              onChange={(e) => updateEpisode(sIdx, eIdx, { stream_url: e.target.value })}
                              placeholder="Stream URL"
                              className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                            />
                            <input
                              type="url"
                              value={ep.download_url || ''}
                              onChange={(e) => updateEpisode(sIdx, eIdx, { download_url: e.target.value })}
                              placeholder="Download URL"
                              className="sm:col-span-3 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                            />
                            <div className="sm:col-span-3 flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => updateEpisode(sIdx, eIdx, { is_free: !ep.is_free })}
                                className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase cursor-pointer ${
                                  ep.is_free
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-amber-500/20 text-amber-300'
                                }`}
                              >
                                {ep.is_free ? 'BURE' : formatTZS(ep.price || editing.episode_price)}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeEpisode(sIdx, eIdx)}
                                className="p-1 rounded-lg bg-rose-500/15 text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Visibility Toggles */}
              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.is_featured)}
                    onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
                    className="accent-amber-400"
                  />
                  <span className="font-bold text-slate-200">Weka kwenye Hero Banner</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.is_trending)}
                    onChange={(e) => setEditing({ ...editing, is_trending: e.target.checked })}
                    className="accent-amber-400"
                  />
                  <span className="font-bold text-slate-200">Trending</span>
                </label>

                <select
                  value={editing.status || 'published'}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as 'published' | 'draft' })
                  }
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white ml-auto"
                >
                  <option value="published">Published (Ionekane)</option>
                  <option value="draft">Draft (Ficha)</option>
                </select>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Ghairi
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 text-black text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>{saving ? 'Inahifadhi...' : 'Hifadhi Movie'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
