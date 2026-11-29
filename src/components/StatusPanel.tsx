import {
  Camera,
  CheckSquare,
  ChevronDown,
  CloudRain,
  Eye,
  ListChecks,
  Mic,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Square,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { HudSnapshot } from '../game/types';

interface StatusPanelProps {
  open: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  hud: HudSnapshot;
  muted: boolean;
  touchEnabled: boolean;
  onToggleTouchControls: () => void;
  onToggleMute: () => void;
  onOpenVoiceStudio: () => void;
  onTogglePhotoMode: () => void;
  onCycleCamera: () => void;
  onToggleMonsoon: () => void;
  onToggleSandboxNight: () => void;
  onRestart: () => void;
}

const STOP = (e: React.SyntheticEvent) => {
  e.stopPropagation();
};

export const StatusPanel: React.FC<StatusPanelProps> = ({
  open,
  onToggleOpen,
  onClose,
  hud,
  muted,
  touchEnabled,
  onToggleTouchControls,
  onToggleMute,
  onOpenVoiceStudio,
  onTogglePhotoMode,
  onCycleCamera,
  onToggleMonsoon,
  onToggleSandboxNight,
  onRestart,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [bucketOpen, setBucketOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleDocPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', handleDocPointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handleDocPointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const bucketDoneCount = hud.bucketList.filter((b) => b.done).length;
  const bucketTotalCount = hud.bucketList.length;

  return (
    <div
      ref={containerRef}
      onPointerDown={STOP}
      onPointerUp={STOP}
      onTouchStart={STOP}
      className="pointer-events-auto relative"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onPointerDown={STOP}
        onClick={(e) => {
          e.stopPropagation();
          onToggleOpen();
        }}
        className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold shadow-lg transition-colors cursor-pointer ${
          open
            ? 'border-amber-400/65 bg-[#1a1510]/94 text-amber-200'
            : 'border-white/15 bg-[#10151e]/90 text-[#f5efe6] hover:border-amber-400/45'
        }`}
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
        <span>Status</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          onPointerDown={STOP}
          className="absolute right-0 mt-2 max-h-[78vh] w-72 overflow-y-auto rounded-xl border border-white/15 bg-[#10151e]/96 p-3.5 shadow-2xl sm:w-80"
        >
          {/* Phase Metrics & Meters */}
          <div className="space-y-2.5">
            {hud.comboCount > 1 && (
              <div className="flex items-center justify-between rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-xs">
                <span className="font-bold text-amber-300">
                  Chaos Combo x{Math.min(4, hud.comboCount)}
                </span>
                <span className="font-mono-tabular text-[11px] text-amber-200">{hud.comboTimer}s</span>
              </div>
            )}

            {hud.phase === 'chaos' ? (
              <>
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#c9bfb0]">Hooman Energy</span>
                    <span className="font-mono-tabular font-semibold text-amber-300">
                      {hud.hoomanEnergy}%
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded bg-white/10">
                    <div
                      className="h-full bg-amber-400 transition-all duration-150"
                      style={{ width: `${hud.hoomanEnergy}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#c9bfb0]">Air-Jail Patience Risk</span>
                    <span className="font-mono-tabular text-[#e5988b]">{hud.patienceWarning}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-white/10">
                    <div
                      className="h-full bg-rose-400 transition-all duration-150"
                      style={{ width: `${hud.patienceWarning}%` }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/4 px-2.5 py-1.5 text-xs">
                <span className="text-[#c9bfb0]">Chaos Score</span>
                <span className="font-mono-tabular font-semibold text-amber-300">
                  {hud.stats.chaosScore}
                </span>
              </div>
            )}

            {/* Noise Meter (Moved out of permanent corner HUD into Status) */}
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-[#c9bfb0]">
                  {hud.phase === 'heist' || hud.phase === 'transitioning'
                    ? 'Midnight Noise Alert'
                    : 'Noise Meter'}
                </span>
                <span className="font-mono-tabular font-semibold text-rose-300">
                  {hud.noiseLevel}%
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-white/10">
                <div
                  className="h-full bg-rose-400 transition-all duration-150"
                  style={{ width: `${hud.noiseLevel}%` }}
                />
              </div>
              {hud.hiddenSafe && (
                <p className="mt-1 text-[11px] font-medium text-emerald-300">
                  Hidden safely in cover
                </p>
              )}
            </div>

            {/* Zoomies Meter */}
            <div>
              <div className="flex justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-[#c9bfb0]">
                  <Zap className="h-3 w-3 text-orange-400" />
                  Zoomies Meter [Shift]
                </span>
                <span className="font-mono-tabular text-amber-200">{hud.zoomiesMeter}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-white/10">
                <div
                  className="h-full bg-orange-400 transition-all duration-150"
                  style={{ width: `${hud.zoomiesMeter}%` }}
                />
              </div>
            </div>

            {/* Neighbor Escalation */}
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-[#c9bfb0]">Neighbor Escalation</span>
                <span className="font-mono-tabular text-rose-300">{hud.neighborAnnoyance}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-white/10">
                <div
                  className="h-full bg-red-400 transition-all duration-150"
                  style={{ width: `${hud.neighborAnnoyance}%` }}
                />
              </div>
            </div>
          </div>

          {/* Bucket List Expandable Section */}
          {bucketTotalCount > 0 && (
            <div className="mt-3 border-t border-white/10 pt-2.5">
              <button
                type="button"
                onPointerDown={STOP}
                onClick={(e) => {
                  e.stopPropagation();
                  setBucketOpen((b) => !b);
                }}
                className="flex w-full items-center justify-between rounded-lg border border-white/12 bg-[#18202c] px-2.5 py-2 text-xs font-medium text-[#f5efe6] hover:border-amber-400/45 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ListChecks className="h-3.5 w-3.5 text-amber-400" />
                  <span>
                    Bucket List ({bucketDoneCount}/{bucketTotalCount})
                  </span>
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#a99f91] transition-transform ${
                    bucketOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {bucketOpen && (
                <div className="mt-2 max-h-44 space-y-1 overflow-y-auto rounded-lg border border-white/10 bg-black/30 p-2 text-[11px]">
                  {hud.bucketList.map((item) => (
                    <div
                      key={item.id}
                      className={`flex items-start gap-1.5 ${
                        item.done ? 'text-emerald-300 line-through' : 'text-[#ddd4c6]'
                      }`}
                    >
                      {item.done ? (
                        <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8b8173]" />
                      )}
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Camera, Environment & System Controls */}
          <div className="mt-3 border-t border-white/10 pt-2.5">
            <div className="mb-1.5 text-[10px] font-semibold tracking-wider text-amber-300/80 uppercase">
              Camera &amp; Settings
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onPointerDown={STOP}
                onClick={(e) => {
                  e.stopPropagation();
                  onCycleCamera();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#19202d] px-2.5 py-1.5 text-xs font-medium text-[#f5efe6] hover:border-amber-400/45 cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className="truncate">{hud.cameraPreset} [V]</span>
              </button>

              <button
                type="button"
                onPointerDown={STOP}
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePhotoMode();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#19202d] px-2.5 py-1.5 text-xs font-medium text-[#f5efe6] hover:border-amber-400/45 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>Photo [P]</span>
              </button>

              <button
                type="button"
                onPointerDown={STOP}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenVoiceStudio();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#19202d] px-2.5 py-1.5 text-xs font-medium text-[#f5efe6] hover:border-amber-400/45 cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>Voice Studio</span>
              </button>

              <button
                type="button"
                onPointerDown={STOP}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleTouchControls();
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  touchEnabled
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                    : 'border-white/12 bg-[#19202d] text-[#f5efe6] hover:border-amber-400/45'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>Touch Pad</span>
              </button>

              <button
                type="button"
                onPointerDown={STOP}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleMonsoon();
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  hud.monsoonMode
                    ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                    : 'border-white/12 bg-[#19202d] text-[#f5efe6] hover:border-amber-400/45'
                }`}
              >
                <CloudRain className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>Monsoon [R]</span>
              </button>

              {hud.phase === 'sandbox' ? (
                <button
                  type="button"
                  onPointerDown={STOP}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSandboxNight();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#19202d] px-2.5 py-1.5 text-xs font-medium text-[#f5efe6] hover:border-amber-400/45 cursor-pointer"
                >
                  <Moon className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span className="truncate">Day / Night</span>
                </button>
              ) : (
                <button
                  type="button"
                  onPointerDown={STOP}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMute();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#19202d] px-2.5 py-1.5 text-xs font-medium text-[#f5efe6] hover:border-amber-400/45 cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  )}
                  <span>{muted ? 'Unmute' : 'Mute Audio'}</span>
                </button>
              )}

              {hud.phase === 'sandbox' && (
                <button
                  type="button"
                  onPointerDown={STOP}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMute();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#19202d] px-2.5 py-1.5 text-xs font-medium text-[#f5efe6] hover:border-amber-400/45 cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="h-3.5 w-3.5 shrink-0 text-rose-300" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  )}
                  <span>{muted ? 'Unmute' : 'Mute Audio'}</span>
                </button>
              )}

              <button
                type="button"
                onPointerDown={STOP}
                onClick={(e) => {
                  e.stopPropagation();
                  onRestart();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/30 bg-[#23181a] px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:border-rose-400/60 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span>Restart Mode</span>
              </button>
            </div>
          </div>

          <p className="mt-3 hidden border-t border-white/10 pt-2 text-[10px] leading-relaxed text-[#9b9183] sm:block">
            WASD Move · Drag / J-L Look · Space Leap · Q Meow · E Interact · C Crouch · X Purr · Z Lie
            Down · F Loaf · G Bread · H Groom
          </p>
        </div>
      )}
    </div>
  );
};
