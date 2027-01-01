'use client';

import React from 'react';
import Link from 'next/link';
import { Clapperboard, Gamepad2, Wrench } from 'lucide-react';
import { MoviesSettings, DEFAULT_MOVIES_SETTINGS } from '@/lib/movies';

export default function MoviesMaintenanceScreen({
  settings,
}: {
  settings?: MoviesSettings;
}) {
  const title = settings?.maintenance_title || DEFAULT_MOVIES_SETTINGS.maintenance_title;
  const message = settings?.maintenance_message || DEFAULT_MOVIES_SETTINGS.maintenance_message;

  return (
    <div className="min-h-screen bg-[#060608] text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Ambient gold glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[360px] rounded-full bg-amber-500/[0.12] blur-[120px]" />
      </div>

      <div className="relative z-10 max-w-md w-full rounded-3xl bg-[#0d0b08]/95 border border-amber-400/40 p-8 text-center space-y-5 shadow-[0_0_60px_rgba(245,158,11,0.2)]">
        <div className="mx-auto w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400/20 to-yellow-600/10 border border-amber-400/45 flex items-center justify-center relative">
          <Clapperboard className="w-9 h-9 text-amber-400" />
          <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-amber-400 text-black flex items-center justify-center shadow-lg">
            <Wrench className="w-4 h-4" />
          </div>
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-black uppercase tracking-[0.2em]">
            Maintenance Mode
          </span>
          <h1 className="text-2xl font-black tracking-tight text-white leading-tight">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
            {message}
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/front"
            className="inline-flex items-center justify-center gap-2 w-full py-3.5 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.35)] transition-all"
          >
            <Gamepad2 className="w-4 h-4" />
            <span>Rudi Kwenye Games</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
