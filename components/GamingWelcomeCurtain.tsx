'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gamepad2, ArrowRight, Check } from 'lucide-react';

interface GamingWelcomeCurtainProps {
  isLoading?: boolean;
  minDisplayTimeMs?: number;
  onFinish?: () => void;
}

const GAMING_STATUS_STEPS = [
  'Inaandaa uwanja wako wa michezo...',
  'Inapakia games za aina zote...',
  'Inakagua muunganisho salama...',
  'Kila kitu kiko tayari! Karibu ndani...',
];

function TanzaniaFlagIcon({ className = 'w-5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 24"
      className={`${className} rounded-[3px] shadow-sm ring-1 ring-white/20 shrink-0`}
      aria-label="Bendera ya Tanzania"
      role="img"
    >
      <rect width="36" height="24" fill="#1EB53A" />
      <polygon points="0,24 36,0 36,24" fill="#00A3DD" />
      <polygon points="0,24 0,19 29,0 36,0 36,5 7,24" fill="#FCD116" />
      <polygon points="0,24 0,20.8 31.2,0 36,0 36,3.2 4.8,24" fill="#000000" />
    </svg>
  );
}

function playOpenChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, start: 0, dur: 0.16, gain: 0.12 },    // C5
      { freq: 659.25, start: 0.1, dur: 0.18, gain: 0.12 },  // E5
      { freq: 783.99, start: 0.2, dur: 0.34, gain: 0.14 },  // G5
    ];
    notes.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      gain.gain.setValueAtTime(0.0001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.05);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {}
}

