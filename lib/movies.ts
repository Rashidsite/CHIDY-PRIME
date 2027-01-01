export type MovieType = 'single' | 'series';

export type SeriesPricingMode = 'per_episode' | 'per_season' | 'full_series' | 'both';

export interface MovieEpisode {
  id: string;
  episode_number: number;
  title: string;
  duration?: string;
  stream_url: string;
  download_url?: string;
  thumbnail_url?: string;
  is_free?: boolean;
  price?: number;
}

export interface MovieSeason {
  season_number: number;
  title: string;
  price?: number;
  episodes: MovieEpisode[];
}

export interface SeriesPackage {
  id: string;
  label?: string;
  episodes_count: number;
  price: number;
}

export interface MovieItem {
  id: string;
  title: string;
  synopsis: string;
  type: MovieType;
  poster_url: string;
  backdrop_url?: string;
  trailer_url?: string;
  stream_url?: string;
  download_url?: string;
  genre: string;
  language: string;
  year: number;
  duration: string;
  quality: string;
  rating: number;
  is_free: boolean;
  price: number; // Single movie price OR full series bundle price
  series_pricing_mode?: SeriesPricingMode;
  series_packages?: SeriesPackage[];
  episode_price?: number;
  season_price?: number;
  preview_seconds: number; // Default 300 (5 minutes)
  is_featured?: boolean;
  is_trending?: boolean;
  status: 'published' | 'draft';
  seasons?: MovieSeason[];
  created_at: string;
  updated_at?: string;
}

export interface MoviesSettings {
  maintenance_mode: boolean;
  maintenance_title?: string;
  maintenance_message?: string;
}

export const DEFAULT_MOVIES_SETTINGS: MoviesSettings = {
  maintenance_mode: false,
  maintenance_title: 'ChidyPrime Cinema Ipo Kwenye Maboresho',
  maintenance_message:
    'Tunaboresha ukurasa wa Movies & Series ili kukuletea huduma bora zaidi. Tafadhali rudi hivi punde!',
};

export const PREVIEW_SECONDS_DEFAULT = 300; // 5 minutes

export const MOVIE_GENRES = [
  'Action',
  'Drama',
  'Horror',
  'Comedy',
  'Sci-Fi',
  'Thriller',
  'Bongo / Tanzania',
  'Animation',
  'Romance',
];

export const MOVIE_LANGUAGES = [
  'Imetafsiriwa (Swahili)',
  'English',
  'Swahili',
  'English (Subtitles)',
];

export const MOVIE_QUALITIES = ['4K', '1080p', '720p', 'HD'];

