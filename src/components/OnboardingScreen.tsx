import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Bus,
  Check,
  LocateFixed,
  MapPin,
  Navigation,
  Radio,
} from 'lucide-react';
import { DaanLogo } from '@/components/DaanLogo';
import { cn } from '@/lib/utils';
import type { GpsState } from '@/types/daan';

interface OnboardingScreenProps {
  gps: GpsState;
  onRequestGps: () => void;
  onComplete: () => void;
}

interface PageData {
  id: string;
  eyebrow: string;
  headline: string;
  body: string;
  isLast?: boolean;
}

const PAGES: PageData[] = [
  {
    id: 'connect',
    eyebrow: 'NAVIGATE',
    headline: 'Know the road\nbefore you ride',
    body: 'DAAN teaches you how to reach destinations in Mabini, Batangas step by step — showing exact jeepney and tricycle routes.',
  },
  {
    id: 'commute',
    eyebrow: 'COMMUTE',
    headline: 'Every sakayan,\nbabaan & pamasahe',
    body: 'See where to board, where to transfer, and how much ₱ fare to prepare — with approaching-stop reminders along the way.',
  },
  {
    id: 'thrive',
    eyebrow: 'TOGETHER',
    headline: 'Share your\nbyahe live',
    body: 'Explore real OpenStreetMap streets in Mabini and share your live location link with family or friends when meeting up.',
    isLast: true,
  },
];

// Continuous winding road path spanning 3 horizontal viewports (1284 x 420)
const ROAD_PATH_D =
  'M 20 75 C 140 30, 210 155, 195 235 C 180 315, 290 360, 355 265 C 420 170, 510 120, 610 215 C 700 300, 650 385, 765 340 C 865 300, 895 155, 995 145 C 1095 135, 1110 290, 1245 255';

