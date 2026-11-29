import { ChevronDown, Heart, Sparkles } from 'lucide-react';
import React, { useEffect, useRef } from 'react';
import type { BrownieActionState } from '../game/types';

interface ActionDropdownProps {
  open: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  actionState: BrownieActionState;
  isPurring: boolean;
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

export const ActionDropdown: React.FC<ActionDropdownProps> = ({
  open,
  onToggleOpen,
  onClose,
  actionState,
  isPurring,
  onTogglePurr,
  onLoaf,
  onBread,
  onLieDown,
  onGroom,
  onStretchYawn,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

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

  const isResting =
    actionState === 'rest_chin' ||
    actionState === 'sleep_side' ||
    actionState === 'sprawl' ||
    actionState === 'sleep_curl';
  const isLoafing = actionState === 'loaf' || actionState === 'wall_stare';
  const isBread = actionState === 'knead';
  const isGrooming = actionState === 'groom';
  const isStretching = actionState === 'stretch_yawn';

  const items = [
    {
      id: 'purr',
      label: 'Purr',
      hotkey: 'X',
      active: isPurring,
      subtitle: isPurring ? 'Purring softly' : 'Toggle motorboat purr',
      onSelect: () => {
        onTogglePurr();
        onClose();
      },
    },
    {
      id: 'loaf',
      label: 'Loaf',
      hotkey: 'F',
      active: isLoafing,
      subtitle: 'Tuck paws neatly',
      onSelect: () => {
        onLoaf();
        onClose();
      },
    },
    {
      id: 'bread',
      label: 'Bread',
      hotkey: 'G',
      active: isBread,
      subtitle: 'Knead warm biscuits',
      onSelect: () => {
        onBread();
        onClose();
      },
    },
    {
      id: 'lie_down',
      label: 'Lie Down',
      hotkey: 'Z',
      active: isResting,
      subtitle:
        actionState === 'rest_chin'
          ? 'Next: Side sleep'
          : actionState === 'sleep_side'
            ? 'Next: Sprawl'
            : actionState === 'sprawl'
              ? 'Next: Curled croissant'
              : actionState === 'sleep_curl'
                ? 'Next: Stand up'
                : 'Chin · Side · Sprawl · Curl',
      onSelect: () => {
        onLieDown();
        onClose();
      },
    },
    {
      id: 'groom',
      label: 'Groom',
      hotkey: 'H',
      active: isGrooming,
      subtitle: 'Wash paws & ears',
      onSelect: () => {
        onGroom();
        onClose();
      },
    },
    {
      id: 'stretch',
      label: 'Stretch & Yawn',
      hotkey: '',
      active: isStretching,
      subtitle: 'Big ginger bow stretch',
      onSelect: () => {
        onStretchYawn();
        onClose();
      },
    },
  ];

  const activePoseTag = isLoafing
    ? 'Loaf'
    : isBread
      ? 'Bread'
      : isResting
        ? 'Resting'
        : isGrooming
          ? 'Grooming'
          : isStretching
            ? 'Stretch'
            : isPurring
              ? 'Purring'
              : null;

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
        aria-haspopup="menu"
        onPointerDown={STOP}
        onClick={(e) => {
          e.stopPropagation();
          onToggleOpen();
        }}
        className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold shadow-lg transition-colors cursor-pointer ${
          open || activePoseTag
            ? 'border-amber-400/65 bg-[#1a1510]/94 text-amber-200'
            : 'border-white/15 bg-[#10151e]/90 text-[#f5efe6] hover:border-amber-400/45'
        }`}
      >
        {isPurring ? (
          <Heart className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
        ) : (
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
        )}
        <span>Actions</span>
        {activePoseTag && (
          <span className="hidden rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 sm:inline">
            {activePoseTag}
          </span>
        )}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          onPointerDown={STOP}
          onWheel={STOP}
          onTouchMove={STOP}
          className="studio-scroll absolute right-0 mt-2 w-60 max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain touch-pan-y rounded-xl border border-white/15 bg-[#10151e]/96 p-1.5 shadow-2xl sm:max-h-[calc(100dvh-6rem)]"
        >
          <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-amber-300/80 uppercase">
            Cat Poses &amp; Behavior
          </div>
          <div className="space-y-0.5">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onPointerDown={STOP}
                onClick={(e) => {
                  e.stopPropagation();
                  item.onSelect();
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 [@media(max-height:460px)]:py-1.5 text-left transition-colors cursor-pointer ${
                  item.active
                    ? 'bg-amber-500/22 text-amber-200 ring-1 ring-amber-400/45'
                    : 'text-[#ede5d8] hover:bg-white/8'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <span>{item.label}</span>
                    {item.active && (
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
                    )}
                  </div>
                  <div className="truncate text-[10px] text-[#a99f91]">{item.subtitle}</div>
                </div>
                {item.hotkey && (
                  <kbd className="ml-2 shrink-0 rounded border border-white/15 bg-black/35 px-1.5 py-0.5 font-mono text-[10px] text-[#cfc5b5]">
                    {item.hotkey}
                  </kbd>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
