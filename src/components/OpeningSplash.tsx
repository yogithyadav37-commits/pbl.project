import React, { useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface OpeningSplashProps {
  visible: boolean;
  onComplete: () => void;
}

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const DRAW_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const OpeningSplash: React.FC<OpeningSplashProps> = ({ visible, onComplete }) => {
  const prefersReduced = useReducedMotion();
  const uid = useId();
  const crestGradId = `splash-crest-${uid}`;
  const arcGradId = `splash-arc-${uid}`;
  const pinGradId = `splash-pin-${uid}`;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!visible) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const durationMs = prefersReduced ? 1100 : 2400;
    const timer = window.setTimeout(() => {
      onCompleteRef.current();
    }, durationMs);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        onCompleteRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="reclaim-opening-splash"
          role="dialog"
          aria-modal="true"
          aria-label="ReClaim opening animation"
          data-testid="opening-splash"
          initial={{ opacity: 1 }}
          exit={
            prefersReduced
              ? { opacity: 0, transition: { duration: 0.25 } }
              : {
                  opacity: 0,
                  y: -22,
                  scale: 1.025,
                  transition: { duration: 0.48, ease: DRAW_EASE },
                }
          }
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F2F5F2] bg-campus-canvas px-6 select-none"
        >
          {/* Ambient Daylight Botanical Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.1, ease: SMOOTH_EASE }}
              className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(21,128,61,0.12)_0%,rgba(3,105,161,0.06)_45%,transparent_72%)]"
            />
          </div>

          {/* Centerpiece Animated Emblem + Wordmark */}
          <div className="relative flex flex-col items-center">
            {/* Concentric Radar Pulse Rings */}
            <div className="relative flex items-center justify-center">
              {!prefersReduced && (
                <>
                  <motion.span
                    aria-hidden="true"
                    initial={{ scale: 0.72, opacity: 0 }}
                    animate={{ scale: [0.78, 1.72], opacity: [0.42, 0] }}
                    transition={{ duration: 1.25, delay: 0.18, ease: DRAW_EASE }}
                    className="pointer-events-none absolute h-24 w-24 rounded-[28px] border border-[#15803D]/55"
                  />
                  <motion.span
                    aria-hidden="true"
                    initial={{ scale: 0.72, opacity: 0 }}
                    animate={{ scale: [0.82, 2.05], opacity: [0.3, 0] }}
                    transition={{ duration: 1.4, delay: 0.42, ease: DRAW_EASE }}
                    className="pointer-events-none absolute h-24 w-24 rounded-[30px] border border-[#0369A1]/45"
                  />
                </>
              )}

              {/* Animated ReClaim Crest Emblem */}
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.72, rotate: -6 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 0.55, ease: SMOOTH_EASE }}
                className="relative z-10 h-24 w-24 drop-shadow-[0_14px_28px_rgba(19,34,26,0.18)]"
              >
                <svg
                  viewBox="0 0 40 40"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                  className="h-full w-full"
                >
                  <defs>
                    <linearGradient
                      id={crestGradId}
                      x1="4"
                      y1="2"
                      x2="36"
                      y2="38"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#13221A" />
                      <stop offset="52%" stopColor="#14532D" />
                      <stop offset="100%" stopColor="#15803D" />
                    </linearGradient>
                    <linearGradient
                      id={arcGradId}
                      x1="10"
                      y1="30"
                      x2="30"
                      y2="10"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#A7F3D0" />
                      <stop offset="55%" stopColor="#ECFDF5" />
                      <stop offset="100%" stopColor="#FFFFFF" />
                    </linearGradient>
                    <linearGradient
                      id={pinGradId}
                      x1="20"
                      y1="12.6"
                      x2="20"
                      y2="27.6"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="100%" stopColor="#DCFCE7" />
                    </linearGradient>
                  </defs>

                  {/* Deep Pine & Botanical Emerald Squircle */}
                  <rect
                    x="1.5"
                    y="1.5"
                    width="37"
                    height="37"
                    rx="10.5"
                    fill={`url(#${crestGradId})`}
                  />
                  <rect
                    x="2.25"
                    y="2.25"
                    width="35.5"
                    height="35.5"
                    rx="9.75"
                    stroke="#FFFFFF"
                    strokeOpacity="0.18"
                    strokeWidth="1"
                  />

                  {/* Animated Return-"C" Recovery Loop */}
                  <motion.path
                    d="M 27.9 28.77 A 11.8 11.8 0 1 1 28.34 11.66"
                    stroke={`url(#${arcGradId})`}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0, opacity: 0.4 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.72, delay: 0.24, ease: DRAW_EASE }}
                  />

                  {/* Animated Geometric Return Arrowhead */}
                  <motion.path
                    d="M 24.3 11.66 L 28.5 11.66 L 28.5 7.46"
                    stroke="#FFFFFF"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.28, delay: 0.8, ease: DRAW_EASE }}
                  />

                  {/* Campus Locator Pin Drop-In */}
                  <motion.path
                    d="M 20 12.8 C 16.9 12.8 14.5 15.2 14.5 18.3 C 14.5 22.1 20 27.4 20 27.4 C 20 27.4 25.5 22.1 25.5 18.3 C 25.5 15.2 23.1 12.8 20 12.8 Z"
                    fill={`url(#${pinGradId})`}
                    style={{ transformOrigin: '20px 20px' }}
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -6, scale: 0.72 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.46, delay: 0.48, ease: SMOOTH_EASE }}
                  />

                  {/* Warm Marigold Lost-to-Found Beacon Core */}
                  <motion.circle
                    cx="20"
                    cy="18.25"
                    r="2.5"
                    fill="#F59E0B"
                    style={{ transformOrigin: '20px 18.25px' }}
                    initial={prefersReduced ? { scale: 1 } : { scale: 0, opacity: 0 }}
                    animate={{ scale: [0, 1.3, 1], opacity: 1 }}
                    transition={{ duration: 0.42, delay: 0.78, ease: SMOOTH_EASE }}
                  />

                  {/* Marigold Discovery Pulse inside Crest */}
                  {!prefersReduced && (
                    <motion.circle
                      cx="20"
                      cy="18.25"
                      r="2.5"
                      stroke="#F59E0B"
                      strokeWidth="1.2"
                      fill="none"
                      style={{ transformOrigin: '20px 18.25px' }}
                      initial={{ scale: 1, opacity: 0 }}
                      animate={{ scale: [1, 2.7], opacity: [0.85, 0] }}
                      transition={{ duration: 0.7, delay: 0.88, ease: DRAW_EASE }}
                    />
                  )}
                </svg>
              </motion.div>
            </div>

            {/* Masked Wordmark Reveal */}
            <div className="mt-6 overflow-hidden">
              <motion.h1
                initial={prefersReduced ? { opacity: 0 } : { y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.52, delay: 0.82, ease: SMOOTH_EASE }}
                className="font-display text-4xl font-extrabold tracking-[-0.03em] text-[#13221A] sm:text-5xl"
              >
                Re<span className="text-[#15803D]">Claim</span>
              </motion.h1>
            </div>

            {/* Quiet Campus Subtitle */}
            <motion.p
              initial={prefersReduced ? { opacity: 0 } : { y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.45, delay: 1.05, ease: SMOOTH_EASE }}
              className="mt-2 text-sm font-medium tracking-wide text-[#4A5D52]"
            >
              Intelligent Campus Lost &amp; Found
            </motion.p>

            {/* Botanical Progress Hairline */}
            <div
              aria-hidden="true"
              className="mt-7 h-[3px] w-44 overflow-hidden rounded-full bg-[#DCE5DE]"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: prefersReduced ? 0.9 : 1.95,
                  delay: prefersReduced ? 0.05 : 0.22,
                  ease: DRAW_EASE,
                }}
                style={{ transformOrigin: '0% 50%' }}
                className="h-full w-full rounded-full bg-gradient-to-r from-[#15803D] via-[#0369A1] to-[#D97706]"
              />
            </div>
          </div>

          {/* Unobtrusive Skip Affordance */}
          <motion.button
            type="button"
            onClick={onComplete}
            initial={{ opacity: 0.85 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="absolute bottom-8 rounded-lg border border-[#D5E0D7] bg-white/90 px-4 py-1.5 text-xs font-semibold text-[#4A5D52] backdrop-blur-sm transition-colors hover:border-[#15803D]/40 hover:bg-white hover:text-[#13221A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
          >
            Skip
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