const TOTAL_ROAD_LENGTH = 1850;
const DRAW_TARGETS = [610, 1240, 1850];
const PAN_OFFSETS = [0, 415, 830];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  gps,
  onRequestGps,
  onComplete,
}) => {
  const [step, setStep] = useState(0);
  const current = PAGES[step];
  const isLast = Boolean(current.isLast);

  const drawnLength = DRAW_TARGETS[step];
  const dashOffset = Math.max(0, TOTAL_ROAD_LENGTH - drawnLength);
  const panX = PAN_OFFSETS[step];

  const handleNext = () => {
    if (isLast) {
      onComplete();
    } else {
      setStep((s) => Math.min(PAGES.length - 1, s + 1));
    }
  };

  const handlePrev = () => {
    setStep((s) => Math.max(0, s - 1));
  };

  return (
    <div className="fixed inset-0 z-[800] bg-[#141414] flex justify-center animate-screen-enter">
      <div className="relative w-full max-w-[460px] h-dvh bg-[#1F1F1F] overflow-hidden flex flex-col">
        {/* Top Dark Illustration & Continuous Winding Road Stage */}
        <div
          className="relative flex-1 min-h-[54%] overflow-hidden"
          style={{
            background: 'linear-gradient(180deg, #2A2A2A 0%, #2D2D2D 55%, #232323 100%)',
          }}
        >
          {/* Top Brand + Skip */}
          <div className="relative z-20 flex items-center justify-between px-6 pt-[max(1rem,env(safe-area-inset-top))]">
            <div className="flex items-center gap-2">
              <DaanLogo size={30} />
              <span className="text-sm font-extrabold tracking-tight text-white">DAAN</span>
            </div>
            {!isLast && (
              <button
                type="button"
                onClick={onComplete}
                className="text-xs font-bold text-[#B0B0B0] hover:text-white px-3 py-1.5 rounded-full active:scale-95 transition-all"
              >
                Skip
              </button>
            )}
          </div>

          {/* Continuous Animated Lime Road SVG (panned across 3 scenes) */}
          <div
            className="absolute inset-x-0 top-10 h-[360px] pointer-events-none transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
            style={{ transform: `translateX(-${panX}px)` }}
          >
            <svg
              width="1320"
              height="380"
              viewBox="0 0 1320 380"
              fill="none"
              className="overflow-visible"
            >
              {/* Subtle dark road shadow */}
              <path
                d={ROAD_PATH_D}
                stroke="rgba(0,0,0,0.35)"
                strokeWidth="44"
                strokeLinecap="round"
                strokeLinejoin="round"
                transform="translate(0, 6)"
              />
              {/* Main DAAN Neon Lime Road */}
              <path
                d={ROAD_PATH_D}
                stroke="#B6FF00"
                strokeWidth="34"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={TOTAL_ROAD_LENGTH}
                strokeDashoffset={dashOffset}
                style={{
                  transition: 'stroke-dashoffset 750ms cubic-bezier(0.32, 0.72, 0, 1)',
                }}
              />
              {/* Dashed center lane markings */}
              <path
                d={ROAD_PATH_D}
                stroke="#101010"
                strokeWidth="2.5"
                strokeDasharray="10 12"
                strokeLinecap="round"
                opacity="0.35"
              />
            </svg>
          </div>

          {/* Foreground Scene Cards (one per step) */}
          <div className="relative z-10 h-full flex items-center justify-center px-6 pb-8 pt-4">
            {step === 0 && (
              <div
                key="scene-0"
                className="w-full max-w-[300px] rounded-3xl bg-[#1F1F1F]/90 backdrop-blur-md border border-white/10 p-4 shadow-2xl animate-screen-enter"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#B6FF00]">
                    Mabini, Batangas
                  </span>
                  <Navigation className="w-4 h-4 text-[#B6FF00]" />
                </div>
                <p className="text-base font-extrabold text-white">Poblacion → Anilao Pier</p>
                <p className="text-xs text-[#B0B0B0] mt-1">
                  Walk 3m · Jeepney 11m · ₱15 pamasahe
                </p>
              </div>
            )}

            {step === 1 && (
              <div
                key="scene-1"
                className="w-full max-w-[300px] rounded-3xl bg-[#1F1F1F]/90 backdrop-blur-md border border-white/10 p-4 shadow-2xl space-y-2.5 animate-screen-enter"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B6FF00] text-[#101010] px-2.5 py-0.5 text-[11px] font-extrabold">
                    <Bus className="w-3 h-3" />
                    <span>Jeepney · San Teodoro</span>
                  </span>
                  <span className="text-xs font-extrabold text-[#B6FF00]">₱15</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-white font-semibold">
                  <Bell className="w-3.5 h-3.5 text-[#B6FF00] shrink-0" />
                  <span>"Approaching your babaan!"</span>
                </div>
              </div>
            )}

            {step === 2 && (
              <div
                key="scene-2"
                className="w-full max-w-[300px] rounded-3xl bg-[#1F1F1F]/90 backdrop-blur-md border border-white/10 p-4 shadow-2xl space-y-2.5 animate-screen-enter"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-[#B6FF00] text-[#101010] flex items-center justify-center">
                      <Radio className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-white">Live Location Share</p>
                      <p className="text-[10px] text-[#B0B0B0]">OpenStreetMap + GPS</p>
                    </div>
                  </div>
                  <MapPin className="w-4 h-4 text-[#B6FF00]" />
                </div>
                <button
                  type="button"
                  onClick={onRequestGps}
                  className="w-full rounded-xl bg-white/10 hover:bg-white/15 px-3 py-2 flex items-center justify-between text-left active:scale-[0.98] transition-all"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white">
                    <LocateFixed className="w-3.5 h-3.5 text-[#B6FF00]" />
                    <span>
                      {gps.status === 'active'
                        ? 'GPS Location Active'
                        : 'Enable GPS (Optional)'}
                    </span>
                  </span>
                  {gps.status === 'active' && (
                    <Check className="w-3.5 h-3.5 text-[#B6FF00]" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Dark Rounded Card (Sagana-inspired) */}
        <div className="relative z-20 -mt-8 rounded-t-[42px] bg-[#1F1F1F] px-8 pt-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_28px_rgba(0,0,0,0.55)] flex flex-col justify-between min-h-[340px]">
          <div>
            {/* Eyebrow + Horizontal 3-Step Numbered Stepper */}
            <div className="flex items-center justify-between mb-4">
              <span
                key={`eyebrow-${step}`}
                className="text-xs font-bold tracking-[2px] uppercase text-[#B6FF00] animate-screen-enter"
              >
                {current.eyebrow}
              </span>

              {/* 3-Step Horizontal Stepper (1 — 2 — 3) */}
              <div className="flex items-center">
                {PAGES.map((p, idx) => {
                  const isCompleted = idx < step;
                  const isActive = idx === step;
                  return (
                    <React.Fragment key={p.id}>
                      <button
                        type="button"
                        onClick={() => setStep(idx)}
                        aria-label={`Step ${idx + 1}`}
                        className={cn(
                          'w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold transition-all duration-300',
                          isCompleted
                            ? 'bg-[#B6FF00] text-[#101010]'
                            : isActive
                            ? 'bg-[#9ABF2E] text-[#101010]'
                            : 'border-2 border-[#E0F0C0]/50 text-[#E0F0C0]/60'
                        )}
                      >
                        {isCompleted ? <Check className="w-3 h-3 stroke-[3]" /> : idx + 1}
                      </button>
                      {idx < PAGES.length - 1 && (
                        <div
                          className={cn(
                            'w-4 h-[2.5px] rounded-full mx-0.5 transition-colors duration-300',
                            idx < step ? 'bg-[#B6FF00]' : 'bg-[#E0F0C0]/30'
                          )}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Staggered Slide-up Headline & Body */}
            <div key={`copy-${step}`} className="animate-screen-enter space-y-3">
              <h1 className="text-[30px] font-bold leading-[1.15] text-[#F5F5F5] whitespace-pre-line tracking-tight">
                {current.headline}
              </h1>
              <p className="text-[14px] leading-[1.55] text-[#B0B0B0]">{current.body}</p>
            </div>
          </div>

          {/* Bottom Controls: Circular Back + Pill Next / Get Started */}
          <div className="flex items-center justify-between pt-6">
            {step > 0 ? (
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous slide"
                className="w-[56px] h-[56px] rounded-full bg-[#1F1F1F] border-[1.5px] border-[#6B6B6B] text-[#B0B0B0] hover:text-white hover:border-white/50 flex items-center justify-center transition-all active:scale-90"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <div className="w-[56px]" />
            )}

            <button
              type="button"
              onClick={handleNext}
              className={cn(
                'h-[56px] w-[165px] rounded-full font-bold text-[15px] text-[#101010] flex items-center justify-center gap-2 transition-all active:scale-95 shadow-[0_6px_20px_rgba(182,255,0,0.3)]',
                isLast ? 'bg-[#B6FF00]' : 'bg-[#9ABF2E] hover:bg-[#B6FF00]'
              )}
            >
              <span>{isLast ? 'Get Started' : 'Next'}</span>
              {isLast && <ArrowRight className="w-4 h-4 stroke-[2.5] animate-pulse" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
