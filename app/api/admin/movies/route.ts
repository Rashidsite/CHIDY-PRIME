import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { broadcastStorefrontChange } from '@/lib/realtime-broadcast';
import {
  DEFAULT_MOVIES_CATALOG,
  DEFAULT_MOVIES_SETTINGS,
  MovieItem,
  MoviesSettings,
  PREVIEW_SECONDS_DEFAULT,
} from '@/lib/movies';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const SETTINGS_KEY = 'movies_catalog_v1';
const MOVIES_SETTINGS_KEY = 'movies_settings_v1';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

async function readMoviesSettings(): Promise<MoviesSettings> {
  try {
    const supabase = createAdminClient();
    const { data: siteRow } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', MOVIES_SETTINGS_KEY)
      .maybeSingle();

    if (siteRow?.value && typeof siteRow.value === 'object') {
      return { ...DEFAULT_MOVIES_SETTINGS, ...siteRow.value };
    }

    const { data: storeRow } = await supabase
      .from('store_settings')
      .select('value')
      .eq('key', MOVIES_SETTINGS_KEY)
      .maybeSingle();

    if (storeRow?.value && typeof storeRow.value === 'object') {
      return { ...DEFAULT_MOVIES_SETTINGS, ...storeRow.value };
    }
  } catch {}
  return { ...DEFAULT_MOVIES_SETTINGS };
}

async function saveMoviesSettings(settings: MoviesSettings) {
  const supabase = createAdminClient();
  const payload = { key: MOVIES_SETTINGS_KEY, value: settings };

  let savedToAny = false;
  let lastError = '';

  const siteRes = await supabase
    .from('site_settings')
    .upsert(payload, { onConflict: 'key' });
  if (!siteRes.error) {
    savedToAny = true;
  } else {
    lastError = siteRes.error.message;
  }

  const storeRes = await supabase
    .from('store_settings')
    .upsert(payload, { onConflict: 'key' });
  if (!storeRes.error) {
    savedToAny = true;
  } else if (!lastError) {
    lastError = storeRes.error.message;
  }

  if (!savedToAny) {
    throw new Error(lastError || 'Failed to save movies settings to database');
  }

  try {
    await broadcastStorefrontChange('STORE_SETTINGS_UPDATED', {
      key: MOVIES_SETTINGS_KEY,
      value: settings,
    });
  } catch {}
}

async function readMoviesCatalog(): Promise<MovieItem[]> {
  try {
    const supabase = createAdminClient();
    const { data } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    if (Array.isArray(data?.value)) {
      return data.value as MovieItem[];
    }
  } catch (err) {
    console.warn('Failed to read movies_catalog_v1:', err);
  }
  return DEFAULT_MOVIES_CATALOG;
}

async function saveMoviesCatalog(catalog: MovieItem[]) {
  const supabase = createAdminClient();
  const payload = { key: SETTINGS_KEY, value: catalog };
  const { error } = await supabase
    .from('site_settings')
    .upsert(payload, { onConflict: 'key' });

  if (error) {
    throw new Error(error.message);
  }

  // Mirror to store_settings if present (same pattern as CMS UI route)
  try {
    await supabase.from('store_settings').upsert(payload, { onConflict: 'key' });
  } catch {}
}