export const DEFAULT_MOVIES_CATALOG: MovieItem[] = [
  {
    id: 'movie-shadow-protocol',
    title: 'Shadow Protocol: Dar Night',
    synopsis:
      'Baada ya data za siri kuibiwa jijini Dar es Salaam, jasusi mmoja wa zamani analazimika kurudi kazini ndani ya masaa 24 kabla mji haujaingia kwenye giza totoro.',
    type: 'single',
    poster_url: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600&h=900&fit=crop&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1600&h=900&fit=crop&q=80',
    trailer_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    genre: 'Action',
    language: 'Imetafsiriwa (Swahili)',
    year: 2026,
    duration: '2h 14m',
    quality: '1080p',
    rating: 4.9,
    is_free: false,
    price: 1500,
    preview_seconds: 300,
    is_featured: true,
    is_trending: true,
    status: 'published',
    created_at: '2026-12-20T10:00:00Z',
  },
  {
    id: 'movie-gold-empire',
    title: 'Empire of Gold',
    synopsis:
      'Series kali ya familia tajiri inayopigania ufalme wa madini na nguvu za kisiasa. Kila episode ina siri mpya na usaliti usiotarajiwa.',
    type: 'series',
    poster_url: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=600&h=900&fit=crop&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=1600&h=900&fit=crop&q=80',
    trailer_url: '',
    genre: 'Drama',
    language: 'Imetafsiriwa (Swahili)',
    year: 2026,
    duration: 'Season 1 • 4 Episodes',
    quality: '4K',
    rating: 4.8,
    is_free: false,
    price: 4000, // Full series bundle
    series_pricing_mode: 'both',
    series_packages: [
      { id: 'pkg-5', label: 'Kifurushi cha Kuanza', episodes_count: 5, price: 1000 },
      { id: 'pkg-10', label: 'Kifurushi cha Kati', episodes_count: 10, price: 1500 },
      { id: 'pkg-15', label: 'Kifurushi Kikubwa', episodes_count: 15, price: 2000 },
      { id: 'pkg-20', label: 'VIP Combo', episodes_count: 20, price: 2500 },
    ],
    episode_price: 1000,
    season_price: 3000,
    preview_seconds: 300,
    is_featured: false,
    is_trending: true,
    status: 'published',
    seasons: [
      {
        season_number: 1,
        title: 'Season 1: Mwanzo wa Vita',
        price: 3000,
        episodes: [
          {
            id: 'ep-ge-101',
            episode_number: 1,
            title: 'Urithi wa Giza (Free Ep)',
            duration: '48m',
            stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
            download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
            is_free: true,
            price: 0,
          },
          {
            id: 'ep-ge-102',
            episode_number: 2,
            title: 'Mkataba wa Damu',
            duration: '51m',
            stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
            download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
            is_free: false,
            price: 1000,
          },
          {
            id: 'ep-ge-103',
            episode_number: 3,
            title: 'Siri ya Ikulu',
            duration: '46m',
            stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
            download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
            is_free: false,
            price: 1000,
          },
          {
            id: 'ep-ge-104',
            episode_number: 4,
            title: 'Usaliti wa Mwisho',
            duration: '55m',
            stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
            download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
            is_free: false,
            price: 1000,
          },
        ],
      },
    ],
    created_at: '2026-12-18T10:00:00Z',
  },
  {
    id: 'movie-night-racer',
    title: 'Midnight Highway TZ',
    synopsis:
      'Mashindano ya siri ya magari usiku kwenye barabara kuu ya Pwani. Filamu ya bure ya kukaribisha wanachama wapya wa ChidyPrime Cinema.',
    type: 'single',
    poster_url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600&h=900&fit=crop&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1600&h=900&fit=crop&q=80',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    genre: 'Action',
    language: 'Imetafsiriwa (Swahili)',
    year: 2025,
    duration: '1h 48m',
    quality: 'HD',
    rating: 4.6,
    is_free: true,
    price: 0,
    preview_seconds: 300,
    is_trending: true,
    status: 'published',
    created_at: '2026-12-15T10:00:00Z',
  },
  {
    id: 'movie-last-signal',
    title: 'The Last Signal',
    synopsis:
      'Wanasayansi wanapokea ujumbe wa ajabu kutoka anga la mbali ambao unafichua siri kubwa kuhusu mustakabali wa dunia.',
    type: 'single',
    poster_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&h=900&fit=crop&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=1600&h=900&fit=crop&q=80',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    genre: 'Sci-Fi',
    language: 'English (Subtitles)',
    year: 2026,
    duration: '2h 06m',
    quality: '4K',
    rating: 4.7,
    is_free: false,
    price: 2000,
    preview_seconds: 300,
    is_trending: false,
    status: 'published',
    created_at: '2026-12-12T10:00:00Z',
  },
  {
    id: 'movie-ghost-alley',
    title: 'Echoes in the Alley',
    synopsis:
      'Usiku mmoja wa mvua, kundi la marafiki linaingia kwenye jengo lililotelekezwa bila kujua historia yake ya kutisha.',
    type: 'single',
    poster_url: 'https://images.unsplash.com/photo-1509248961158-e54f6934749c?w=600&h=900&fit=crop&q=80',
    backdrop_url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1600&h=900&fit=crop&q=80',
    stream_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    download_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    genre: 'Horror',
    language: 'Imetafsiriwa (Swahili)',
    year: 2025,
    duration: '1h 36m',
    quality: '1080p',
    rating: 4.5,
    is_free: false,
    price: 1000,
    preview_seconds: 300,
    is_trending: true,
    status: 'published',
    created_at: '2026-12-10T10:00:00Z',
  },
];

export function formatTZS(amount?: number): string {
  if (!amount || amount <= 0) return 'BURE';
  return `TSh ${Math.round(amount).toLocaleString('en-US')}`;
}

