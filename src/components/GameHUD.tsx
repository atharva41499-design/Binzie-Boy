import { Camera, ChevronDown, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import type { HudSnapshot } from '../game/types';
import { ActionDropdown } from './ActionDropdown';
import { StatusPanel } from './StatusPanel';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  touchEnabled: boolean;
  onToggleTouchControls: () => void;
  onToggleMute: () => void;
  onOpenVoiceStudio: () => void;
  onTogglePhotoMode: () => void;
  onCycleCamera: () => void;
  onSnapPhoto: () => void;
  onToggleMonsoon: () => void;
  onToggleSandboxNight: () => void;
  onRestart: () => void;
  onTogglePurr: () => void;
  onLoaf: () => void;
  onBread: () => void;
  onLieDown: () => void;
  onGroom: () => void;
  onStretchYawn: () => void;
}

const STOP = (e: React.SyntheticEvent) => {
  e.stopPropagation();
};

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  touchEnabled,
  onToggleTouchControls,
  onToggleMute,
  onOpenVoiceStudio,
  onTogglePhotoMode,
  onCycleCamera,
  onSnapPhoto,
  onToggleMonsoon,
  onToggleSandboxNight,
  onRestart,
  onTogglePurr,
  onLoaf,
  onBread,
  onLieDown,
  onGroom,
  onStretchYawn,
}) => {
  const [openMenu, setOpenMenu] = useState<'actions' | 'status' | null>(null);
  const [objectiveExpanded, setObjectiveExpanded] = useState(false);

  if (hud.photoMode) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center px-4">
        <div
          onPointerDown={STOP}
          className="pointer-events-auto flex items-center gap-3 rounded-xl border border-white/15 bg-[#10151e]/92 px-4 py-2.5 shadow-xl"
        >
          <span className="text-xs font-medium text-[#d8cfc1]">
            Binzie Photo Mode · Drag to frame Brownie
          </span>
          <button
            type="button"
            onClick={onSnapPhoto}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-[#160f07] hover:bg-amber-400 cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            Save PNG Snapshot
          </button>
          <button
            type="button"
            onClick={onTogglePhotoMode}
            className="rounded-lg border border-white/15 bg-[#1b2230] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#232c3d] cursor-pointer"
          >
            Resume [P]
          </button>
        </div>
      </div>
    );
  }

  const allLootCollected = hud.heist.salmonTin && hud.heist.churuTube && hud.heist.hairTieStash;
  const isHeistPhase = hud.phase === 'heist' || hud.phase === 'transitioning';
  const modeLabel =
    hud.phase === 'chaos'
      ? 'Act 1: Exhaust Hoomans'
      : isHeistPhase
        ? 'Act 2: Midnight Heist'
        : 'Free Binzie Sandbox';

  const summaryObjective =
    hud.phase === 'chaos'
      ? `Exhaust hoomans (${hud.hoomanEnergy}% left)`
      : isHeistPhase
        ? allLootCollected
          ? 'All loot grabbed — escape to Balcony!'
          : `Steal 3 stashes (${
              Number(hud.heist.salmonTin) +
              Number(hud.heist.churuTube) +
              Number(hud.heist.hairTieStash)
            }/3)`
        : 'Explore 4B, 401, 402, Rooftop & Street';

  const visibleBubbles = hud.bubbles.slice(-2);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Row: Minimal Room/Objective Chip Left + Actions & Status Menus Right */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex flex-col items-start gap-1.5">
          <button
            type="button"
            onPointerDown={STOP}
            onClick={(e) => {
              e.stopPropagation();
              setObjectiveExpanded((prev) => !prev);
            }}
            className="pointer-events-auto max-w-[240px] rounded-xl border border-white/12 bg-[#10151e]/94 px-3 py-2 text-left shadow-lg transition-colors hover:border-amber-400/40 sm:max-w-xs cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-amber-300">
              <span className="truncate">
                {hud.roomName} · {modeLabel}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-amber-300/75 transition-transform ${
                  objectiveExpanded ? 'rotate-180' : ''
                }`}
              />
            </div>

            <p className="mt-0.5 truncate text-[11px] text-[#ddd4c6]">{summaryObjective}</p>

            {objectiveExpanded && (
              <div className="mt-2 border-t border-white/10 pt-2 text-[11px] leading-snug text-[#d4cab9]">
                {hud.phase === 'chaos' && (
                  <p>
                    Back-jump hoomans, hunt pigeons, ring &amp; invade 401/402, claw sofas, or mash
                    the laptop!
                  </p>
                )}
                {hud.phase === 'sandbox' && (
                  <p>
                    Prowl 4B, 401 &amp; 402, nuzzle Lulza, woo Gangster Minu, hunt pigeons, or test
                    poses in Actions.
                  </p>
                )}
                {isHeistPhase && (
                  <div className="space-y-1">
                    <div className={hud.heist.salmonTin ? 'text-emerald-300 line-through' : ''}>
                      • Salmon Tin (Top of Silver Fridge)
                    </div>
                    <div className={hud.heist.churuTube ? 'text-emerald-300 line-through' : ''}>
                      • Churu Tube (Study Green Shelf)
                    </div>
                    <div className={hud.heist.hairTieStash ? 'text-emerald-300 line-through' : ''}>
                      • Hair-Tie Stash (Bedroom Rack)
                    </div>
                    {allLootCollected && (
                      <div className="pt-0.5 font-semibold text-amber-300">
                        → Escape out the French doors to the Balcony!
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </button>

          {/* Contextual Heist Noise Peek (only when noisy during stealth heist) */}
          {hud.phase === 'heist' && hud.noiseLevel > 12 && (
            <div className="rounded-lg border border-rose-400/45 bg-[#1b1014]/92 px-2.5 py-1 text-[11px] font-semibold text-rose-200 shadow">
              Noise Alert: {hud.noiseLevel}%{hud.hiddenSafe ? ' · Hidden' : ''}
            </div>
          )}

          {/* Compact Active State / Carrying Tags */}
          {(hud.carryingItem ||
            hud.catnipRemaining > 0 ||
            hud.laserActive ||
            hud.caughtPigeon ||
            hud.wetPaws ||
            hud.deliveryActive) && (
            <div className="flex max-w-[260px] flex-wrap gap-1 text-[10px] font-semibold sm:max-w-xs">
              {hud.carryingItem && (
                <span className="rounded border border-amber-400/40 bg-[#1a140c]/90 px-2 py-0.5 text-amber-200">
                  In mouth: {hud.carryingItem}
                </span>
              )}
              {hud.deliveryActive && (
                <span className="rounded border border-yellow-400/45 bg-yellow-400/20 px-2 py-0.5 text-yellow-200">
                  Blinkit Bag Outside 4B!
                </span>
              )}
              {hud.wetPaws && (
                <span className="rounded border border-cyan-400/40 bg-cyan-500/20 px-2 py-0.5 text-cyan-200">
                  Wet Paws
                </span>
              )}
              {hud.caughtPigeon && (
                <span className="rounded border border-orange-400/45 bg-orange-500/25 px-2 py-0.5 text-orange-200">
                  Live Pigeon · Drop by Hooman/Minu/Lulza
                </span>
              )}
              {hud.catnipRemaining > 0 && (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-400/35 bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
                  <Sparkles className="h-3 w-3" />
                  Catnip ({hud.catnipRemaining}s)
                </span>
              )}
              {hud.laserActive && (
                <span className="rounded border border-rose-400/35 bg-rose-500/20 px-2 py-0.5 text-rose-300">
                  Laser Active
                </span>
              )}
            </div>
          )}

          {/* Compact Pushed-Aside NPC Comments (max 2, edge-aligned) */}
          {visibleBubbles.length > 0 && (
            <div className="flex max-w-[205px] flex-col items-start gap-1 sm:max-w-[235px]">
              {visibleBubbles.map((b) => (
                <div
                  key={b.id}
                  className="line-clamp-2 rounded-md border border-white/10 bg-[#0d121a]/82 px-2 py-1 text-[10px] leading-snug text-[#efe8dc]/95 shadow sm:text-[11px]"
                >
                  <span
                    className={`font-semibold ${
                      b.speaker === 'Neighbor 402' || b.speaker === 'Kaalu'
                        ? 'text-rose-300'
                        : b.speaker === 'Neighbor 401'
                          ? 'text-teal-300'
                          : b.speaker === 'Watchman'
                            ? 'text-sky-300'
                            : b.speaker === 'Minu'
                              ? 'text-pink-300'
                              : b.speaker === 'Lulza'
                                ? 'text-fuchsia-300'
                                : b.speaker === 'Shera' || b.speaker === 'Bhura' || b.speaker === 'Misty'
                                  ? 'text-orange-300'
                                  : 'text-amber-300'
                    }`}
                  >
                    {b.speaker}:{' '}
                  </span>
                  <span>{b.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top-Right Compact Action & Status Dropdowns */}
        <div className="flex items-start gap-2">
          <ActionDropdown
            open={openMenu === 'actions'}
            onToggleOpen={() => setOpenMenu((m) => (m === 'actions' ? null : 'actions'))}
            onClose={() => setOpenMenu((m) => (m === 'actions' ? null : m))}
            actionState={hud.actionState}
            isPurring={hud.isPurring}
            onTogglePurr={onTogglePurr}
            onLoaf={onLoaf}
            onBread={onBread}
            onLieDown={onLieDown}
            onGroom={onGroom}
            onStretchYawn={onStretchYawn}
          />
          <StatusPanel
            open={openMenu === 'status'}
            onToggleOpen={() => setOpenMenu((m) => (m === 'status' ? null : 'status'))}
            onClose={() => setOpenMenu((m) => (m === 'status' ? null : m))}
            hud={hud}
            muted={muted}
            touchEnabled={touchEnabled}
            onToggleTouchControls={onToggleTouchControls}
            onToggleMute={onToggleMute}
            onOpenVoiceStudio={onOpenVoiceStudio}
            onTogglePhotoMode={onTogglePhotoMode}
            onCycleCamera={onCycleCamera}
            onToggleMonsoon={onToggleMonsoon}
            onToggleSandboxNight={onToggleSandboxNight}
            onRestart={onRestart}
          />
        </div>
      </div>

      {/* Urgent Alert Banner (Front Door Bolt, 402 Distraction, or Air Jail) */}
      {(hud.doorBoltActive || hud.airJailRemaining > 0 || hud.distractionTimer > 0) && (
        <div className="mx-auto rounded-lg border border-amber-400/50 bg-[#1a130b]/95 px-4 py-2 text-center shadow-xl">
          {hud.distractionTimer > 0 ? (
            <p className="text-xs font-bold text-emerald-300 sm:text-sm">
              402 COMPLAINING AT FRONT DOOR! Distraction Window ({hud.distractionTimer}s)
            </p>
          ) : hud.doorBoltActive ? (
            <p className="text-xs font-bold text-amber-300 sm:text-sm">
              FRONT DOOR OPEN! Bolt to the entry door ({hud.doorBoltCountdown}s)
            </p>
          ) : (
            <p className="text-xs font-bold text-rose-300 sm:text-sm">
              BALCONY AIR JAIL! Timeout ends in {hud.airJailRemaining}s
            </p>
          )}
        </div>
      )}

      {/* Bottom Area: Interact & Jump Prompts */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {(hud.interactPrompt || hud.jumpTargetLabel) && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hud.interactPrompt && (
              <div className="rounded-lg border border-amber-400/40 bg-[#141923]/94 px-3.5 py-1.5 text-xs font-semibold text-amber-200 shadow">
                {hud.interactPrompt}
              </div>
            )}
            {hud.jumpTargetLabel && (
              <div className="rounded-lg border border-white/15 bg-[#141923]/94 px-3.5 py-1.5 text-xs font-medium text-[#f5efe6] shadow">
                {hud.jumpTargetLabel}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
