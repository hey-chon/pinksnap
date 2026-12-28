import React from 'react';
import { RefreshCw, Zap, ZapOff, AlertCircle, Camera, Check, Square } from 'lucide-react';

interface CanonCameraProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isCapturing: boolean;
  countdown: number | null;
  countdownRef: React.RefObject<HTMLSpanElement | null>;
  flashEnabled: boolean;
  setFlashEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  restartCamera: () => void;
  startSequence: () => void;
  cancelSequence: () => void;
  showDemoPrompt: boolean;
  demoMode: boolean;
  setDemoMode: (val: boolean) => void;
  error: string | null;
  shotsCount: number;
  maxShots: number;
}

export function CanonCamera({
  videoRef,
  isCapturing,
  countdown,
  countdownRef,
  flashEnabled,
  setFlashEnabled,
  restartCamera,
  startSequence,
  cancelSequence,
  showDemoPrompt,
  demoMode,
  setDemoMode,
  error,
  shotsCount,
  maxShots,
}: CanonCameraProps) {
  const isComplete = shotsCount >= maxShots;

  const handleShutterPress = () => {
    if (isComplete) return;
    if (isCapturing) {
      cancelSequence();
      return;
    }
    startSequence();
  };

  return (
    <div className="relative w-full max-w-[440px] sm:max-w-[640px] lg:max-w-[780px] xl:max-w-[840px] mx-auto select-none touch-manipulation flex items-center justify-center">
      {/* ── Main Aspect Ratio Frame (Canon 704 x 504 = 1.3968:1, strictly locked so overlays never drift) ── */}
      <div className="relative w-full aspect-[704/504] sm:max-w-[calc((100dvh-160px)*704/504)] flex items-center justify-center">
        
        {/* ── Live Webcam Screen (positioned precisely behind the LCD cutout) ── */}
        <div
          className="absolute z-0 overflow-hidden bg-black rounded-[4px] shadow-inner"
          style={{
            left: '8.8%',
            top: '31.6%',
            width: '45.0%',
            height: '46.6%',
          }}
        >
          {/* Fallback / Camera unavailable prompt */}
          {showDemoPrompt && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/92 text-white p-3 sm:p-4 text-center z-30 backdrop-blur-xs">
              <AlertCircle className="w-7 h-7 sm:w-8 sm:h-8 text-primary mb-1.5" />
              <p className="font-black text-[11px] sm:text-xs tracking-wider mb-1">CAMERA UNAVAILABLE</p>
              <p className="text-[9px] sm:text-[11px] text-white/70 font-medium mb-2.5 max-w-[220px] line-clamp-2">
                {error || "Could not access camera. Continue in demo mode."}
              </p>
              <button
                type="button"
                onClick={() => setDemoMode(true)}
                data-testid="button-demo-mode"
                className="bg-primary hover:bg-primary/90 text-white text-[11px] font-black px-3.5 py-1.5 rounded-full shadow-md transition-transform active:scale-95 cursor-pointer"
              >
                USE DEMO MODE
              </button>
            </div>
          )}

          {/* Mirrored Live Video Stream (GPU-locked to prevent compositor black flicker on shot) */}
          <video
            ref={videoRef}
            data-testid="camera-preview"
            autoPlay
            playsInline
            muted
            disablePictureInPicture
            style={{ transform: 'translate3d(0, 0, 0) scaleX(-1)', backfaceVisibility: 'hidden' }}
            className="w-full h-full object-cover pointer-events-none"
          />

          {/* Minimal Viewfinder Corner Brackets */}
          <div className="absolute inset-2 sm:inset-3 pointer-events-none border border-white/15 rounded-md">
            <div className="absolute top-0 left-0 w-2.5 h-2.5 sm:w-3 sm:h-3 border-t-2 border-l-2 border-white/60 -translate-x-0.5 -translate-y-0.5" />
            <div className="absolute top-0 right-0 w-2.5 h-2.5 sm:w-3 sm:h-3 border-t-2 border-r-2 border-white/60 translate-x-0.5 -translate-y-0.5" />
            <div className="absolute bottom-0 left-0 w-2.5 h-2.5 sm:w-3 sm:h-3 border-b-2 border-l-2 border-white/60 -translate-x-0.5 translate-y-0.5" />
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 sm:w-3 sm:h-3 border-b-2 border-r-2 border-white/60 translate-x-0.5 translate-y-0.5" />
          </div>

          {/* Clean Screen Controls (Top Corners - Non-intrusive) */}
          {!isCapturing && (
            <div className="absolute top-1.5 sm:top-2 inset-x-1.5 sm:inset-x-2 flex items-center justify-between z-20 pointer-events-auto">
              {/* Flash Toggle */}
              <button
                type="button"
                onClick={() => setFlashEnabled(prev => !prev)}
                data-testid="button-toggle-flash"
                aria-label={flashEnabled ? "Disable Flash" : "Enable Flash"}
                title={flashEnabled ? "Flash ON" : "Flash OFF"}
                className={`p-1.5 rounded-full touch-manipulation cursor-pointer focus:outline-none ${
                  flashEnabled
                    ? 'bg-primary/85 hover:bg-primary text-white shadow-md'
                    : 'bg-black/60 hover:bg-black/75 text-white/75 hover:text-white'
                }`}
              >
                {flashEnabled ? <Zap className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" /> : <ZapOff className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
              </button>

              {/* Flip / Refresh Camera */}
              <button
                type="button"
                onClick={restartCamera}
                data-testid="button-restart-camera"
                aria-label="Restart Camera"
                title="Restart Camera"
                className="p-1.5 rounded-full bg-black/60 hover:bg-black/75 text-white/75 hover:text-white touch-manipulation cursor-pointer focus:outline-none"
              >
                <RefreshCw className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          )}

          {/* Countdown Overlay (no backdrop-blur to avoid WebKit/Chromium video layer flicker) */}
          {countdown !== null && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 z-20 pointer-events-none">
              <span
                ref={countdownRef}
                className={`font-black text-white drop-shadow-[0_0_24px_rgba(245,61,137,0.95)] ${
                  countdown === 0 ? 'text-3xl sm:text-6xl text-pink-300' : 'text-4xl sm:text-7xl'
                }`}
              >
                {countdown === 0 ? 'SMILE!' : countdown}
              </span>
            </div>
          )}
        </div>

        {/* ── Authentic Canon Camera Frame (Overlay) ── */}
        <img
          src="/canon_camera_frame.png"
          alt="Canon Digital Camera"
          className="relative z-10 w-full h-full object-contain pointer-events-none drop-shadow-[0_16px_36px_rgba(0,0,0,0.38)]"
          draggable={false}
        />

        {/* ── Elegant Shutter Button vibed with Canon metallic theme (toggles start / stop) ── */}
        <button
          type="button"
          onClick={handleShutterPress}
          disabled={isComplete}
          data-testid="button-capture"
          aria-label={isCapturing ? "Stop Capture" : "Take Photo Shutter"}
          title={isComplete ? "Session Complete" : isCapturing ? "Stop Capturing" : "Press Shutter"}
          style={{
            left: '76.0%',
            top: '56.8%',
            width: '20.2%',
            aspectRatio: '1 / 1',
          }}
          className={`group absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center pointer-events-auto touch-manipulation focus:outline-none transition-transform duration-150 ${
            isComplete
              ? 'cursor-not-allowed'
              : 'cursor-pointer hover:brightness-105 active:brightness-95 active:scale-[0.97]'
          }`}
        >
          <style>{`
            @keyframes ps-shutter-rgb-wave {
              0% { background-position: 0% 50%; }
              50% { background-position: 100% 50%; }
              100% { background-position: 0% 50%; }
            }
            .ps-shutter-cotton-halo {
              background: linear-gradient(90deg, #ffffff, #ffd6e8, #ff9ecb, #f53d89, #ff6aa6, #ffe4f1, #ffffff);
              background-size: 260% 100%;
              animation: ps-shutter-rgb-wave 4s linear infinite;
              -webkit-mask-image: radial-gradient(circle, rgba(0, 0, 0, 0.85) 26%, rgba(0, 0, 0, 0.45) 46%, rgba(0, 0, 0, 0.12) 62%, transparent 72%);
              mask-image: radial-gradient(circle, rgba(0, 0, 0, 0.85) 26%, rgba(0, 0, 0, 0.45) 46%, rgba(0, 0, 0, 0.12) 62%, transparent 72%);
              transform: translateZ(0);
              will-change: background-position;
            }
            .ps-shutter-cotton-core {
              background: linear-gradient(90deg, #ffffff, #ffd6e8, #ff9ecb, #f53d89, #ff6aa6, #ffe4f1, #ffffff);
              background-size: 260% 100%;
              animation: ps-shutter-rgb-wave 4s linear infinite;
              -webkit-mask-image: radial-gradient(circle, rgba(0, 0, 0, 1) 36%, rgba(0, 0, 0, 0.7) 52%, rgba(0, 0, 0, 0.2) 65%, transparent 74%);
              mask-image: radial-gradient(circle, rgba(0, 0, 0, 1) 36%, rgba(0, 0, 0, 0.7) 52%, rgba(0, 0, 0, 0.2) 65%, transparent 74%);
              transform: translateZ(0);
              will-change: background-position;
            }
            @media (prefers-reduced-motion: reduce) {
              .ps-shutter-cotton-halo,
              .ps-shutter-cotton-core {
                animation: none;
              }
            }
          `}</style>
          {!isComplete && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-8 sm:-inset-10 rounded-full ps-shutter-cotton-halo opacity-85 group-hover:opacity-100 transition-opacity duration-300"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 sm:-inset-5 rounded-full ps-shutter-cotton-core opacity-95 group-hover:opacity-100 transition-opacity duration-300"
              />
            </>
          )}
          {/* Elegant Champagne-Platinum Hardware Face (Solid, No opacity drop on click) */}
          <div
            className={`relative z-10 w-full h-full rounded-full flex items-center justify-center transition-colors duration-150 ${
              isComplete
                ? 'bg-emerald-600 border-2 border-white text-white shadow-md'
                : isCapturing
                ? 'bg-[#1c1018] border-2 border-white text-white shadow-[0_3px_12px_rgba(0,0,0,0.45)]'
                : 'bg-[radial-gradient(circle_at_36%_32%,#ffffff_0%,#f5f4f8_35%,#e4e2eb_70%,#c2becb_100%)] border-2 border-white/95 shadow-[0_3px_10px_rgba(0,0,0,0.36),inset_0_1.5px_2px_rgba(255,255,255,1),inset_0_-2px_4px_rgba(0,0,0,0.2)]'
            }`}
          >
            {isComplete ? (
              <Check className="w-5 h-5 sm:w-6 sm:h-6 stroke-[3]" />
            ) : isCapturing ? (
              <Square className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
            ) : (
              <Camera className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-[#221f29] stroke-[2.2] drop-shadow-[0_1px_0_rgba(255,255,255,0.7)]" />
            )}
          </div>
        </button>

      </div>
    </div>
  );
}
