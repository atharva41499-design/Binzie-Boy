import { ArrowUp, Cat, EyeOff, Hand, Volume2, Zap } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

interface TouchControlsProps {
  interactPrompt: string | null;
  zoomiesActive: boolean;
  zoomiesMeter: number;
  onMove: (x: number, y: number) => void;
  onOrbit: (dx: number, dy: number) => void;
  onJump: () => void;
  onInteract: () => void;
  onMeow: () => void;
  onCrouchChange: (crouching: boolean) => void;
  onZoomies: () => void;
}

const STICK_MAX_RADIUS = 44;
const STICK_FOLLOW_SLACK = 50;

function cleanInteractLabel(prompt: string): string {
  return prompt.replace(/^\[E\]\s*/i, '');
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  interactPrompt,
  zoomiesActive,
  zoomiesMeter,
  onMove,
  onOrbit,
  onJump,
  onInteract,
  onMeow,
  onCrouchChange,
  onZoomies,
}) => {
  const moveZoneRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const stickAnchorRef = useRef<{ x: number; y: number }>({ x: 84, y: 180 });
  const orbitPointerIdRef = useRef<number | null>(null);
  const lastOrbitPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [stickActive, setStickActive] = useState(false);
  const [stickAnchor, setStickAnchor] = useState<{ x: number; y: number } | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [crouchToggled, setCrouchToggled] = useState(false);

  useEffect(() => {
    return () => {
      onMove(0, 0);
      onCrouchChange(false);
    };
  }, [onMove, onCrouchChange]);

  const clampAnchorToZone = (x: number, y: number, rect: DOMRect) => {
    const pad = 18;
    return {
      x: Math.min(Math.max(x, pad), Math.max(pad, rect.width - pad)),
      y: Math.min(Math.max(y, pad), Math.max(pad, rect.height - pad)),
    };
  };

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const zone = moveZoneRef.current;
    if (!zone) return;
    const rect = zone.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    let anchor = stickAnchorRef.current;
    let dx = localX - anchor.x;
    let dy = localY - anchor.y;
    let dist = Math.hypot(dx, dy);

    if (dist > STICK_FOLLOW_SLACK) {
      const pull = (dist - STICK_FOLLOW_SLACK) / dist;
      anchor = clampAnchorToZone(anchor.x + dx * pull, anchor.y + dy * pull, rect);
      stickAnchorRef.current = anchor;
      setStickAnchor(anchor);
      dx = localX - anchor.x;
      dy = localY - anchor.y;
      dist = Math.hypot(dx, dy);
    }

    if (dist > STICK_MAX_RADIUS) {
      const scale = STICK_MAX_RADIUS / dist;
      dx *= scale;
      dy *= scale;
    }

    setKnobOffset({ x: dx, y: dy });
    onMove(dx / STICK_MAX_RADIUS, -dy / STICK_MAX_RADIUS);
  };

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (stickPointerIdRef.current !== null) return;
    const zone = moveZoneRef.current;
    if (!zone) return;
    const rect = zone.getBoundingClientRect();
    const anchor = clampAnchorToZone(e.clientX - rect.left, e.clientY - rect.top, rect);
    stickPointerIdRef.current = e.pointerId;
    stickAnchorRef.current = anchor;
    setStickAnchor(anchor);
    setStickActive(true);
    setKnobOffset({ x: 0, y: 0 });
    e.currentTarget.setPointerCapture(e.pointerId);
    onMove(0, 0);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const releaseStick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    stickPointerIdRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setStickActive(false);
    setStickAnchor(null);
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handleOrbitPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (orbitPointerIdRef.current !== null) return;
    orbitPointerIdRef.current = e.pointerId;
    lastOrbitPosRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleOrbitPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (orbitPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - lastOrbitPosRef.current.x;
    const dy = e.clientY - lastOrbitPosRef.current.y;
    lastOrbitPosRef.current = { x: e.clientX, y: e.clientY };
    onOrbit(dx, dy);
  };

  const releaseOrbit = (e: React.PointerEvent<HTMLDivElement>) => {
    if (orbitPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    orbitPointerIdRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const toggleCrouch = () => {
    setCrouchToggled((prev) => {
      const next = !prev;
      onCrouchChange(next);
      return next;
    });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-15 select-none">
      {/* Full Right-Half Camera Orbit Drag Pad (below top HUD bar at z-20) */}
      <div
        onPointerDown={handleOrbitPointerDown}
        onPointerMove={handleOrbitPointerMove}
        onPointerUp={releaseOrbit}
        onPointerCancel={releaseOrbit}
        aria-label="Touch camera look pad"
        className="pointer-events-auto absolute top-14 right-0 bottom-0 left-1/2 touch-none"
      />

      {/* Invisible-When-Idle Left-Half Dynamic Joystick Zone */}
      <div
        ref={moveZoneRef}
        onPointerDown={handleStickPointerDown}
        onPointerMove={handleStickPointerMove}
        onPointerUp={releaseStick}
        onPointerCancel={releaseStick}
        aria-label="Dynamic movement joystick zone"
        className="pointer-events-auto absolute top-14 right-1/2 bottom-0 left-0 touch-none"
      >
        {stickActive && stickAnchor && (
          <div
            style={{
              left: `${stickAnchor.x}px`,
              top: `${stickAnchor.y}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute flex h-28 w-28 items-center justify-center rounded-full border-2 border-amber-300/55 bg-[#10151e]/75 shadow-xl"
          >
            <div className="h-14 w-14 rounded-full border border-white/15" />
            <div
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
              className="absolute flex h-12 w-12 items-center justify-center rounded-full border border-amber-200/80 bg-amber-500/95 text-[#160f07] shadow-lg"
            >
              <Cat className="h-5 w-5" />
            </div>
          </div>
        )}
      </div>

      {/* Minimal Bottom-Right Thumb Cluster (Leap, Meow, Crouch, Zoomies, Contextual Interact) */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-auto absolute right-4 bottom-5 flex flex-col items-end gap-2 sm:right-6 sm:bottom-6"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              toggleCrouch();
            }}
            className={`flex h-11 min-w-[44px] touch-none items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-lg transition-colors ${
              crouchToggled
                ? 'border-amber-300 bg-amber-500 text-[#160f07]'
                : 'border-white/20 bg-[#10151e]/88 text-[#f5efe6]'
            }`}
          >
            <EyeOff className="h-4 w-4" />
            <span className="whitespace-nowrap">{crouchToggled ? 'Crouching' : 'Crouch'}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onZoomies();
            }}
            disabled={!zoomiesActive && zoomiesMeter < 30}
            className={`flex h-11 min-w-[44px] touch-none items-center gap-1 rounded-xl border px-3 text-xs font-semibold shadow-lg ${
              zoomiesActive
                ? 'border-orange-300 bg-orange-500 text-[#160f07]'
                : zoomiesMeter >= 30
                  ? 'border-orange-400/50 bg-[#1c1610]/90 text-orange-300 active:bg-orange-500/30'
                  : 'border-white/10 bg-[#10151e]/70 text-white/40'
            }`}
          >
            <Zap className="h-4 w-4" />
            <span className="whitespace-nowrap">Zoomies</span>
          </button>
        </div>

        <div className="flex items-end gap-2.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onMeow();
            }}
            className="flex h-12 min-w-[52px] touch-none flex-col items-center justify-center rounded-xl border border-amber-300/40 bg-[#141a24]/92 px-3.5 text-amber-300 active:bg-amber-500 active:text-[#160f07] shadow-lg"
          >
            <Volume2 className="h-4 w-4" />
            <span className="text-[10px] font-semibold">Meow</span>
          </button>

          {interactPrompt && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onInteract();
              }}
              className="flex h-14 min-w-[68px] touch-none flex-col items-center justify-center rounded-xl border border-amber-300 bg-amber-400/95 px-3.5 text-[#160f07] shadow-xl active:scale-95"
            >
              <Hand className="h-5 w-5" />
              <span className="max-w-[104px] truncate text-[11px] font-bold">
                {cleanInteractLabel(interactPrompt)}
              </span>
            </button>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="flex h-16 w-16 touch-none flex-col items-center justify-center rounded-2xl border-2 border-amber-300/75 bg-amber-500/92 text-[#160f07] active:scale-95 active:bg-amber-400 shadow-xl"
          >
            <ArrowUp className="h-6 w-6 stroke-[2.5]" />
            <span className="text-xs font-extrabold">Leap</span>
          </button>
        </div>
      </div>
    </div>
  );
};
