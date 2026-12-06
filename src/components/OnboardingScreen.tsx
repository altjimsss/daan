import React, { useEffect, useMemo, useRef, useState } from 'react';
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

// Exact cubic-bezier vector coordinates ported from altjimsss/Sagana
const VINE1_RAW = [
  20.0004, 20.2278,
  20.0004, 20.2278, 246, 10.2279, 254.5, 122.728,
  263, 235.228, 247.463, 286.228, 297.5, 312.228,
  347.538, 338.228, 436.5, 326.228, 416, 229.228,
  395.5, 132.228, 162.5, 143.228, 110.5, 253.228,
  58.5004, 363.228, 114.5, 424.228, 184, 455.228,
  253.5, 486.228, 426, 500.728, 426, 500.728,
  426, 500.728, 460, 500.728, 460, 500.728,
];

const VINE2_RAW = [
  20.0034, 478.5,
  20.0034, 478.5, 176.503, 506.5, 239.503, 473.59,
  302.503, 440.68, 530.503, 508.09, 389.503, 367.09,
  248.503, 226.09, 463.503, 307.59, 425.003, 202.09,
  386.503, 96.59, 246.503, 171.09, 164.003, 233.59,
  81.5034, 296.09, 5.50336, 226.59, 95.0034, 82.0898,
  184.503, -62.4103, 432.003, 90.5898, 432.003, 90.5898,
];

const VINE3_RAW = [
  20.0052, 83.2502,
  20.0052, 83.2502, 74.834, 106.436, 138.379, 344.847,
  201.924, 583.257, 302.505, 367.25, 336.005, 308.75,
  369.505, 250.25, 426.846, 126.25, 411.505, 77.2502,
  396.164, 28.2502, 349.291, 32.8716, 316.005, 103.75,
  282.72, 174.629, 256.505, -14.7498, 165.505, 25.7502,
  74.5052, 66.2502, 258.005, 530.75, 435.505, 479.75,
];

const Y_PAD = 45.0;
const INITIAL_OFFSET_X = -60.0;

const SHIFT_0 = { dx: INITIAL_OFFSET_X, dy: Y_PAD };
const SHIFT_1 = { dx: 439.9966 + INITIAL_OFFSET_X, dy: 22.228 + Y_PAD };
const SHIFT_2 = { dx: 851.9948 + INITIAL_OFFSET_X, dy: 29.5676 + Y_PAD };

const PAN_TARGETS = [0, 400, 812];

function appendCubics(raw: number[], shift: { dx: number; dy: number }): string[] {
  const cmds: string[] = [];
  for (let i = 2; i < raw.length; i += 6) {
    cmds.push(
      `C ${raw[i] + shift.dx} ${raw[i + 1] + shift.dy}, ${raw[i + 2] + shift.dx} ${
        raw[i + 3] + shift.dy
      }, ${raw[i + 4] + shift.dx} ${raw[i + 5] + shift.dy}`
    );
  }
  return cmds;
}

const ROAD_PATH_D = [
  `M ${VINE1_RAW[0] + SHIFT_0.dx} ${VINE1_RAW[1] + SHIFT_0.dy}`,
  ...appendCubics(VINE1_RAW, SHIFT_0),
  ...appendCubics(VINE2_RAW, SHIFT_1),
  ...appendCubics(VINE3_RAW, SHIFT_2),
].join(' ');

const SEG1_PATH_D = [
  `M ${VINE1_RAW[0] + SHIFT_0.dx} ${VINE1_RAW[1] + SHIFT_0.dy}`,
  ...appendCubics(VINE1_RAW, SHIFT_0),
].join(' ');

const SEG2_PATH_D = [
  `M ${VINE2_RAW[0] + SHIFT_1.dx} ${VINE2_RAW[1] + SHIFT_1.dy}`,
  ...appendCubics(VINE2_RAW, SHIFT_1),
].join(' ');

