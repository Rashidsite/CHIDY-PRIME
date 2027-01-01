import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { DEFAULT_MOVIES_CATALOG, MovieItem } from '@/lib/movies';

export const dynamic = 'force-dynamic';

const SETTINGS_KEY = 'movies_catalog_v1';

export async function GET() {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', SETTINGS_KEY)
      .maybeSingle();

    if (error) {
      console.warn('Movies fetch fallback (site_settings):', error.message);
    }

    const catalog: MovieItem[] =
      Array.isArray(data?.value) && data.value.length > 0
        ? data.value
        : DEFAULT_MOVIES_CATALOG;

    const published = catalog.filter((m) => m.status === 'published');

    return NextResponse.json({
      success: true,
      movies: published,
      source: Array.isArray(data?.value) && data.value.length > 0 ? 'database' : 'defaults',
    });
  } catch (err: any) {
    return NextResponse.json({
      success: true,
      movies: DEFAULT_MOVIES_CATALOG.filter((m) => m.status === 'published'),
      source: 'defaults',
      warning: err?.message,
    });
  }
}