export async function GET() {
  try {
    const [movies, settings] = await Promise.all([
      readMoviesCatalog(),
      readMoviesSettings(),
    ]);
    return NextResponse.json({ success: true, movies, settings }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to load movies' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const current = await readMoviesSettings();
    const next: MoviesSettings = {
      ...current,
      maintenance_mode:
        body.maintenance_mode !== undefined
          ? Boolean(body.maintenance_mode)
          : current.maintenance_mode,
      maintenance_title:
        body.maintenance_title !== undefined
          ? String(body.maintenance_title)
          : current.maintenance_title,
      maintenance_message:
        body.maintenance_message !== undefined
          ? String(body.maintenance_message)
          : current.maintenance_message,
    };

    await saveMoviesSettings(next);
    return NextResponse.json({ success: true, settings: next }, { headers: NO_CACHE_HEADERS });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update settings' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const catalog = await readMoviesCatalog();

    const now = new Date().toISOString();
    const newMovie: MovieItem = {
      id: body.id || `movie-${Date.now()}`,
      title: String(body.title || 'Untitled Movie').trim(),
      synopsis: String(body.synopsis || '').trim(),
      type: body.type === 'series' ? 'series' : 'single',
      poster_url: String(body.poster_url || '').trim(),
      backdrop_url: String(body.backdrop_url || '').trim(),
      trailer_url: String(body.trailer_url || '').trim(),
      stream_url: String(body.stream_url || '').trim(),
      download_url: String(body.download_url || '').trim(),
      genre: String(body.genre || 'Action'),
      language: String(body.language || 'Imetafsiriwa (Swahili)'),
      year: Number(body.year) || new Date().getFullYear(),
      duration: String(body.duration || (body.type === 'series' ? 'Season 1' : '1h 45m')),
      quality: String(body.quality || '1080p'),
      rating: Number(body.rating) || 4.8,
      is_free: Boolean(body.is_free),
      price: body.is_free ? 0 : Math.max(0, Number(body.price) || 0),
      series_pricing_mode: body.series_pricing_mode || 'both',
      episode_price: Math.max(0, Number(body.episode_price) || 0),
      season_price: Math.max(0, Number(body.season_price) || 0),
      preview_seconds: Math.max(30, Number(body.preview_seconds) || PREVIEW_SECONDS_DEFAULT),
      is_featured: Boolean(body.is_featured),
      is_trending: Boolean(body.is_trending),
      status: body.status === 'draft' ? 'draft' : 'published',
      seasons: Array.isArray(body.seasons) ? body.seasons : [],
      created_at: now,
      updated_at: now,
    };

    // Only one featured hero at a time if requested
    const updatedCatalog = newMovie.is_featured
      ? [newMovie, ...catalog.map((m) => ({ ...m, is_featured: false }))]
      : [newMovie, ...catalog];

    await saveMoviesCatalog(updatedCatalog);

    return NextResponse.json({ success: true, movie: newMovie, movies: updatedCatalog });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to create movie' },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    if (!body?.id) {
      return NextResponse.json({ success: false, error: 'Movie ID is required' }, { status: 400 });
    }

    const catalog = await readMoviesCatalog();
    const index = catalog.findIndex((m) => m.id === body.id);
    if (index === -1) {
      return NextResponse.json({ success: false, error: 'Movie not found' }, { status: 404 });
    }

    const existing = catalog[index];
    const isFree = body.is_free !== undefined ? Boolean(body.is_free) : existing.is_free;

    const updated: MovieItem = {
      ...existing,
      ...body,
      id: existing.id,
      type: body.type === 'series' ? 'series' : body.type === 'single' ? 'single' : existing.type,
      is_free: isFree,
      price: isFree ? 0 : Math.max(0, Number(body.price ?? existing.price) || 0),
      episode_price: Math.max(0, Number(body.episode_price ?? existing.episode_price) || 0),
      season_price: Math.max(0, Number(body.season_price ?? existing.season_price) || 0),
      preview_seconds: Math.max(
        30,
        Number(body.preview_seconds ?? existing.preview_seconds) || PREVIEW_SECONDS_DEFAULT
      ),
      updated_at: new Date().toISOString(),
    };

    const nextCatalog = catalog.map((m, idx) => {
      if (idx === index) return updated;
      if (updated.is_featured) return { ...m, is_featured: false };
      return m;
    });

    await saveMoviesCatalog(nextCatalog);
    return NextResponse.json({ success: true, movie: updated, movies: nextCatalog });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update movie' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'Movie ID is required' }, { status: 400 });
    }

    const catalog = await readMoviesCatalog();
    const nextCatalog = catalog.filter((m) => m.id !== id);
    await saveMoviesCatalog(nextCatalog);

    return NextResponse.json({ success: true, movies: nextCatalog });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete movie' },
      { status: 500 }
    );
  }
}
