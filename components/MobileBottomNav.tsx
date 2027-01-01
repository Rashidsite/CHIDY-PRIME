'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Gamepad2, 
  Sparkles, 
  PackageCheck, 
  User, 
  MessageCircle, 
  Store, 
  Home,
  Flame,
  Search,
  ShoppingCart,
  Phone,
  Film,
  Clapperboard
} from 'lucide-react';
import { useCMSTheme } from './CMSThemeProvider';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Gamepad2,
  Sparkles,
  PackageCheck,
  User,
  MessageCircle,
  Store,
  Home,
  Flame,
  Search,
  ShoppingCart,
  Phone,
  Film,
  Clapperboard,
};

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { bottomNav, isLoading, navbarsHidden } = useCMSTheme();

  // Hide while CMS config is still loading (prevents flashing disabled defaults), while welcome curtain/storefront loader is active, on admin panel, or when disabled in CMS
  if (isLoading || navbarsHidden || !bottomNav.is_active || pathname.startsWith('/admin')) {
    return null;
  }

  const rawLiveItems = (bottomNav.items ?? []).filter((item) => item.is_live);
  if (rawLiveItems.length === 0) return null;

  const hasMoviesLink = rawLiveItems.some((item) => item.url === '/movies' || item.id === 'nav-movies');
  const liveItems = hasMoviesLink
    ? rawLiveItems
    : [
        ...rawLiveItems.slice(0, Math.min(2, rawLiveItems.length)),
        { id: 'nav-movies', label: 'Movies', icon: 'Film', url: '/movies', is_live: true, badge: 'VIP' },
        ...rawLiveItems.slice(Math.min(2, rawLiveItems.length)),
      ];

  // Style container variants
  let containerClasses = '';
  switch (bottomNav.style) {
    case 'cyber_neon':
      containerClasses = 'fixed bottom-4 inset-x-3 max-w-md mx-auto rounded-full bg-slate-950/95 backdrop-blur-2xl border-2 border-cyan-400/80 shadow-[0_0_25px_rgba(6,182,212,0.45),0_10px_35px_rgba(0,0,0,0.9)] z-40 px-2 py-1.5';
      break;
    case 'obsidian':
      containerClasses = 'fixed bottom-0 inset-x-0 bg-[#050811] border-t border-slate-800/90 shadow-[0_-12px_35px_rgba(0,0,0,0.95)] z-40';
      break;
    case 'pill':
      containerClasses = 'fixed bottom-4 inset-x-3 max-w-md mx-auto rounded-full bg-slate-900/95 backdrop-blur-xl border border-blue-500/50 shadow-[0_10px_35px_rgba(0,0,0,0.85),0_0_20px_rgba(37,99,235,0.25)] z-40 px-2 py-1.5';
      break;
    case 'docked':
      containerClasses = 'fixed bottom-0 inset-x-0 bg-slate-950 border-t-2 border-blue-600/70 shadow-[0_-8px_30px_rgba(0,0,0,0.85)] z-40';
      break;
    case 'glassmorphism':
    default:
      containerClasses = 'fixed bottom-0 inset-x-0 bg-slate-950/80 backdrop-blur-2xl border-t border-slate-700/60 shadow-[0_-10px_30px_rgba(0,0,0,0.75)] z-40';
      break;
  }

  return (
    <div className={`mobile-bottom-nav md:hidden ${containerClasses}`}>
      <nav className="max-w-lg mx-auto flex items-center justify-around px-2 py-2">
        {liveItems.map((item) => {
          const IconComponent = ICON_MAP[item.icon] || Gamepad2;
          const targetUrl = (item.id === 'nav-chat' || item.label.toLowerCase().includes('msaada')) ? '/support' : item.url;
          const isActive =
            targetUrl === '/movies'
              ? pathname.startsWith('/movies')
              : pathname === targetUrl;
          const isMoviesTab = targetUrl === '/movies' || item.id === 'nav-movies';
          const isExternal = targetUrl.startsWith('http') || targetUrl.startsWith('//');

          const handleClick = (e: React.MouseEvent) => {
            if (targetUrl.includes('#catalog') || item.id === 'nav-all-games' || item.id === 'nav-categories') {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('cpcg_open_all_games', { detail: { category: 'ALL' } }));
                const catalogEl = document.getElementById('catalog');
                if (catalogEl) {
                  e.preventDefault();
                  catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }
            }
          };

          const content = (
            <div className="relative flex flex-col items-center justify-center py-1.5 px-3 min-w-[48px] min-h-[48px] rounded-xl transition-all duration-250 cursor-pointer touch-manipulation group">
              {/* Icon Container */}
              <div
                className={`relative p-1 rounded-lg transition-transform duration-250 ${
                  isActive
                    ? isMoviesTab
                      ? 'text-amber-400 bg-amber-500/20 scale-110'
                      : 'text-blue-400 bg-blue-600/20 scale-110'
                    : isMoviesTab
                    ? 'text-amber-300 group-hover:text-amber-200'
                    : 'text-slate-200 group-hover:text-white'
                }`}
              >
                <IconComponent className="w-5 h-5" />

                {/* Badge Indicator */}
                {bottomNav.show_badge && item.badge && (
                  (item.icon === 'MessageCircle' || item.id === 'nav-chat' || item.label.toLowerCase().includes('msaada')) ? (
                    <span className="absolute -top-2 -right-3 px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider bg-emerald-950/95 text-emerald-300 border border-emerald-500/80 shadow-[0_0_10px_rgba(16,185,129,0.5)] flex items-center gap-1 ring-1 ring-slate-950 z-10">
                      <span className="relative flex h-1.5 w-1.5 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400" />
                      </span>
                      <span>{item.badge}</span>
                    </span>
                  ) : item.url === '/movies' || item.id === 'nav-movies' ? (
                    <span className="absolute -top-1.5 -right-2 px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-yellow-400 text-black shadow-sm ring-1 ring-slate-950 z-10">
                      {item.badge}
                    </span>
                  ) : (
                    <span className="absolute -top-1.5 -right-2 px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase tracking-wider bg-blue-600 text-white shadow-sm ring-1 ring-slate-950 z-10">
                      {item.badge}
                    </span>
                  )
                )}

                {/* Dedicated Visible Online Status Indicator on Icon (Bottom-Right corner, WhatsApp/Discord style) */}
                {(item.icon === 'MessageCircle' || item.id === 'nav-chat' || item.label.toLowerCase().includes('msaada')) && (
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5 z-10" title="Tupo Online">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-2 ring-slate-950 shadow-[0_0_10px_#10b981]" />
                  </span>
                )}
              </div>

              {/* Label */}
              <span
                className={`text-[10px] font-extrabold uppercase tracking-tight mt-0.5 truncate transition-colors ${
                  isActive
                    ? isMoviesTab
                      ? 'text-amber-400'
                      : 'text-blue-400'
                    : isMoviesTab
                    ? 'text-amber-300 group-hover:text-amber-200'
                    : 'text-slate-200 group-hover:text-white'
                }`}
              >
                {item.label}
              </span>
            </div>
          );

          if (isExternal) {
            return (
              <a
                key={item.id}
                href={targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex justify-center focus:outline-none min-h-[48px]"
              >
                {content}
              </a>
            );
          }

          return (
            <Link
              key={item.id}
              href={targetUrl}
              onClick={handleClick}
              className="flex-1 flex justify-center focus:outline-none min-h-[48px]"
            >
              {content}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
