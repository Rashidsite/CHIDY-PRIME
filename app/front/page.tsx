'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Flame, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import Navbar from '@/components/Navbar';
import HeroSlideshow, { Slide } from '@/components/HeroSlideshow';
import CategoryGrid, { CategoryItem } from '@/components/CategoryGrid';
import GameCatalog from '@/components/GameCatalog';
import CartDrawer from '@/components/CartDrawer';
import CheckoutModal from '@/components/CheckoutModal';
import BackgroundOverlay from '@/components/BackgroundOverlay';
import RegisterModal from '@/components/RegisterModal';
import CelebrationPopup from '@/components/CelebrationPopup';
import GameCard, { GameProduct } from '@/components/GameCard';
import CategoryGamesDrawer from '@/components/CategoryGamesDrawer';
import GameSearchModal from '@/components/GameSearchModal';
import GamingWelcomeCurtain from '@/components/GamingWelcomeCurtain';
import { useCMSTheme } from '@/components/CMSThemeProvider';
import { CategorySkeleton, HorizontalCarouselSkeleton } from '@/components/SkeletonLoader';
import { createClient } from '@/lib/supabase/client';
import { cleanAllExpiredAccess, calculateDurationExpiry, pruneExpiredAccess, isGameAccessActive } from '@/lib/access-duration';
import {
  getCachedStorefrontData,
  setCachedStorefrontData,
  hasCachedStorefrontGames,
  updateCachedGame,
  removeCachedGame,
} from '@/lib/client-cache';

const INITIAL_FALLBACK_GAMES: GameProduct[] = [
  {
    id: 'game-1',
    title: 'Maleo Bus Mod TZ — Shabiby Special Edition',
    description: 'High performance Tanzanian Shabiby bus mod with realistic sound engine, customized livery, and full passenger interiors.',
    cover_image: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=800&q=80',
    price: 3000,
    rating: 4.9,
    category: 'Maleo Bus Mods TZ',
    tags: ['Chidy Prime Mod', 'Tanzania', 'Realistic'],
    status: 'published',
  },
  {
    id: 'game-2',
    title: 'Maleo Map Mod — Dar es Salaam to Arusha Highway',
    description: 'Ultra-detailed East African highway route with authentic bus terminals, toll gates, and scenic mountain views.',
    cover_image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&q=80',
    price: 2500,
    rating: 4.8,
    category: 'Maleo Map Mods TZ',
    tags: ['Map Mod', 'Tanzania', 'High Definition'],
    status: 'published',
  },
  {
    id: 'game-3',
    title: 'Need For Speed — Undercover Digital Edition',
    description: 'Full PC game download key. High-octane street racing with extreme car customization and intense police chases.',
    cover_image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&q=80',
    price: 2000,
    rating: 4.7,
    category: 'Racing',
    tags: ['PC Game', 'Instant Key', 'Racing'],
    status: 'published',
  },
];