export default function GamingWelcomeCurtain({
  isLoading = false,
  minDisplayTimeMs = 5000,
  onFinish,
}: GamingWelcomeCurtainProps) {
  const [visible, setVisible] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [secondsLeft, setSecondsLeft] = useState(() => Math.max(1, Math.ceil(minDisplayTimeMs / 1000)));
  const [statusStep, setStatusStep] = useState(0);

  const hasExitedRef = useRef(false);
  const hasReadyRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  const isLoadingRef = useRef(isLoading);
  const mountTimeRef = useRef(Date.now());
  const soundUnlockedRef = useRef(false);

  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  // Allow audio playback on the first user tap/click anywhere on the curtain
  useEffect(() => {
    const unlockAudio = () => {
      if (soundUnlockedRef.current) return;
      soundUnlockedRef.current = true;
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          ctx.resume().finally(() => ctx.close().catch(() => {}));
        }
      } catch {}
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, []);

  const triggerDismiss = useRef((skipFast = false) => {
    if (hasExitedRef.current) return;
    hasExitedRef.current = true;

    if (!hasReadyRef.current) {
      hasReadyRef.current = true;
      setIsReady(true);
      setProgress(100);
      setSecondsLeft(0);
      setStatusStep(GAMING_STATUS_STEPS.length - 1);
      playOpenChime();
    }

    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('chidy_curtain_shown', 'true');
      }
    } catch {}

    // Keep the green checkmark / OPEN state visible briefly so the user sees it & hears the chime
    const readyHoldMs = skipFast ? 450 : 950;
    setTimeout(() => {
      setVisible(false);
      setTimeout(() => {
        try {
          if (typeof window !== 'undefined') {
            document.documentElement.classList.add('hide-curtain');
          }
        } catch {}
        if (onFinishRef.current) {
          onFinishRef.current();
        }
      }, 650);
    }, readyHoldMs);
  });

  useEffect(() => {
    const totalSeconds = Math.max(1, Math.ceil(minDisplayTimeMs / 1000));
    const hardLimitMs = Math.max(minDisplayTimeMs + 2000, 7000);

    const tick = setInterval(() => {
      if (hasExitedRef.current) {
        clearInterval(tick);
        return;
      }

      const elapsed = Date.now() - mountTimeRef.current;
      const ratio = Math.min(1, elapsed / minDisplayTimeMs);
      setProgress(Math.round(ratio * 100));

      const remaining = Math.max(0, Math.ceil((minDisplayTimeMs - elapsed) / 1000));
      setSecondsLeft(remaining);

      const nextStep =
        remaining <= 0
          ? GAMING_STATUS_STEPS.length - 1
          : Math.min(
              GAMING_STATUS_STEPS.length - 2,
              Math.floor(ratio * (totalSeconds > 1 ? 3 : 1))
            );
      setStatusStep(nextStep);

      const isPastMinTime = elapsed >= minDisplayTimeMs;
      const isPastHardLimit = elapsed >= hardLimitMs;

      if ((isPastMinTime && !isLoadingRef.current) || isPastHardLimit) {
        clearInterval(tick);
        triggerDismiss.current(false);
      }
    }, 60);

    return () => clearInterval(tick);
  }, [minDisplayTimeMs]);

  const handleSkipNow = () => {
    triggerDismiss.current(true);
  };

  // Circle SVG geometry
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - progress / 100);

  return (
    <AnimatePresence mode="wait">
      {visible && (
        <motion.div
          id="gaming-welcome-curtain"
          key="gaming-welcome-curtain"
          initial={{ opacity: 1, y: 0 }}
          exit={{
            opacity: 0,
            y: '-100%',
            transition: {
              duration: 0.65,
              ease: [0.77, 0, 0.175, 1],
            },
          }}
          className={`fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-[#060913] overflow-hidden select-none px-4 ${
            !visible ? 'pointer-events-none' : ''
          }`}
        >
          {/* Top Tanzania Flag Laser Ribbon */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 flex">
            <div className="flex-1 bg-[#1EB53A]" />
            <div className="w-8 bg-[#FCD116]" />
            <div className="w-14 bg-black" />
            <div className="w-8 bg-[#FCD116]" />
            <div className="flex-1 bg-[#00A3DD]" />
          </div>

          {/* Bottom Tanzania Flag Laser Ribbon */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 flex">
            <div className="flex-1 bg-[#1EB53A]" />
            <div className="w-8 bg-[#FCD116]" />
            <div className="w-14 bg-black" />
            <div className="w-8 bg-[#FCD116]" />
            <div className="flex-1 bg-[#00A3DD]" />
          </div>

          {/* Subtle Ambient Glows (Tanzania Flag: Green, Gold, Blue) */}
          <div className="absolute -top-32 -left-32 w-80 h-80 bg-[#1EB53A]/20 rounded-full blur-[110px] pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-[#FCD116]/[0.08] rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-[#00A3DD]/20 rounded-full blur-[110px] pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900/20 via-[#050811]/90 to-[#050811] pointer-events-none" />

          {/* Center Content */}
          <div className="relative z-10 max-w-sm w-full flex flex-col items-center text-center">
            {/* Glowing Gaming Controller Emblem (Tanzania Flag Gradient) */}
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: [1, 1.04, 1], opacity: 1 }}
              transition={{
                opacity: { duration: 0.35 },
                scale: { repeat: Infinity, duration: 2.4, ease: 'easeInOut' },
              }}
              className="relative mb-5"
            >
              <div className="w-22 h-22 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-[#1EB53A] via-[#FCD116] to-[#00A3DD] p-[2.5px] shadow-[0_0_35px_rgba(0,163,221,0.3)] flex items-center justify-center">
                <div className="w-full h-full bg-[#070b14] rounded-[22px] flex items-center justify-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-[#1EB53A]/15 via-[#FCD116]/5 to-[#00A3DD]/15" />
                  <Gamepad2 className="w-11 h-11 text-[#FCD116] drop-shadow-[0_0_16px_rgba(252,209,22,0.55)]" />
                </div>
              </div>
            </motion.div>

            {/* Brand Title: CHIDYPRIME US in Tanzania Flag Colors + Flag Icon */}
            <motion.div
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.08, duration: 0.35 }}
              className="flex flex-col items-center gap-2 mb-2"
            >
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                <h1 className="text-3xl sm:text-4xl font-black tracking-[0.06em] uppercase leading-none tz-flag-text">
                  CHIDYPRIME US
                </h1>
                <TanzaniaFlagIcon className="w-7 h-4.5" />
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/[0.04] border border-[#FCD116]/35 text-[10px] font-black uppercase tracking-[0.2em] text-[#FCD116]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1EB53A]" />
                <span>Magemu ya Tanzania</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#00A3DD]" />
              </span>
            </motion.div>

            {/* Short Description */}
            <motion.p
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.14, duration: 0.35 }}
              className="text-xs sm:text-sm text-slate-300/90 font-medium tracking-wide max-w-xs leading-relaxed mt-1"
            >
              Games za aina zote zinapatikana — Mobile, PC, PS2 &amp; Mods
            </motion.p>

            {/* Circular Loading Ring (Tanzania Flag Gradient) -> Green Checkmark / OPEN */}
            <div className="relative w-28 h-28 flex items-center justify-center my-6">
              {/* Outer Ambient Glow */}
              <div
                className={`absolute inset-1 rounded-full blur-xl transition-colors duration-500 ${
                  isReady ? 'bg-[#1EB53A]/40' : 'bg-[#FCD116]/20'
                }`}
              />

              {/* Progress SVG Ring */}
              <svg
                className="w-28 h-28 -rotate-90 relative z-10"
                viewBox="0 0 100 100"
              >
                <defs>
                  <linearGradient id="curtainRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1EB53A" />
                    <stop offset="50%" stopColor="#FCD116" />
                    <stop offset="100%" stopColor="#00A3DD" />
                  </linearGradient>
                </defs>
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(148,163,184,0.18)"
                  strokeWidth="6"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke={isReady ? '#1EB53A' : 'url(#curtainRingGrad)'}
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset,stroke] duration-150 ease-linear"
                />
              </svg>

              {/* Spinning Highlight Arc while Loading */}
              {!isReady && (
                <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#FCD116]/80 border-r-[#00A3DD]/50 animate-spin pointer-events-none" />
              )}

              {/* Center State: Loading % vs Green Checkmark + OPEN */}
              <AnimatePresence mode="wait">
                {isReady ? (
                  <motion.div
                    key="ready"
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: [0.4, 1.15, 1], opacity: 1 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    className="absolute inset-0 flex flex-col items-center justify-center z-20"
                  >
                    <div className="w-12 h-12 rounded-full bg-[#1EB53A]/20 border-2 border-[#1EB53A] flex items-center justify-center shadow-[0_0_22px_rgba(30,181,58,0.55)]">
                      <Check className="w-7 h-7 text-[#1EB53A] stroke-[3]" />
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ scale: 0.7, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="absolute inset-0 flex flex-col items-center justify-center z-20"
                  >
                    <span className="text-xl font-black text-white tabular-nums leading-none">
                      {secondsLeft > 0 ? `${secondsLeft}s` : '✓'}
                    </span>
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#FCD116] mt-1">
                      {progress}%
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Countdown / OPEN Pill Badge */}
            <div className="mb-2.5">
              {isReady ? (
                <motion.span
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#1EB53A]/20 border border-[#1EB53A]/60 text-emerald-300 text-xs font-black uppercase tracking-widest shadow-[0_0_18px_rgba(30,181,58,0.35)]"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>OPEN • TAYARI</span>
                </motion.span>
              ) : (
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-[#00A3DD]/40 text-[11px] font-bold text-slate-200 tracking-wide">
                  <span className="w-2 h-2 rounded-full bg-[#FCD116] animate-pulse" />
                  <span className="tabular-nums">
                    {secondsLeft > 0
                      ? `Inafunguka ndani ya sekunde ${secondsLeft}...`
                      : 'Inamalizia kupakia games...'}
                  </span>
                </span>
              )}
            </div>

            {/* Dynamic Status Text */}
            <motion.p
              key={statusStep}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`text-xs font-semibold tracking-wide min-h-[18px] ${
                isReady ? 'text-[#1EB53A]' : 'text-[#00A3DD]'
              }`}
            >
              {GAMING_STATUS_STEPS[statusStep]}
            </motion.p>

            {/* Fast Skip Option (Also guarantees audio chime plays on tap) */}
            {!isReady && (
              <motion.button
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35 }}
                onClick={handleSkipNow}
                className="mt-5 inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-200 hover:text-black hover:bg-[#FCD116] transition-all py-2 px-4 rounded-full bg-slate-900/80 border border-[#FCD116]/35 cursor-pointer"
              >
                <span>Ingia Sasa</span>
                <ArrowRight className="w-3 h-3" />
              </motion.button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