export function getMovieDisplayPrice(movie: MovieItem): string {
  if (movie.is_free) return 'BURE';
  if (movie.type === 'series') {
    if (Array.isArray(movie.series_packages) && movie.series_packages.length > 0) {
      const validPrices = movie.series_packages
        .map((p) => Number(p.price) || 0)
        .filter((p) => p > 0);
      if (validPrices.length > 0) {
        return `Kuanzia ${formatTZS(Math.min(...validPrices))}`;
      }
    }
    const mode = movie.series_pricing_mode || 'full_series';
    if (mode === 'per_episode' && movie.episode_price) {
      return `${formatTZS(movie.episode_price)} / Ep`;
    }
    if (mode === 'per_season' && movie.season_price) {
      return `${formatTZS(movie.season_price)} / Season`;
    }
    if (mode === 'both' && movie.episode_price) {
      return `Kuanzia ${formatTZS(movie.episode_price)}`;
    }
    return movie.price > 0 ? `${formatTZS(movie.price)} (Full)` : 'LIPIA';
  }
  return formatTZS(movie.price);
}

export function parseStreamSource(url?: string): {
  kind: 'video' | 'youtube' | 'iframe' | 'none';
  src: string;
} {
  if (!url || !url.trim()) return { kind: 'none', src: '' };
  const trimmed = url.trim();

  // YouTube detection
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    return {
      kind: 'youtube',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0&modestbranding=1`,
    };
  }

  // Direct video formats
  if (/\.(mp4|webm|ogg|m3u8)(\?.*)?$/i.test(trimmed)) {
    return { kind: 'video', src: trimmed };
  }

  // Fallback iframe embed (Google Drive preview, Vimeo, etc.)
  return { kind: 'iframe', src: trimmed };
}

export function formatSecondsMMSS(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ── Client-side Unlock Persistence ──
const UNLOCKED_KEY = 'chidyprime_unlocked_movies_v1';

export interface UnlockedMovieStore {
  movies: string[]; // full movie / full series IDs
  seasons: string[]; // `${movieId}::s${seasonNumber}`
  episodes: string[]; // `${movieId}::${episodeId}`
}

function readUnlockStore(): UnlockedMovieStore {
  if (typeof window === 'undefined') {
    return { movies: [], seasons: [], episodes: [] };
  }
  try {
    const raw = localStorage.getItem(UNLOCKED_KEY);
    if (!raw) return { movies: [], seasons: [], episodes: [] };
    const parsed = JSON.parse(raw);
    return {
      movies: Array.isArray(parsed.movies) ? parsed.movies : [],
      seasons: Array.isArray(parsed.seasons) ? parsed.seasons : [],
      episodes: Array.isArray(parsed.episodes) ? parsed.episodes : [],
    };
  } catch {
    return { movies: [], seasons: [], episodes: [] };
  }
}

export function isMovieContentUnlocked(
  movie: MovieItem,
  episode?: MovieEpisode | null,
  seasonNumber?: number
): boolean {
  if (movie.is_free) return true;
  if (episode?.is_free) return true;

  const store = readUnlockStore();
  if (store.movies.includes(movie.id)) return true;

  if (seasonNumber !== undefined && store.seasons.includes(`${movie.id}::s${seasonNumber}`)) {
    return true;
  }

  if (episode && store.episodes.includes(`${movie.id}::${episode.id}`)) {
    return true;
  }

  return false;
}

export function unlockMovieContent(params: {
  movieId: string;
  scope: 'movie' | 'season' | 'episode' | 'bundle';
  seasonNumber?: number;
  episodeId?: string;
  episodeIds?: string[];
}) {
  if (typeof window === 'undefined') return;
  const store = readUnlockStore();
  if (params.scope === 'movie') {
    if (!store.movies.includes(params.movieId)) store.movies.push(params.movieId);
  } else if (params.scope === 'season' && params.seasonNumber !== undefined) {
    const key = `${params.movieId}::s${params.seasonNumber}`;
    if (!store.seasons.includes(key)) store.seasons.push(key);
  } else if (params.scope === 'episode' && params.episodeId) {
    const key = `${params.movieId}::${params.episodeId}`;
    if (!store.episodes.includes(key)) store.episodes.push(key);
  } else if (params.scope === 'bundle' && Array.isArray(params.episodeIds)) {
    params.episodeIds.forEach((epId) => {
      const key = `${params.movieId}::${epId}`;
      if (!store.episodes.includes(key)) store.episodes.push(key);
    });
  }
  localStorage.setItem(UNLOCKED_KEY, JSON.stringify(store));
  window.dispatchEvent(new CustomEvent('chidyprime_movie_unlocked', { detail: params }));
}