export default function FrontHubPage() {
  const supabase = useMemo(() => createClient(), []);
  const initialCachedSf = typeof window !== 'undefined' ? getCachedStorefrontData() : null;

  const [games, setGames] = useState<GameProduct[]>(() => (initialCachedSf?.games && initialCachedSf.games.length > 0 ? initialCachedSf.games : []));
  const [slides, setSlides] = useState<Slide[]>(() => (initialCachedSf?.slides && initialCachedSf.slides.length > 0 ? initialCachedSf.slides : []));
  const [categories, setCategories] = useState<CategoryItem[]>(() => (initialCachedSf?.categories && initialCachedSf.categories.length > 0 ? initialCachedSf.categories : []));
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [checkoutGame, setCheckoutGame] = useState<GameProduct | null>(null);
  const [slideshowInterval, setSlideshowInterval] = useState<number>(() => initialCachedSf?.slideshowInterval || 5000);
  const [slideshowEnabled, setSlideshowEnabled] = useState<boolean>(() => initialCachedSf?.slideshowEnabled !== false);
  const [bgSettings, setBgSettings] = useState<{ enabled: boolean; image_url: string; opacity: number }>(() => initialCachedSf?.bgSettings || {
    enabled: false,
    image_url: '',
    opacity: 0.45,
  });
  const [trendingConfig, setTrendingConfig] = useState<{
    enabled: boolean;
    title: string;
    subtitle: string;
    mode: 'manual' | 'auto';
    game_ids: string[];
    max_items: number;
  }>(() => initialCachedSf?.trendingConfig || {
    enabled: true,
    title: '🔥 Hot & Trending Games',
    subtitle: 'Michezo inayopendwa zaidi sasa hivi',
    mode: 'manual',
    game_ids: [],
    max_items: 8,
  });
  const [unlockedGameIds, setUnlockedGameIds] = useState<Set<string>>(() => {
    if (typeof window !== 'undefined') {
      try {
        return cleanAllExpiredAccess();
      } catch {}
    }
    return new Set();
  });

  // Loading starts as FALSE if cached games already exist!
  const [loading, setLoading] = useState<boolean>(() => !(initialCachedSf?.games && initialCachedSf.games.length > 0));
  const [curtainActive, setCurtainActive] = useState<boolean>(true);

  const { setNavbarsHidden } = useCMSTheme();

  // If curtain was already seen in this session, hide immediately without flash
  useEffect(() => {
    try {
      if (sessionStorage.getItem('chidy_curtain_shown')) {
        setCurtainActive(false);
      }
    } catch {}
  }, []);

  // Hide top & bottom navigation bars while welcome curtain or initial storefront skeleton is loading
  useEffect(() => {
    const shouldHide = curtainActive || loading;
    setNavbarsHidden(shouldHide);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('hide-navbars', shouldHide);
    }
    return () => {
      setNavbarsHidden(false);
      if (typeof document !== 'undefined') {
        document.documentElement.classList.remove('hide-navbars');
      }
    };
  }, [curtainActive, loading, setNavbarsHidden]);
  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [selectedDrawerCategory, setSelectedDrawerCategory] = useState<string | null>(null);

  // ── Registration & Unlocked Purchase State ──
  const [isRegistered, setIsRegistered] = useState(false);
  const [registeredName, setRegisteredName] = useState('');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  // ── Gaming Spotlight Search State ──
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchModalInitialQuery, setSearchModalInitialQuery] = useState('');

  const handleOpenSearchModal = useCallback((initialQ = '') => {
    setSearchModalInitialQuery(initialQ);
    setSearchModalOpen(true);

    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const currentParam = sp.get('search');
      const targetParam = initialQ.trim() ? encodeURIComponent(initialQ.trim()) : 'open';
      if (currentParam === null) {
        window.history.pushState({ modal: 'search' }, '', `${window.location.pathname}?search=${targetParam}`);
      } else if (currentParam !== targetParam) {
        window.history.replaceState({ modal: 'search' }, '', `${window.location.pathname}?search=${targetParam}`);
      }
    }
  }, []);

  const handleCloseSearchModal = useCallback(() => {
    setSearchModalOpen(false);
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.has('search')) {
        sp.delete('search');
        const newUrl = sp.toString() ? `${window.location.pathname}?${sp.toString()}` : window.location.pathname;
        window.history.replaceState(null, '', newUrl);
      }
    }
  }, []);

  // Listen to URL search param on initial load and browser Back/Forward buttons (popstate)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkSearchParam = () => {
      const sp = new URLSearchParams(window.location.search);
      const searchVal = sp.get('search');
      if (searchVal !== null) {
        const queryText = (searchVal === '1' || searchVal === 'open') ? '' : searchVal;
        setSearchModalInitialQuery(queryText);
        setSearchModalOpen(true);
      } else {
        setSearchModalOpen(false);
      }
    };

    checkSearchParam();

    const handlePopState = () => {
      checkSearchParam();
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  // Monitor scroll boundaries
  const updateScrollBoundaries = useCallback(() => {
    if (carouselRef.current) {
      const { scrollLeft, clientWidth, scrollWidth } = carouselRef.current;
      setCanScrollLeft(scrollLeft > 2);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 5);
    }
  }, []);

  useEffect(() => {
    updateScrollBoundaries();
    window.addEventListener('resize', updateScrollBoundaries);
    return () => window.removeEventListener('resize', updateScrollBoundaries);
  }, [updateScrollBoundaries]);

  // Load registration and unlocked games from localStorage & Supabase
  useEffect(() => {
    const syncUserAuthAndVault = async () => {
      try {
        const savedReg = localStorage.getItem('cpcg_registered');
        let userPhone = localStorage.getItem('cpcg_user_phone') || '';
        let registeredUser = localStorage.getItem('cpcg_user_name') || '';

        if (savedReg) {
          try {
            const parsed = JSON.parse(savedReg);
            if (!userPhone && parsed?.phone) userPhone = parsed.phone;
            if (!registeredUser && parsed?.name) registeredUser = parsed.name;
          } catch {}
        }

        if (registeredUser) {
          setIsRegistered(true);
          setRegisteredName(registeredUser);
        }

        // 1. Immediately read and restore only active (unexpired) local storage caches
        const newUnlocked = cleanAllExpiredAccess();

        if (newUnlocked.size > 0) {
          setUnlockedGameIds(new Set(newUnlocked));
        }

        if (!userPhone) {
          if (!registeredUser) {
            setIsRegistered(false);
            setRegisteredName('');
          }
          return;
        }

        const digits = userPhone.replace(/\D/g, '');
        const clean = digits.startsWith('0') ? '255' + digits.slice(1) : (digits.startsWith('255') ? digits : '255' + digits);
        const local = clean.startsWith('255') ? '0' + clean.slice(3) : clean;
        const phoneCore = clean.length >= 9 ? clean.slice(-9) : digits;
        const now = Date.now();

        // 2. Check payment_orders table with strict duration validation
        try {
          const { data: legacyData } = await supabase
            .from('payment_orders')
            .select('post_id, created_at, posts(id, duration_days, access_duration, plan_duration)')
            .or(`phone_number.eq.${clean},phone_number.eq.${local},phone_number.ilike.%${phoneCore}%`)
            .in('status', ['approved', 'completed', 'paid']);

          if (legacyData && legacyData.length > 0) {
            legacyData.forEach((d: any) => {
              if (!d.post_id) return;
              const post = d.posts || {};
              const rawDur =
                post.access_duration ||
                post.plan_duration ||
                post.duration_days;
              const exp = calculateDurationExpiry(rawDur, new Date(d.created_at));
              if (exp && new Date(exp).getTime() <= now) {
                // EXPIRED! Do NOT unlock!
                return;
              }
              newUnlocked.add(String(d.post_id));
            });
          }
        } catch {}

        // 3. Check orders table with strict duration validation
        try {
          const { data: ordersData } = await supabase
            .from('orders')
            .select('game_id, product_id, created_at, access_duration, access_expires_at')
            .or(`visitor_phone.eq.${clean},visitor_phone.eq.${local},phone_number.eq.${clean},phone_number.eq.${local},phone_number.ilike.%${phoneCore}%`)
            .in('status', ['approved', 'completed', 'paid']);

          if (ordersData && ordersData.length > 0) {
            ordersData.forEach((o: any) => {
              const targetId = o.game_id || o.product_id;
              if (!targetId) return;
              if (o.access_expires_at) {
                if (new Date(o.access_expires_at).getTime() <= now) return; // Expired
              } else if (o.access_duration) {
                const exp = calculateDurationExpiry(o.access_duration, new Date(o.created_at));
                if (exp && new Date(exp).getTime() <= now) return; // Expired
              }
              newUnlocked.add(String(targetId));
            });
          }
        } catch {}

        setUnlockedGameIds(newUnlocked);
        localStorage.setItem('cpcg_unlocked_games', JSON.stringify(Array.from(newUnlocked)));
      } catch (e) {
        console.warn('syncUserAuthAndVault notice:', e);
      }
    };

    syncUserAuthAndVault();

    const handleLogout = () => {
      setIsRegistered(false);
      setRegisteredName('');
      setUnlockedGameIds(new Set());
      localStorage.removeItem('cpcg_unlocked_games');
    };

    const handleOrderUnlockedEvent = (e: any) => {
      const detail = e?.detail;
      const targetId = detail?.game_id || detail?.productId || detail?.product_id;
      const status = String(detail?.status || '').toLowerCase();
      const isExplicitApproved = ['completed', 'approved', 'paid', 'success', 'unlocked'].includes(status) || detail?.isApproved === true || detail?.unlocked === true;

      // STRICT PAYWALL: Only unlock on verified approval
      if (targetId && isExplicitApproved) {
        setUnlockedGameIds((prev) => {
          const next = new Set(prev);
          next.add(String(targetId));
          localStorage.setItem('cpcg_unlocked_games', JSON.stringify(Array.from(next)));
          return next;
        });
      }
    };

    const handleAccessExpired = (e: any) => {
      const gId = e?.detail?.gameId;
      if (gId) {
        setUnlockedGameIds((prev) => {
          const next = new Set(prev);
          next.delete(String(gId));
          localStorage.setItem('cpcg_unlocked_games', JSON.stringify(Array.from(next)));
          return next;
        });
      }
    };

    // Periodic sweep every 15 seconds to purge expired items while page is open
    const sweepInterval = setInterval(() => {
      const refreshed = cleanAllExpiredAccess();
      setUnlockedGameIds((prev) => {
        if (prev.size !== refreshed.size) return refreshed;
        const prevArray = Array.from(prev);
        const hasDiff = prevArray.some((id) => !refreshed.has(id));
        return hasDiff ? refreshed : prev;
      });
    }, 15000);

    const handleGlobalSearch = (e: any) => {
      const q = e?.detail?.query || '';
      handleOpenSearchModal(q);
    };

    window.addEventListener('cpcg_auth_change', syncUserAuthAndVault);
    window.addEventListener('cpcg_logout_reset', handleLogout);
    window.addEventListener('cpcg_order_unlocked', handleOrderUnlockedEvent);
    window.addEventListener('cpcg_access_expired', handleAccessExpired);
    window.addEventListener('cpcg_open_search', handleGlobalSearch);

    return () => {
      clearInterval(sweepInterval);
      window.removeEventListener('cpcg_auth_change', syncUserAuthAndVault);
      window.removeEventListener('cpcg_logout_reset', handleLogout);
      window.removeEventListener('cpcg_order_unlocked', handleOrderUnlockedEvent);
      window.removeEventListener('cpcg_access_expired', handleAccessExpired);
      window.removeEventListener('cpcg_open_search', handleGlobalSearch);
    };
  }, [supabase]);

  const handleCheckoutSuccess = (order: any) => {
    if (order?.game_id) {
      setUnlockedGameIds((prev) => {
        const next = new Set(prev);
        next.add(order.game_id);
        localStorage.setItem('cpcg_unlocked_games', JSON.stringify(Array.from(next)));
        return next;
      });
    }
  };

  const handleRegistrationSuccess = (name: string, phone: string) => {
    localStorage.setItem('cpcg_registered', JSON.stringify({ name, phone }));
    localStorage.setItem('cpcg_user_phone', phone);
    localStorage.setItem('cpcg_user_name', name);
    setIsRegistered(true);
    setRegisteredName(name);
    setShowRegisterModal(false);
    setShowCelebration(true);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('cpcg_auth_change'));
    }
    setTimeout(() => setShowCelebration(false), 3000);
  };

  const loadStorefrontData = useCallback(async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      // Fetch Real Products / Games from Supabase 'posts' table
      let postsData: any[] | null = null;
      try {
        const { data, error } = await supabase
          .from('posts')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) console.warn('Supabase posts fetch warning:', error.message);
        postsData = data;
      } catch (e) {
        console.error('Failed to fetch from posts:', e);
      }

      const combined: GameProduct[] = [];

      // Process posts table
      if (postsData && postsData.length > 0) {
        postsData.forEach((p) => {
          if (p.status === 'draft' || p.status === 'archived') return;
          
          let dur = p.plan_duration || p.access_duration || p.license_duration || p.duration;
          if (!dur && p.duration_days !== undefined && p.duration_days !== null) {
            if (p.duration_days === 2) dur = '2 Hours';
            else if (p.duration_days === 1 || p.duration_days === 24) dur = '24 Hours';
            else if (p.duration_days === 7) dur = '7 Days';
            else if (p.duration_days === 30) dur = '30 Days';
            else if (p.duration_days === 0) dur = 'Lifetime';
            else dur = `${p.duration_days} Days`;
          }

          let rawCover = p.image_url || p.cover_image || 'https://i.ibb.co/NgsBS6n3/1477df4acfe4.jpg';
          let rawScreenshots: string[] = [];
          let rawVideoUrl = p.youtube_url || p.video_url || '';
          let thumbnailVideoUrl = p.thumbnail_video_url || '';
          let thumbnailType: 'image' | 'slideshow' | 'video' | 'auto' = p.thumbnail_type || 'image';

          // Resilient parsing if JSON was stored in image_url or screenshots
          if (typeof rawCover === 'string' && rawCover.trim().startsWith('{')) {
            try {
              const parsedMedia = JSON.parse(rawCover);
              rawCover = parsedMedia.image || parsedMedia.cover || 'https://i.ibb.co/NgsBS6n3/1477df4acfe4.jpg';
              if (Array.isArray(parsedMedia.screenshots)) rawScreenshots = parsedMedia.screenshots;
              if (parsedMedia.video) rawVideoUrl = parsedMedia.video;
              if (parsedMedia.thumbnail_video) thumbnailVideoUrl = parsedMedia.thumbnail_video;
              if (parsedMedia.thumbnail_type) thumbnailType = parsedMedia.thumbnail_type;
            } catch (e) {}
          }

          if (Array.isArray(p.screenshots)) {
            rawScreenshots = p.screenshots;
          } else if (typeof p.screenshots === 'string' && p.screenshots.trim()) {
            if (p.screenshots.trim().startsWith('[')) {
              try {
                rawScreenshots = JSON.parse(p.screenshots);
              } catch (e) {}
            } else {
              rawScreenshots = p.screenshots.split(',').map((s: string) => s.trim()).filter(Boolean);
            }
          }

          let directPaymentUrl = p.direct_payment_url || '';
          let thumbnailFit = p.thumbnail_fit || 'cover';
          let cleanLinks: any[] = [];
          if (Array.isArray(p.links)) {
            p.links.forEach((l: any) => {
              if (l && (l.name === 'DIRECT_PAYMENT_URL' || l.name === 'PAYMENT_REDIRECT')) {
                if (!directPaymentUrl && l.url) directPaymentUrl = l.url;
              } else if (l && l.name === 'THUMBNAIL_FIT') {
                if (!p.thumbnail_fit && (l.value || l.url)) thumbnailFit = l.value || l.url;
              } else if (l && (l.name === 'THUMBNAIL_VIDEO_URL' || l.name === 'THUMBNAIL_VIDEO')) {
                if (!thumbnailVideoUrl && l.url) thumbnailVideoUrl = l.url;
              } else if (l && l.name === 'THUMBNAIL_TYPE') {
                if (l.url || l.value) thumbnailType = (l.url || l.value) as any;
              } else if (l && l.url) {
                cleanLinks.push(l);
              }
            });
          }

          combined.push({
            id: p.id,
            title: p.title || 'Untitled Game',
            description: p.description || '',
            cover_image: rawCover,
            screenshots: rawScreenshots,
            video_url: rawVideoUrl,
            youtube_url: rawVideoUrl,
            thumbnail_video_url: thumbnailVideoUrl,
            thumbnail_type: thumbnailType,
            thumbnail_fit: thumbnailFit,
            price: Number(p.price || 0),
            rating: Number(p.rating || 4.9),
            category: p.category || 'Maleo Bus Mods TZ',
            tags: ['Chidy Prime Mod', 'Tanzania'],
            status: p.status || 'published',
            is_new_feed: Boolean(p.is_new_feed),
            download_url: cleanLinks[0]?.url || (Array.isArray(p.links) && p.links[0]?.url) || p.download_url,
            links: cleanLinks.length > 0 ? cleanLinks : (p.links || []),
            direct_payment_url: directPaymentUrl,
            access_duration: dur || 'Lifetime',
            license_duration: dur || 'Lifetime',
            plan_duration: dur || 'Lifetime',
          } as any);
        });
      }

      // Fallback if no games in database to populate initial setup
      const finalGames = combined.length > 0 ? combined : INITIAL_FALLBACK_GAMES;
      setGames(finalGames);

      let loadedSlides: Slide[] | undefined;
      // Load CMS Hero Slides (with dual-layer fallback)
      try {
        const res = await fetch('/api/admin/cms/slides');
        const data = await res.json();
        if (data.success && Array.isArray(data.slides)) {
          const activeSlides = data.slides.filter((s: any) => s.is_active !== false);
          setSlides(activeSlides);
          loadedSlides = activeSlides;
        }
      } catch (err) {
        console.error('Failed to load slides:', err);
      }

      let loadedCategories: CategoryItem[] | undefined;
      // Load CMS Category Cards
      try {
        const { data: categoriesData, error } = await supabase
          .from('categories')
          .select('*')
          .eq('is_visible', true)
          .order('display_order', { ascending: true });
        if (error) throw error;

        // Fetch category metadata from store_settings
        let metadata: any = {};
        try {
          const { data: settingsData } = await supabase
            .from('site_settings')
            .select('value')
            .eq('key', 'category_metadata')
            .single();
          if (settingsData?.value) {
            metadata = settingsData.value;
          }
        } catch (metaErr) {
          console.warn('Failed to load category_metadata from store_settings:', metaErr);
        }

        if (categoriesData && categoriesData.length > 0) {
          const merged = categoriesData.map((cat: any) => {
            const meta = metadata[cat.name] || {};
            return {
              ...cat,
              image_url: meta.image_url || '',
              description: meta.description || '',
              badge_text: meta.badge_text || 'MODS & GAMES',
            };
          });
          setCategories(merged);
          loadedCategories = merged;
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }

      let loadedBg: any;
      // Load Store Background Settings
      try {
        const { data: settingsData, error } = await supabase
          .from('site_settings')
          .select('*')
          .eq('key', 'custom_background')
          .single();
        if (!error && settingsData?.value) {
          loadedBg = {
            enabled: settingsData.value.enabled ?? true,
            image_url: settingsData.value.image_url || '/game_controller_bg.jpg',
            opacity: settingsData.value.opacity ?? 0.45,
          };
          setBgSettings(loadedBg);
        }
      } catch (err) {
        console.error('Failed to load custom background:', err);
      }

      let loadedInterval: number | undefined;
      let loadedSlideshowEnabled: boolean | undefined;
      // Load Slideshow Duration & Visibility Settings
      try {
        const { data: slideshowData, error } = await supabase
          .from('site_settings')
          .select('*')
          .eq('key', 'slideshow_settings')
          .single();
        if (!error && slideshowData?.value) {
          const { duration, unit, enabled } = slideshowData.value;
          let ms = 5000;
          if (unit === 'seconds') ms = duration * 1000;
          else if (unit === 'minutes') ms = duration * 60 * 1000;
          else if (unit === 'days') ms = duration * 24 * 60 * 60 * 1000;
          setSlideshowInterval(ms);
          loadedInterval = ms;
          if (enabled !== undefined) {
            setSlideshowEnabled(Boolean(enabled));
            loadedSlideshowEnabled = Boolean(enabled);
          }
        }
      } catch (err) {
        console.error('Failed to load slideshow interval:', err);
      }

      let loadedTrending: any;
      // Load Custom Trending Games Settings
      try {
        const { data: trendingData, error } = await supabase
          .from('site_settings')
          .select('*')
          .eq('key', 'trending_games')
          .single();
        if (!error && trendingData?.value) {
          const val = trendingData.value;
          if (Array.isArray(val)) {
            loadedTrending = {
              enabled: true,
              title: '🔥 Hot & Trending Games',
              subtitle: 'Michezo inayopendwa zaidi sasa hivi',
              mode: 'manual',
              game_ids: val,
              max_items: 8,
            };
            setTrendingConfig((prev) => ({
              ...prev,
              game_ids: val,
              enabled: true,
            }));
          } else if (typeof val === 'object' && val !== null) {
            loadedTrending = {
              enabled: val.enabled !== false,
              title: val.title || '🔥 Hot & Trending Games',
              subtitle: val.subtitle || 'Michezo inayopendwa zaidi sasa hivi',
              mode: val.mode || 'manual',
              game_ids: Array.isArray(val.game_ids) ? val.game_ids : [],
              max_items: Number(val.max_items) || 8,
            };
            setTrendingConfig(loadedTrending);
          }
        }
      } catch (err) {
        console.error('Failed to load trending games:', err);
      }

      // Synchronize entire fresh payload to client cache for 0ms loads
      setCachedStorefrontData({
        games: finalGames,
        slides: loadedSlides ?? [],
        ...(loadedCategories ? { categories: loadedCategories } : {}),
        ...(loadedBg ? { bgSettings: loadedBg } : {}),
        ...(loadedInterval !== undefined ? { slideshowInterval: loadedInterval } : {}),
        ...(loadedSlideshowEnabled !== undefined ? { slideshowEnabled: loadedSlideshowEnabled } : {}),
        ...(loadedTrending ? { trendingConfig: loadedTrending } : {}),
      });
    } catch (err) {
      console.error('Failed to load storefront CMS data:', err);
    } finally {
      if (showLoader) setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    const hasCache = hasCachedStorefrontGames();
    loadStorefrontData(!hasCache);

    // ── HELPER TO NORMALIZE REALTIME GAME PAYLOAD ──
    const formatRealtimeGame = (raw: any): GameProduct => {
      let dur = raw.plan_duration || raw.access_duration || raw.license_duration || raw.duration;
      if (!dur && raw.duration_days !== undefined && raw.duration_days !== null) {
        if (raw.duration_days === 2) dur = '2 Hours';
        else if (raw.duration_days === 1 || raw.duration_days === 24) dur = '24 Hours';
        else if (raw.duration_days === 7) dur = '7 Days';
        else if (raw.duration_days === 30) dur = '30 Days';
        else if (raw.duration_days === 0) dur = 'Lifetime';
        else dur = `${raw.duration_days} Days`;
      }
      let linksList: { name: string; url: string }[] = [];
      if (Array.isArray(raw.links)) {
        linksList = raw.links.map((l: any) => ({
          name: l.name || l.label || 'Download File',
          url: l.url || '',
        }));
      } else if (Array.isArray(raw.download_links)) {
        linksList = raw.download_links.map((l: any) => ({
          name: l.name || l.label || 'Download File',
          url: l.url || '',
        }));
      } else if (raw.download_url) {
        linksList = [{ name: 'Download File', url: raw.download_url }];
      }

      return {
        id: raw.id,
        title: raw.title || 'Untitled Game',
        description: raw.description || '',
        cover_image: raw.image_url || raw.cover_image || 'https://i.ibb.co/NgsBS6n3/1477df4acfe4.jpg',
        price: Number(raw.price || 0),
        rating: Number(raw.rating || 4.9),
        category: raw.category || 'MALEO BUS MODE TZ',
        tags: Array.isArray(raw.tags) && raw.tags.length > 0 ? raw.tags : ['Chidy Prime Mod', 'Tanzania'],
        status: raw.status || 'published',
        is_new_feed: Boolean(raw.is_new_feed),
        download_url: linksList[0]?.url || raw.download_url || '',
        links: linksList,
        access_duration: dur || 'Lifetime',
        license_duration: dur || 'Lifetime',
      } as any;
    };

    const handleProductChange = (payload: any) => {
      if (payload.eventType === 'INSERT' && payload.new) {
        const isLive = payload.new.status !== 'draft' && payload.new.status !== 'archived' && payload.new.status !== 'hidden' && payload.new.is_active !== false;
        if (isLive) {
          const newGame = formatRealtimeGame(payload.new);
          setGames((prev) => [newGame, ...prev.filter((g) => g.id !== newGame.id)]);
          updateCachedGame(newGame);
        }
      } else if (payload.eventType === 'UPDATE' && payload.new) {
        const isLive = payload.new.status !== 'draft' && payload.new.status !== 'archived' && payload.new.status !== 'hidden' && payload.new.is_active !== false;
        if (!isLive) {
          setGames((prev) => prev.filter((g) => g.id !== payload.new.id));
          removeCachedGame(payload.new.id);
        } else {
          const updatedGame = formatRealtimeGame(payload.new);
          setGames((prev) => {
            const exists = prev.some((g) => g.id === updatedGame.id);
            if (!exists) return [updatedGame, ...prev];
            return prev.map((g) => (g.id === updatedGame.id ? { ...g, ...updatedGame } : g));
          });
          updateCachedGame(updatedGame);
        }
      } else if (payload.eventType === 'DELETE' && payload.old) {
        setGames((prev) => prev.filter((g) => g.id !== payload.old.id));
        removeCachedGame(payload.old.id);
      }
    };

    // ── SUPABASE REALTIME WEBSOCKET LISTENER FOR ZERO-PAGE-RELOAD SYNC ──
    const channel = supabase
      .channel('cross-domain-storefront-sync')
      .on(
        'broadcast',
        { event: 'STOREFRONT_DATA_CHANGED' },
        () => {
          loadStorefrontData(false);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'posts' },
        handleProductChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        handleProductChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'games' },
        handleProductChange
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_settings' },
        () => {
          loadStorefrontData(false);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payment_orders' },
        (payload: any) => {
          const newOrder = payload.new;
          if (!newOrder) return;
          const status = (newOrder.status || '').toLowerCase();
          const targetGameId = newOrder.post_id || newOrder.game_id;
          if (['completed', 'approved', 'paid'].includes(status) && targetGameId) {
            try {
              const currentPhone = (localStorage.getItem('cpcg_user_phone') || '').replace(/\D/g, '');
              const orderPhone = (newOrder.phone_number || newOrder.visitor_phone || '').replace(/\D/g, '');
              if (!currentPhone || currentPhone === orderPhone || orderPhone.endsWith(currentPhone.slice(-9))) {
                setUnlockedGameIds((prev) => {
                  const next = new Set(prev);
                  next.add(targetGameId);
                  localStorage.setItem('cpcg_unlocked_games', JSON.stringify(Array.from(next)));
                  return next;
                });
              }
            } catch (e) {}
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'slides' },
        () => {
          loadStorefrontData(false);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories' },
        () => {
          loadStorefrontData(false);
        }
      )
      .subscribe();

    // ── SUPABASE BROADCAST LISTENER FOR INSTANT MANUAL ADMIN APPROVAL ──
    const broadcastChannel = supabase
      .channel('order-updates-storefront')
      .on(
        'broadcast',
        { event: 'ORDER_APPROVED' },
        (payload: any) => {
          const data = payload?.payload || payload;
          if (!data) return;

          const currentPhone = (localStorage.getItem('cpcg_user_phone') || '').replace(/\D/g, '');
          const orderPhone = (data.phone || '').replace(/\D/g, '');
          const activeOrderId = localStorage.getItem('cpcg_active_order_id') || '';
          const activeGameId = localStorage.getItem('cpcg_active_game_id') || '';

          const last9Current = currentPhone.slice(-9);
          const last9Order = orderPhone.slice(-9);

          const isPhoneMatch = last9Current && last9Order && last9Current === last9Order;
          const isOrderMatch = activeOrderId && (data.orderId === activeOrderId || data.orderNumber === activeOrderId);
          const isExplicitApproved = data.isApproved === true || data.status === 'approved' || data.status === 'completed' || data.status === 'UNLOCKED';

          // STRICT PAYWALL: Only unlock if explicit phone or active order match AND verified approval
          if ((isPhoneMatch || isOrderMatch) && isExplicitApproved) {
            const targetProductId = data.productId;
            if (targetProductId) {
              setUnlockedGameIds((prev) => {
                const next = new Set(prev);
                next.add(String(targetProductId));
                localStorage.setItem('cpcg_unlocked_games', JSON.stringify(Array.from(next)));
                return next;
              });
            }

            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('cpcg_order_unlocked', { detail: data }));
            }
          }
        }
      )
      .on(
        'broadcast',
        { event: 'STORE_SETTINGS_UPDATED' },
        (payload: any) => {
          const setting = payload?.payload;
          if (setting?.key === 'custom_background' && setting.value) {
            setBgSettings({
              enabled: setting.value.enabled !== false,
              image_url: setting.value.image_url || '/game_controller_bg.jpg',
              opacity: setting.value.opacity ?? 0.45,
            });
          }
          if (setting?.key === 'slideshow_settings' && setting.value) {
            if (setting.value.enabled !== undefined) {
              setSlideshowEnabled(Boolean(setting.value.enabled));
            }
            if (setting.value.duration) {
              const dur = Number(setting.value.duration);
              const unit = setting.value.unit || 'seconds';
              let ms = 5000;
              if (unit === 'seconds') ms = dur * 1000;
              else if (unit === 'minutes') ms = dur * 60 * 1000;
              else if (unit === 'days') ms = dur * 24 * 60 * 60 * 1000;
              setSlideshowInterval(ms);
            }
          }
          if (setting?.key === 'trending_games' && setting.value) {
            const val = setting.value;
            if (Array.isArray(val)) {
              setTrendingConfig((prev) => ({
                ...prev,
                game_ids: val,
                enabled: true,
              }));
            } else if (typeof val === 'object' && val !== null) {
              setTrendingConfig({
                enabled: val.enabled !== false,
                title: val.title || '🔥 Hot & Trending Games',
                subtitle: val.subtitle || 'Michezo inayopendwa zaidi sasa hivi',
                mode: val.mode || 'manual',
                game_ids: Array.isArray(val.game_ids) ? val.game_ids : [],
                max_items: Number(val.max_items) || 8,
              });
            }
          }
        }
      )
      .on(
        'broadcast',
        { event: 'SLIDES_UPDATED' },
        () => {
          loadStorefrontData(false);
        }
      )
      .subscribe();

    const handleGlobalSync = () => {
      loadStorefrontData(false);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('cpcg_storefront_sync', handleGlobalSync);
    }

    return () => {
      supabase.removeChannel(channel);
      supabase.removeChannel(broadcastChannel);
      if (typeof window !== 'undefined') {
        window.removeEventListener('cpcg_storefront_sync', handleGlobalSync);
      }
    };
  }, [loadStorefrontData, supabase]);



  const handleBuyNow = (game: GameProduct) => {
    setCheckoutGame(game);
  };

  // Filter Hot & Trending games (with dynamic config, mode, and max count)
  const trendingGames = useMemo(() => {
    if (!trendingConfig.enabled) return [];

    const limit = trendingConfig.max_items || 8;

    if (trendingConfig.mode === 'manual' && Array.isArray(trendingConfig.game_ids) && trendingConfig.game_ids.length > 0) {
      const picked = trendingConfig.game_ids
        .map((id) => (games ?? []).find((g) => g?.id === id))
        .filter(Boolean) as GameProduct[];
      if (picked.length > 0) {
        return picked.slice(0, limit);
      }
    }

    // Fallback or Auto mode: sort by rating / popularity
    return [...(games ?? [])]
      .sort((a, b) => (Number(b?.rating) || 0) - (Number(a?.rating) || 0))
      .slice(0, limit);
  }, [games, trendingConfig]);

  // Scroll horizontal carousel by exactly one viewport step
  const scrollCarousel = (direction: 'left' | 'right') => {
    if (typeof window === 'undefined' || !carouselRef.current) return;
    const clientWidth = carouselRef.current.clientWidth || 300;
    const delta = direction === 'left' ? -clientWidth * 0.75 : clientWidth * 0.75;
    carouselRef.current.scrollBy({
      left: delta,
      behavior: 'smooth',
    });
    setTimeout(updateScrollBoundaries, 350);
  };

  const categoryListWithCounts = useMemo(() => {
    if (!Array.isArray(categories) || categories.length === 0) return undefined;
    return categories.map((cat) => {
      const fc = (cat?.name || '').toLowerCase().replace(/s$/i, '').trim();
      const count = (games ?? []).filter((g) => {
        if (!g?.category) return false;
        const gc = String(g.category).toLowerCase().replace(/s$/i, '').trim();
        const isLiveTvMatch =
          (gc.replace(/_/g, ' ') === fc.replace(/_/g, ' ')) ||
          (gc.includes('live') && fc.includes('live'));
        const isVideoMatch =
          (gc === 'video' && fc.includes('video')) ||
          (fc === 'video' && gc.includes('video'));
        return gc === fc || gc.includes(fc) || fc.includes(gc) || isLiveTvMatch || isVideoMatch;
      }).length;

      return {
        ...cat,
        game_count: count,
      };
    });
  }, [categories, games]);

  return (
    <>
      {curtainActive && (
        <GamingWelcomeCurtain
          isLoading={loading}
          minDisplayTimeMs={5000}
          onFinish={() => {
            setCurtainActive(false);
            try {
              sessionStorage.setItem('chidy_curtain_shown', 'true');
              document.documentElement.classList.add('hide-curtain');
            } catch {}
          }}
        />
      )}

      <BackgroundOverlay
        imageUrl={bgSettings.image_url}
        opacity={bgSettings.opacity}
        enabled={bgSettings.enabled}
      />

      {!curtainActive && !loading && (
        <Navbar
          onSearchChange={(q) => setSearchQuery(q)}
          onOpenSearchModal={(q) => handleOpenSearchModal(q)}
          games={games}
        />
      )}

      {/* Style Tag to hide scrollbars cleanly (kept outside space-y container so no phantom top gap is added) */}
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      <main className="main-storefront-wrapper relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-1 pb-6 md:pt-2 md:pb-8 space-y-3 sm:space-y-4">

        {/* Hero Slideshow Section */}
        {loading ? (
          <div className="w-full h-[340px] bg-slate-900 border border-slate-800 animate-pulse rounded-3xl" />
        ) : slideshowEnabled && slides.length > 0 ? (
          <HeroSlideshow 
            slides={slides} 
            intervalMs={slideshowInterval}
          />
        ) : null}

        {/* ── Hot & Trending Horizontal Scroll Section ── */}
        {loading ? (
          <HorizontalCarouselSkeleton />
        ) : (
          trendingConfig.enabled && trendingGames.length > 0 && (
            <section className="w-full space-y-2 sm:space-y-2.5">
              <div 
                className="relative overflow-hidden flex items-center justify-between px-3.5 py-2.5 sm:px-5 sm:py-3.5 bg-gradient-to-r from-slate-950 via-[#190d07] to-slate-950/95 border border-orange-500/35 hover:border-orange-400/60 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-all duration-300 before:absolute before:left-0 before:top-2.5 before:bottom-2.5 before:w-1.5 before:bg-gradient-to-b before:from-amber-400 before:via-orange-500 before:to-red-500 before:rounded-r-full before:shadow-[0_0_12px_#f97316]"
              >
                {/* Ambient Subtle Radial Glow */}
                <div className="absolute -left-10 -top-10 w-40 h-40 bg-orange-500/15 rounded-full blur-2xl pointer-events-none" />

                <div className="relative z-10 flex items-center gap-3 sm:gap-3.5 min-w-0 pl-1">
                  <div 
                    className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-red-600 p-[1.5px] shadow-[0_0_18px_rgba(249,115,22,0.5)] shrink-0 flex items-center justify-center"
                  >
                    <div className="w-full h-full rounded-[10px] bg-slate-950/90 flex items-center justify-center backdrop-blur-sm">
                      <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 fill-amber-400 animate-pulse drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <h2 
                      className="text-xs sm:text-base font-black text-white tracking-wider uppercase leading-snug truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                    >
                      {trendingConfig.title || '🔥 Hot & Trending Games'}
                    </h2>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse shrink-0" />
                      <p 
                        className="text-[10px] sm:text-xs text-orange-300/90 font-bold truncate"
                      >
                        {trendingConfig.subtitle || 'Michezo inayopendwa zaidi sasa hivi'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="relative z-10 hidden sm:flex items-center gap-1.5 shrink-0 ml-2">
                  <button
                    onClick={() => scrollCarousel('left')}
                    disabled={!canScrollLeft}
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all shadow-md ${
                      canScrollLeft
                        ? 'border-slate-700/80 hover:border-orange-400/70 bg-slate-900/90 hover:bg-orange-500/20 text-orange-400 hover:text-orange-200 cursor-pointer active:scale-90'
                        : 'border-slate-800 bg-slate-950 text-slate-700 opacity-20 pointer-events-none cursor-not-allowed'
                    }`}
                    aria-label="Scroll left"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => scrollCarousel('right')}
                    disabled={!canScrollRight}
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all shadow-md ${
                      canScrollRight
                        ? 'border-slate-700/80 hover:border-orange-400/70 bg-slate-900/90 hover:bg-orange-500/20 text-orange-400 hover:text-orange-200 cursor-pointer active:scale-90'
                        : 'border-slate-800 bg-slate-950 text-slate-700 opacity-20 pointer-events-none cursor-not-allowed'
                    }`}
                    aria-label="Scroll right"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Touch-swipe horizontal container with smooth scrolling */}
              <div
                ref={carouselRef}
                onScroll={updateScrollBoundaries}
                className="category-slider-track flex gap-3 sm:gap-4 overflow-x-auto py-1 px-0.5 no-scrollbar scroll-smooth"
                style={{
                  WebkitOverflowScrolling: 'touch',
                  scrollBehavior: 'smooth',
                  contain: 'layout style',
                }}
              >
                {(trendingGames ?? []).map((game, idx) => (
                  <div key={game?.id || idx} className="game-card-item w-[205px] sm:w-[260px] shrink-0 snap-start">
                    <GameCard
                      game={game}
                      onBuyNow={handleBuyNow}
                      index={idx}
                      isUnlocked={game?.id ? unlockedGameIds.has(game.id) : false}
                    />
                  </div>
                ))}
                {/* Spacer at the end of flex list */}
                <div className="w-4 sm:w-6 shrink-0" />
              </div>
            </section>
          )
        )}

        {/* ── Main View (Search Mode or Visual Category Vault Cards) ── */}
        {searchQuery.trim().length > 0 ? (
          /* Search results vault mode */
          <GameCatalog
            games={games}
            categories={categories}
            searchQuery={searchQuery}
            fixedCategory={null}
            onBuyNow={handleBuyNow}
            unlockedGameIds={unlockedGameIds}
            onBack={() => {
              setSearchQuery('');
            }}
          />
        ) : (
          /* Visual Categories Vault Cards (Original Clean Homepage) */
          loading ? (
            <section className="space-y-6">
              <div className="h-16 bg-slate-900 border border-slate-800 animate-pulse rounded-2xl" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <CategorySkeleton key={i} />
                ))}
              </div>
            </section>
          ) : (
            <CategoryGrid
              categories={categoryListWithCounts}
              games={games}
              onBuyNow={handleBuyNow}
              unlockedGameIds={unlockedGameIds}
              selectedCategory={selectedCategory}
              isRegistered={isRegistered}
              onRegisterClick={() => setShowRegisterModal(true)}
              onSelectCategory={(catName) => {
                setSelectedDrawerCategory(catName);
                setCategoryDrawerOpen(true);
              }}
            />
          )
        )}
      </main>

      {/* Slide-over Category Drawer */}
      <CategoryGamesDrawer
        isOpen={categoryDrawerOpen}
        onClose={() => setCategoryDrawerOpen(false)}
        categoryName={selectedDrawerCategory}
        games={games}
        onBuyNow={handleBuyNow}
        unlockedGameIds={unlockedGameIds}
      />

      {checkoutGame && (
        <CheckoutModal
          isOpen={!!checkoutGame}
          onClose={() => setCheckoutGame(null)}
          game={checkoutGame}
          isUnlocked={checkoutGame?.id ? unlockedGameIds.has(checkoutGame.id) : false}
          onSuccess={handleCheckoutSuccess}
        />
      )}

      <RegisterModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        onSuccess={handleRegistrationSuccess}
      />

      <CelebrationPopup
        isVisible={showCelebration}
        userName={registeredName}
      />

      {/* Gaming Spotlight Search Modal */}
      <GameSearchModal
        isOpen={searchModalOpen}
        onClose={handleCloseSearchModal}
        games={games}
        onBuyNow={handleBuyNow}
        unlockedGameIds={unlockedGameIds}
        initialQuery={searchModalInitialQuery}
      />
    </>
  );
}
