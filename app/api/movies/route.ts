import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  DEFAULT_MOVIES_CATALOG,
  DEFAULT_MOVIES_SETTINGS,
  MovieItem,
  MoviesSettings,
} from '@/lib/movies';

export const dynamic = 'force-dynamic';

const CATALOG_KEY = 'movies_catalog_v1';
const SETTINGS_KEY = 'movies_settings_v1';

export async function GET() {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('site_settings')
      .select('key, value')
      .in('key', [CATALOG_KEY, SETTINGS_KEY]);

    if (error) {
      console.warn('Movies fetch fallback (site_settings):', error.message);
    }

    let catalog: MovieItem[] = DEFAULT_MOVIES_CATALOG;
    let settings: MoviesSettings = { ...DEFAULT_MOVIES_SETTINGS };
    let source = 'defaults';

    if (Array.isArray(data)) {
      const catRow = data.find((r) => r.key === CATALOG_KEY);
      if (Array.isArray(catRow?.value) && catRow.value.length > 0) {
        catalog = catRow.value;
        source = 'database';
      }
      const setRow = data.find((r) => r.key === SETTINGS_KEY);
      if (setRow?.value && typeof setRow.value === 'object') {
        settings = { ...DEFAULT_MOVIES_SETTINGS, ...setRow.value };
      }
    }

    const published = catalog.filter((m) => m.status === 'published');

    return NextResponse.json({
      success: true,
      movies: published,
      settings,
      source,
    });
  } catch (err: any) {
    return NextResponse.json({
      success: true,
      movies: DEFAULT_MOVIES_CATALOG.filter((m) => m.status === 'published'),
      settings: DEFAULT_MOVIES_SETTINGS,
      source: 'defaults',
      warning: err?.message,
    });
  }
}
