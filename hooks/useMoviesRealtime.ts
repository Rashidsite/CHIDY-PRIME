'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { DEFAULT_MOVIES_SETTINGS, MoviesSettings } from '@/lib/movies';

const MOVIES_SETTINGS_KEY = 'movies_settings_v1';

/**
 * Keeps Movies maintenance mode (and catalog) synchronized in real-time
 * across all open tabs and devices WITHOUT requiring a page refresh.
 */
export function useMoviesRealtime(
  onSettingsChange: (next: MoviesSettings) => void,
  onFallbackSync: () => void
) {
  useEffect(() => {
    const supabase = createClient();

    const applySettings = (value: any) => {
      if (value && typeof value === 'object') {
        onSettingsChange({ ...DEFAULT_MOVIES_SETTINGS, ...value });
      }
    };

    // 1. Cross-domain broadcast channel
    const chCross = supabase
      .channel('cross-domain-storefront-sync')
      .on('broadcast', { event: 'STOREFRONT_DATA_CHANGED' }, (msg) => {
        const outer = msg?.payload;
        if (
          outer?.event === 'STORE_SETTINGS_UPDATED' &&
          outer?.payload?.key === MOVIES_SETTINGS_KEY
        ) {
          applySettings(outer.payload.value);
        }
      })
      .subscribe();

    // 2. Storefront broadcast + Postgres changes fallback
    const chStore = supabase
      .channel('storefront-sync')
      .on('broadcast', { event: 'STORE_SETTINGS_UPDATED' }, (msg) => {
        const p = msg?.payload;
        if (p?.key === MOVIES_SETTINGS_KEY) {
          applySettings(p.value);
        }
      })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'site_settings',
          filter: `key=eq.${MOVIES_SETTINGS_KEY}`,
        },
        (change: any) => {
          applySettings(change?.new?.value);
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'store_settings',
          filter: `key=eq.${MOVIES_SETTINGS_KEY}`,
        },
        (change: any) => {
          applySettings(change?.new?.value);
        }
      )
      .subscribe();

    // 3. Re-sync when tab becomes visible again
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        onFallbackSync();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // 4. Lightweight background fallback poll (15s) in case WebSocket drops
    const poll = setInterval(() => {
      if (document.visibilityState === 'visible') {
        onFallbackSync();
      }
    }, 15000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(poll);
      supabase.removeChannel(chCross);
      supabase.removeChannel(chStore);
    };
  }, [onSettingsChange, onFallbackSync]);
}