const SEG3_PATH_D = [
  `M ${VINE3_RAW[0] + SHIFT_2.dx} ${VINE3_RAW[1] + SHIFT_2.dy}`,
  ...appendCubics(VINE3_RAW, SHIFT_2),
].join(' ');

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  gps,
  onRequestGps,
  onComplete,
}) => {
  const [step, setStep] = useState(0);
  const [hasStartedDraw, setHasStartedDraw] = useState(false);
  const [ratios, setRatios] = useState<[number, number, number]>([0.33, 0.66, 1]);
  const [animNormalized, setAnimNormalized] = useState(0);
  const [jeepPose, setJeepPose] = useState<{ x: number; y: number; angle: number; visible: boolean }>({
    x: 0,
    y: 0,
    angle: 0,
    visible: false,
  });
  const animRef = useRef<number | null>(null);
  const currentNormRef = useRef(0);
  const totalLenRef = useRef(4500);
  const pathMeasureRef = useRef<SVGPathElement | null>(null);
  const seg1Ref = useRef<SVGPathElement | null>(null);
  const seg2Ref = useRef<SVGPathElement | null>(null);
  const seg3Ref = useRef<SVGPathElement | null>(null);

  const current = PAGES[step];
  const isLast = Boolean(current.isLast);

  useEffect(() => {
    if (pathMeasureRef.current && seg1Ref.current && seg2Ref.current) {
      const l1 = seg1Ref.current.getTotalLength();
      const l2 = seg2Ref.current.getTotalLength();
      const total = pathMeasureRef.current.getTotalLength() || 1;
      totalLenRef.current = total;
      setRatios([l1 / total, (l1 + l2) / total, 1]);
    }
    const timer = setTimeout(() => setHasStartedDraw(true), 350);
    return () => clearTimeout(timer);
  }, []);

  // Smoothly animate both the vector tip and the top-view jeepney along the path
  useEffect(() => {
    if (!hasStartedDraw) return;

    // Stop slightly before the off-screen/under-card tail on each slide so the jeepney stays clearly visible
    const visibleStops: [number, number, number] = [
      ratios[0] * 0.78,
      ratios[0] + (ratios[1] - ratios[0]) * 0.86,
      ratios[1] + (1 - ratios[1]) * 0.82,
    ];
    const targetNorm = 1000 * visibleStops[step];
    const startNorm = currentNormRef.current;
    const duration = 1850;
    const startDelay = 120;
    const startTime = performance.now() + startDelay;

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

    const tick = (now: number) => {
      if (now < startTime) {
        animRef.current = requestAnimationFrame(tick);
        return;
      }

      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = easeOutCubic(t);
      const curNorm = startNorm + (targetNorm - startNorm) * eased;
      currentNormRef.current = curNorm;
      setAnimNormalized(curNorm);

      if (pathMeasureRef.current) {
        const total = totalLenRef.current;
        const pxLen = (curNorm / 1000) * total;
        const pt = pathMeasureRef.current.getPointAtLength(pxLen);
        const prevPt = pathMeasureRef.current.getPointAtLength(Math.max(0, pxLen - 4));
        const dx = pt.x - prevPt.x;
        const dy = pt.y - prevPt.y;
        // jeep-top.webp faces downward (+90deg in SVG space), so rotate by atan2 - 90
        const deg = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
        setJeepPose({ x: pt.x, y: pt.y, angle: deg, visible: curNorm > 2 });
      }

      if (t < 1) {
        animRef.current = requestAnimationFrame(tick);
      }
    };

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, [hasStartedDraw, step, ratios]);

  // Scale vector cleanly into the visible upper map stage so the jeepney never hides behind the bottom card
  const STAGE_SCALE = 0.72;
  const dashOffset = Math.max(0, 1000 - animNormalized);
  const panX = useMemo(() => PAN_TARGETS[step] * STAGE_SCALE, [step]);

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
        {/* Top Dark Aesthetic Street-Grid + Continuous Winding Vector Stage */}
        <div className="relative flex-1 min-h-[54%] overflow-hidden bg-[#1B1B1D]">
          {/* Custom Zero-API-Key Minimalist Dark Street-Grid & Coastline SVG */}
          <div
            className="absolute inset-y-0 left-0 z-0 pointer-events-none transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateX(-${Math.round(panX * 0.45)}px)` }}
          >
            <svg
              width="1200"
              height="560"
              viewBox="0 0 1200 560"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="opacity-90"
            >
              {/* Subtle architectural blocks */}
              <rect x="40" y="60" width="110" height="75" rx="14" fill="#232326" />
              <rect x="180" y="55" width="95" height="90" rx="14" fill="#222225" />
              <rect x="75" y="175" width="130" height="80" rx="14" fill="#232326" />
              <rect x="255" y="190" width="120" height="95" rx="16" fill="#222225" />
              <rect x="425" y="75" width="140" height="85" rx="16" fill="#232326" />
              <rect x="465" y="210" width="115" height="105" rx="16" fill="#222225" />
              <rect x="630" y="105" width="125" height="90" rx="16" fill="#232326" />
              <rect x="795" y="80" width="105" height="110" rx="16" fill="#222225" />

              {/* Subtle Balayan Bay coastal contour on Panel 3 */}
              <path
                d="M 910 0 C 940 120, 880 230, 935 350 C 975 435, 950 500, 995 560 L 1200 560 L 1200 0 Z"
                fill="#151817"
              />
              <path
                d="M 910 0 C 940 120, 880 230, 935 350 C 975 435, 950 500, 995 560"
                stroke="#B6FF00"
                strokeOpacity="0.14"
                strokeWidth="2"
                strokeDasharray="6 8"
              />

              {/* Secondary street grid */}
              <path
                d="M 0 155 L 920 155 M 0 305 L 930 305 M 165 0 L 165 520 M 395 0 L 395 520 M 605 0 L 605 520 M 775 0 L 775 520"
                stroke="#2B2B2F"
                strokeWidth="1.5"
              />

              {/* Main arterial Mabini road lines */}
              <path
                d="M -20 90 C 140 95, 220 195, 395 195 C 570 195, 670 130, 930 220"
                stroke="#35353A"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <path
                d="M 240 0 C 245 140, 290 250, 260 440 M 540 0 C 535 160, 585 270, 560 440"
                stroke="#323237"
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* Faint lime intersection beacons */}
              <circle cx="245" cy="155" r="18" stroke="#B6FF00" strokeOpacity="0.12" strokeWidth="1.5" />
              <circle cx="245" cy="155" r="4" fill="#B6FF00" fillOpacity="0.3" />
              <circle cx="558" cy="182" r="20" stroke="#B6FF00" strokeOpacity="0.12" strokeWidth="1.5" />
              <circle cx="558" cy="182" r="4" fill="#B6FF00" fillOpacity="0.3" />
              <circle cx="910" cy="215" r="22" stroke="#B6FF00" strokeOpacity="0.16" strokeWidth="1.5" />
              <circle cx="910" cy="215" r="4.5" fill="#B6FF00" fillOpacity="0.35" />
            </svg>
          </div>
          {/* Soft Dark Vignette Overlay so the neon-lime vector pops */}
          <div
            className="absolute inset-0 z-[1] pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(24,24,26,0.68) 0%, rgba(24,24,26,0.18) 48%, rgba(31,31,31,0.92) 100%)',
            }}
          />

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

          {/* Continuous Animated Lime Vector (exact Sagana path, scaled to stay above bottom card) */}
          <div
            className="absolute inset-x-0 top-12 z-[5] h-[420px] pointer-events-none transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] origin-top-left"
            style={{ transform: `translateX(-${panX}px)` }}
          >
            <svg
              width={Math.round(1360 * STAGE_SCALE)}
              height={Math.round(600 * STAGE_SCALE)}
              viewBox="0 0 1360 600"
              fill="none"
              className="overflow-visible"
            >
              {/* Hidden measurement paths */}
              <path ref={pathMeasureRef} d={ROAD_PATH_D} stroke="none" fill="none" />
              <path ref={seg1Ref} d={SEG1_PATH_D} stroke="none" fill="none" />
              <path ref={seg2Ref} d={SEG2_PATH_D} stroke="none" fill="none" />
              <path ref={seg3Ref} d={SEG3_PATH_D} stroke="none" fill="none" />

              <defs>
                <mask id="daan-road-reveal" maskUnits="userSpaceOnUse">
                  <path
                    d={ROAD_PATH_D}
                    pathLength={1000}
                    stroke="#FFFFFF"
                    strokeWidth="56"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={1000}
                    strokeDashoffset={dashOffset}
                  />
                </mask>
              </defs>

              <g mask="url(#daan-road-reveal)">
                {/* Subtle dark shadow */}
                <path
                  d={ROAD_PATH_D}
                  stroke="rgba(0,0,0,0.35)"
                  strokeWidth="46"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  transform="translate(0, 6)"
                />
                {/* Main DAAN Neon Lime Vector */}
                <path
                  d={ROAD_PATH_D}
                  stroke="#B6FF00"
                  strokeWidth="38"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Dashed center markings */}
                <path
                  d={ROAD_PATH_D}
                  stroke="#101010"
                  strokeWidth="2.5"
                  strokeDasharray="10 12"
                  strokeLinecap="round"
                  opacity="0.32"
                />
              </g>

              {/* Top-view Jeepney trailing the road at the tip of the vector */}
              {jeepPose.visible && (
                <g
                  transform={`translate(${jeepPose.x}, ${jeepPose.y}) rotate(${jeepPose.angle})`}
                >
                  <image
                    href="/jeep-top.webp"
                    x={-32}
                    y={-48}
                    width={64}
                    height={96}
                    preserveAspectRatio="xMidYMid meet"
                  />
                </g>
              )}
            </svg>
          </div>

          {/* Foreground Scene Cards (raised cleanly above the bottom card) */}
          <div className="relative z-30 h-full flex items-end justify-center px-6 pb-16 pt-4 pointer-events-none">
            {step === 0 && (
              <div
                key="scene-0"
                className="pointer-events-auto w-full max-w-[310px] rounded-2xl bg-[#141416]/85 backdrop-blur-md border border-white/10 px-4 py-3 shadow-2xl animate-screen-enter flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#B6FF00]">
                    Mabini, Batangas
                  </span>
                  <p className="text-sm font-extrabold text-white truncate">
                    Jollibee Crossing → Anilao Pier
                  </p>
                  <p className="text-[11px] text-[#B0B0B0]">
                    Walk 2m · Tricycle 12m · ₱45
                  </p>
                </div>
                <div className="w-9 h-9 rounded-full bg-[#B6FF00] text-[#101010] flex items-center justify-center shrink-0">
                  <Navigation className="w-4 h-4 stroke-[2.5]" />
                </div>
              </div>
            )}

            {step === 1 && (
              <div
                key="scene-1"
                className="pointer-events-auto w-full max-w-[310px] rounded-2xl bg-[#141416]/85 backdrop-blur-md border border-white/10 px-4 py-3 shadow-2xl space-y-2 animate-screen-enter"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B6FF00] text-[#101010] px-2.5 py-0.5 text-[11px] font-extrabold">
                    <Bus className="w-3 h-3" />
                    <span>Crossing TODA → Anilao</span>
                  </span>
                  <span className="text-xs font-extrabold text-[#B6FF00]">₱45</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-white font-semibold">
                  <Bell className="w-3.5 h-3.5 text-[#B6FF00] shrink-0" />
                  <span>"You're approaching Anilao Pier!"</span>
                </div>
              </div>
            )}

            {step === 2 && (
              <div
                key="scene-2"
                className="pointer-events-auto w-full max-w-[310px] rounded-2xl bg-[#141416]/85 backdrop-blur-md border border-white/10 px-4 py-3 shadow-2xl space-y-2 animate-screen-enter"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[#B6FF00] text-[#101010] flex items-center justify-center">
                      <Radio className="w-3.5 h-3.5" />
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
                  className="w-full rounded-xl bg-white/10 hover:bg-white/15 px-3 py-1.5 flex items-center justify-between text-left active:scale-[0.98] transition-all"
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
              className="h-[56px] w-[165px] rounded-full font-bold text-[15px] text-[#101010] bg-[#B6FF00] hover:bg-[#B6FF00]/90 flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-none"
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
