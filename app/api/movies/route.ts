import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  DEFAULT_MOVIES_CATALOG,
  DEFAULT_MOVIES_SETTINGS,
  MovieItem,
  MoviesSettings,
} from '@/lib/movies';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const CATALOG_KEY = 'movies_catalog_v1';
const SETTINGS_KEY = 'movies_settings_v1';

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
};

export async function GET() {
  try {
    const supabase = createAdminClient();
    const [siteRes, storeRes] = await Promise.allSettled([
      supabase.from('site_settings').select('key, value').in('key', [CATALOG_KEY, SETTINGS_KEY]),
      supabase.from('store_settings').select('key, value').in('key', [CATALOG_KEY, SETTINGS_KEY]),
    ]);

    const merged: Record<string, any> = {};
    if (siteRes.status === 'fulfilled' && Array.isArray(siteRes.value.data)) {
      siteRes.value.data.forEach((r) => {
        merged[r.key] = r.value;
      });
    }
    // Prefer store_settings only for keys not already set (or if site_settings failed)
    if (storeRes.status === 'fulfilled' && Array.isArray(storeRes.value.data)) {
      storeRes.value.data.forEach((r) => {
        if (merged[r.key] === undefined) {
          merged[r.key] = r.value;
        }
      });
    }

    const catalog: MovieItem[] =
      Array.isArray(merged[CATALOG_KEY]) && merged[CATALOG_KEY].length > 0
        ? merged[CATALOG_KEY]
        : DEFAULT_MOVIES_CATALOG;

    const settings: MoviesSettings =
      merged[SETTINGS_KEY] && typeof merged[SETTINGS_KEY] === 'object'
        ? { ...DEFAULT_MOVIES_SETTINGS, ...merged[SETTINGS_KEY] }
        : { ...DEFAULT_MOVIES_SETTINGS };

    const published = catalog.filter((m) => m.status === 'published');

    return NextResponse.json(
      {
        success: true,
        movies: published,
        settings,
        source: Array.isArray(merged[CATALOG_KEY]) ? 'database' : 'defaults',
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      {
        success: true,
        movies: DEFAULT_MOVIES_CATALOG.filter((m) => m.status === 'published'),
        settings: DEFAULT_MOVIES_SETTINGS,
        source: 'defaults',
        warning: err?.message,
      },
      { headers: NO_CACHE_HEADERS }
    );
  }
}
