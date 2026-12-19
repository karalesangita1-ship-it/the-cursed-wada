import React, { useState } from 'react';
import {
  Backpack,
  BatteryCharging,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  CloudRain,
  Cog,
  Droplets,
  FileText,
  Fuel,
  KeyRound,
  Pause,
  PhoneCall,
  Play,
  Power,
  Radio,
  RotateCcw,
  Scissors,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { EVIDENCE_CATALOG } from '../game/evidenceData';
import { GameEngine } from '../game/GameEngine';
import {
  EvidenceKind,
  GRAPHICS_CONFIGS,
  GraphicsQuality,
  HudButtonSettings,
  HudSnapshot,
  ITEM_CATALOG,
  ItemId,
} from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  engineRef: React.RefObject<GameEngine | null>;
  paused: boolean;
  onPauseToggle: () => void;
  muted: boolean;
  onToggleMute: () => void;
  landscapeMode: boolean;
  onToggleLandscapeMode: () => void;
  graphics: GraphicsQuality;
  onChangeGraphics: (g: GraphicsQuality) => void;
  onQuitToTitle: () => void;
  onRestartNight: () => void;
  inventoryOpen: boolean;
  onToggleInventory: () => void;
  hudSettings: HudButtonSettings;
  onChangeHudSettings: (next: HudButtonSettings) => void;
  onReplayIntro?: () => void;
}

function renderItemIcon(itemId: ItemId, sizeClass = 'w-4 h-4 @xl:w-5 @xl:h-5') {
  const def = ITEM_CATALOG[itemId];
  switch (def.icon) {
    case 'key':
      return <KeyRound className={sizeClass} style={{ color: def.color }} />;
    case 'fuse':
      return <Zap className={sizeClass} style={{ color: def.color }} />;
    case 'crowbar':
    case 'toolkit':
      return <Wrench className={sizeClass} style={{ color: def.color }} />;
    case 'cutters':
      return <Scissors className={sizeClass} style={{ color: def.color }} />;
    case 'talisman':
      return <Sparkles className={sizeClass} style={{ color: def.color }} />;
    case 'battery':
      return <BatteryCharging className={sizeClass} style={{ color: def.color }} />;
    case 'handle':
      return <Cog className={sizeClass} style={{ color: def.color }} />;
    case 'petrol':
      return <Fuel className={sizeClass} style={{ color: def.color }} />;
    case 'stun_gun':
      return <Zap className={sizeClass} style={{ color: def.color }} />;
    case 'meat':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke={def.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={sizeClass}>
          <path d="M15.4 15.6a5.5 5.5 0 0 1-7.8-7.8c2.2-2.2 6.8-3.8 9.2-1.4s.8 7-1.4 9.2Z" fill={def.color} fillOpacity={0.25} />
          <path d="M7.6 15.4 4.8 18.2" />
          <circle cx="3.8" cy="17.8" r="1.3" />
          <circle cx="5.2" cy="19.2" r="1.3" />
        </svg>
      );
  }
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  engineRef,
  paused,
  onPauseToggle,
  muted,
  onToggleMute,
  landscapeMode,
  onToggleLandscapeMode,
  graphics,
  onChangeGraphics,
  onQuitToTitle,
  onRestartNight,
  inventoryOpen,
  onToggleInventory,
  hudSettings,
  onChangeHudSettings,
  onReplayIntro,
}) => {
  const [trackerExpanded, setTrackerExpanded] = useState(false);
  const [trackerTab, setTrackerTab] = useState<'missions' | 'keys'>('missions');
  const [bagTab, setBagTab] = useState<'satchel' | 'journal'>('satchel');
  const [evidenceFilter, setEvidenceFilter] = useState<'all' | EvidenceKind>('all');
  const currentNight = Math.min(hud.maxLives, hud.maxLives - hud.livesRemaining + 1);
  const inPlayHud = hud.phase === 'playing' || hud.phase === 'caught';
  const lowNightTime = currentNight === hud.maxLives && hud.nightTimeRemaining <= 20;

  const activeMission =
    hud.missionState.missions[hud.missionState.currentMissionIndex] ??
    hud.missionState.missions[0];
  const selectedItemId = hud.inventory[hud.selectedSlot];
  const selectedDef = selectedItemId ? ITEM_CATALOG[selectedItemId] : null;

  return (
    <>
      {/* Proximity Danger & Hiding Vignette */}
      {hud.enemyDanger > 0.15 && (
        <div
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-150"
          style={{
            opacity: Math.min(0.85, hud.enemyDanger * 0.85),
            background:
              'radial-gradient(circle at center, transparent 48%, rgba(127, 29, 29, 0.72) 100%)',
          }}
        />
      )}

      {/* Injury Vignette */}
      {hud.injured && hud.phase === 'playing' && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              'radial-gradient(circle at center, transparent 58%, rgba(153, 27, 27, 0.36) 100%)',
          }}
        />
      )}

      {hud.hidingSpotName && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 35%, rgba(0, 0, 0, 0.92) 85%)',
          }}
        />
      )}

      {/* Top Minimal HUD Bar */}
      {inPlayHud && (
      <div className="pointer-events-none absolute top-0 left-0 right-0 z-30 flex items-start justify-between pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] @xl:px-5 @xl:py-3">
        {/* Left: Room, Night & Collapsible Mission Tracker */}
        <div className="space-y-1 max-w-[54%] @xl:max-w-[44%]">
          <div className="flex items-center gap-1.5 @xl:gap-2 text-[10px] @xl:text-xs text-stone-200 bg-black/80 border border-stone-800/80 rounded-lg px-2 @xl:px-3 py-1 @xl:py-1.5 w-fit">
            <span className="font-semibold text-amber-300 truncate max-w-[100px] @xl:max-w-none">
              {hud.currentRoom}
            </span>
            <span className="text-stone-500">·</span>
            <span className="font-mono-num whitespace-nowrap">
              Night {currentNight}/{hud.maxLives}
            </span>
            <span className="text-stone-500">·</span>
            <span
              className={`font-mono-num whitespace-nowrap ${
                lowNightTime ? 'text-red-400 font-semibold' : 'text-stone-300'
              }`}
              title="Time remaining before midnight passes"
            >
              {formatTime(hud.nightTimeRemaining)}
            </span>
            {hud.injured && (
              <>
                <span className="text-stone-500">·</span>
                <span className="text-red-400 font-semibold whitespace-nowrap">Injured</span>
              </>
            )}
            {hud.crouching && (
              <>
                <span className="text-stone-500">·</span>
                <span className="text-sky-300 font-semibold whitespace-nowrap">
                  {hud.canStand ? 'Crouched' : 'Low Clearance'}
                </span>
              </>
            )}
            {hud.wadingInWater && (
              <>
                <span className="text-stone-500">·</span>
                <span className="text-cyan-300 font-semibold whitespace-nowrap">Wading</span>
              </>
            )}
            {hud.weatherLabel && (
              <>
                <span className="text-stone-500 hidden @xl:inline">·</span>
                <span className="hidden @xl:inline-flex items-center gap-1 text-slate-300 whitespace-nowrap">
                  <CloudRain className="w-3 h-3 text-sky-400" />
                  <span>{hud.weatherLabel}</span>
                </span>
              </>
            )}
          </div>

          {/* Interactive Objective & Mission Tracker */}
          <div className="pointer-events-auto bg-black/80 border border-stone-800/80 rounded-lg px-2 @xl:px-3 py-1 max-w-[265px] @xl:max-w-[330px]">
            <button
              type="button"
              onClick={() => setTrackerExpanded((v) => !v)}
              className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400 truncate">
                  {activeMission
                    ? `Mission ${activeMission.number}/${hud.missionState.missions.length}: ${activeMission.title}`
                    : 'Escape Objective'}
                </div>
                <div className="text-[11px] @xl:text-xs text-stone-200 truncate">
                  {hud.objectiveText}
                </div>
              </div>
              {trackerExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              )}
            </button>

            {trackerExpanded && activeMission && (
              <div className="mt-2 pt-2 border-t border-stone-800/80 space-y-2">
                <div className="flex gap-1 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setTrackerTab('missions')}
                    className={`flex-1 py-1 rounded border cursor-pointer ${
                      trackerTab === 'missions'
                        ? 'bg-amber-600/25 border-amber-500 text-amber-200 font-semibold'
                        : 'bg-stone-900 border-stone-800 text-stone-400'
                    }`}
                  >
                    Missions (10)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTrackerTab('keys')}
                    className={`flex-1 py-1 rounded border cursor-pointer ${
                      trackerTab === 'keys'
                        ? 'bg-amber-600/25 border-amber-500 text-amber-200 font-semibold'
                        : 'bg-stone-900 border-stone-800 text-stone-400'
                    }`}
                  >
                    Keys ({hud.collectedKeys.length}) & Clues ({hud.discoveredClues.length})
                  </button>
                </div>

                {trackerTab === 'missions' ? (
                  <>
                    <div className="space-y-1">
                      {activeMission.steps.map((step) => (
                        <div
                          key={step.id}
                          className={`flex items-center gap-1.5 text-[11px] ${
                            step.completed ? 'text-emerald-300 line-through' : 'text-stone-200'
                          }`}
                        >
                          {step.completed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                          )}
                          <span className="truncate">{step.label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-5 gap-1 pt-1">
                      {hud.missionState.missions.map((m) => (
                        <div
                          key={m.id}
                          className={`text-center py-0.5 rounded text-[9px] font-semibold border ${
                            m.completed
                              ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                              : m.id === activeMission.id
                              ? 'bg-amber-950/60 border-amber-600 text-amber-200'
                              : 'bg-stone-900/80 border-stone-800 text-stone-500'
                          }`}
                          title={m.title}
                        >
                          M{m.number}
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5 text-[11px] text-stone-300 max-h-36 overflow-y-auto">
                    <div className="flex items-center gap-1 text-amber-300 font-semibold">
                      <KeyRound className="w-3 h-3" />
                      <span>Held Keys</span>
                    </div>
                    {hud.collectedKeys.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {hud.collectedKeys.map((k) => (
                          <span
                            key={k}
                            className="px-1.5 py-0.5 rounded bg-stone-900 border border-stone-700 text-[10px]"
                          >
                            {ITEM_CATALOG[k].name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[10px] text-stone-500">No keys held right now.</div>
                    )}
                    <div className="flex items-center gap-1 text-amber-300 font-semibold pt-1">
                      <FileText className="w-3 h-3" />
                      <span>Clues Discovered: {hud.discoveredClues.length}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Stamina, Battery, Landscape, Mute & Pause */}
        <div className="pointer-events-auto flex items-center gap-1.5 @xl:gap-2">
          <div className="hidden @xl:flex flex-col gap-1 bg-black/80 border border-stone-800/80 rounded-lg px-2.5 py-1 min-w-[114px]">
            <div className="flex items-center justify-between text-[10px] text-stone-400">
              <span>{hud.exhausted ? 'Exhausted' : 'Stamina'}</span>
              <span className={`font-mono-num ${hud.exhausted ? 'text-red-400' : ''}`}>
                {Math.round(hud.stamina)}%
              </span>
            </div>
            <div className="h-1 bg-stone-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.exhausted ? 'bg-red-500' : 'bg-stone-200'
                }`}
                style={{ width: `${hud.stamina}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-stone-400">
              <span>Flashlight</span>
              <span className="font-mono-num">{Math.round(hud.battery)}%</span>
            </div>
            <div className="h-1 bg-stone-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.battery < 20 ? 'bg-red-500' : 'bg-amber-400'
                }`}
                style={{ width: `${hud.battery}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleLandscapeMode}
            className={`w-9 h-9 @xl:w-10 @xl:h-10 rounded-lg border flex items-center justify-center cursor-pointer ${
              landscapeMode
                ? 'bg-amber-600/25 border-amber-400 text-amber-200'
                : 'bg-black/80 border-stone-700/80 text-stone-200 hover:bg-stone-800'
            }`}
            aria-label="Toggle Landscape View Mode"
            title={landscapeMode ? 'Exit Landscape Mode' : 'Landscape View Mode'}
          >
            <Smartphone
              className={`w-4 h-4 transition-transform ${
                landscapeMode ? 'rotate-90 text-amber-300' : ''
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="w-9 h-9 @xl:w-10 @xl:h-10 rounded-lg bg-black/80 border border-stone-700/80 text-stone-200 flex items-center justify-center hover:bg-stone-800 cursor-pointer"
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-amber-500" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onPauseToggle}
            className="w-9 h-9 @xl:w-10 @xl:h-10 rounded-lg bg-black/80 border border-stone-700/80 text-stone-200 flex items-center justify-center hover:bg-stone-800 cursor-pointer"
            aria-label="Pause Game"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>
      )}

      {/* Compact Mobile Stamina/Battery Bar */}
      {inPlayHud && (
      <div className="pointer-events-none @xl:hidden absolute top-13 right-3 z-30 flex flex-col gap-1 w-24 bg-black/75 border border-stone-800/80 rounded-md px-2 py-1">
        <div className="h-1 bg-stone-800 rounded-full overflow-hidden">
          <div
            className={`h-full ${hud.exhausted ? 'bg-red-500' : 'bg-stone-200'}`}
            style={{ width: `${hud.stamina}%` }}
          />
        </div>
        <div className="h-1 bg-stone-800 rounded-full overflow-hidden">
          <div
            className={`h-full ${hud.battery < 20 ? 'bg-red-500' : 'bg-amber-400'}`}
            style={{ width: `${hud.battery}%` }}
          />
        </div>
      </div>
      )}

      {/* Center Reticle & Contextual Prompt */}
      {!paused && hud.phase === 'playing' && !hud.activePuzzle && !inventoryOpen && !hud.cctv.active && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
          <div
            className={`w-1.5 h-1.5 rounded-full transition-transform ${
              hud.promptText ? 'bg-amber-400 scale-150' : 'bg-stone-200/70'
            }`}
          />
          {hud.promptText && (
            <div className="mt-4 px-3.5 py-1.5 rounded-lg bg-black/85 border border-amber-500/45 text-xs font-medium text-amber-100 text-center max-w-[78%]">
              {hud.promptText}
            </div>
          )}
          {hud.hidingSpotName && (
            <div className="mt-3 px-3 py-1 rounded bg-black/85 border border-stone-700 text-xs text-stone-300">
              Hiding in {hud.hidingSpotName} (Press H or Exit to leave)
            </div>
          )}
        </div>
      )}

      {/* Toast Notification, Hide-Inspection Warning, Phone Ringing & Widow Stunned Banner */}
      {hud.hideInspectingWarning && hud.phase === 'playing' && (
        <div className="pointer-events-none absolute top-14 @xl:top-16 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1 rounded-full bg-red-950/95 border border-red-500/80 text-[11px] font-bold text-red-200 animate-pulse">
          She is peering inside — hold breath & kill flashlight!
        </div>
      )}

      {!hud.hideInspectingWarning && hud.enemyStunRemaining > 0 && hud.phase === 'playing' && (
        <div className="pointer-events-none absolute top-14 @xl:top-16 left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded-full bg-sky-950/90 border border-sky-400/70 text-[11px] font-semibold text-sky-200">
          The Widow Paralyzed: {hud.enemyStunRemaining.toFixed(1)}s
        </div>
      )}

      {hud.phoneRinging && hud.phase === 'playing' && !hud.hideInspectingWarning && (
        <div className="pointer-events-none absolute top-14 @xl:top-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/90 border border-amber-500/75 text-[11px] font-semibold text-amber-200 animate-pulse">
          <PhoneCall className="w-3.5 h-3.5 text-amber-300" />
          <span>Foyer Telephone Ringing...</span>
        </div>
      )}

      {hud.activeToast && (
        <div className="pointer-events-none absolute top-22 @xl:top-24 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 @xl:px-4 @xl:py-2 rounded-lg bg-stone-950/95 border border-amber-600/60 text-xs @xl:text-sm text-amber-100 text-center max-w-[82%] shadow-xl">
          {hud.activeToast}
        </div>
      )}

      {/* Bottom Center 6-Slot Quick Inventory Strip (positioned clear of joystick & buttons) */}
      {inPlayHud && (
      <div className="pointer-events-auto absolute bottom-[max(0.55rem,env(safe-area-inset-bottom))] @xl:bottom-3.5 left-[44%] @xl:left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 @xl:gap-1.5 bg-black/80 border border-stone-800 rounded-xl p-1">
        {hud.inventory.map((itemId, idx) => {
          const selected = hud.selectedSlot === idx;
          const def = itemId ? ITEM_CATALOG[itemId] : null;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => engineRef.current?.selectSlot(idx)}
              className={`relative w-8 h-8 @xl:w-10 @xl:h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                selected
                  ? 'bg-amber-600/25 border border-amber-400'
                  : 'bg-stone-900/90 border border-stone-800 hover:border-stone-700'
              }`}
              title={def ? `${def.name}: ${def.description}` : `Empty Slot ${idx + 1}`}
            >
              <span className="absolute top-0.5 left-1 text-[8px] font-mono-num text-stone-500">
                {idx + 1}
              </span>
              {itemId ? (
                renderItemIcon(itemId, 'w-4 h-4 @xl:w-5 @xl:h-5')
              ) : (
                <span className="text-[8px] text-stone-700">·</span>
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onToggleInventory}
          className="hidden @xl:flex items-center gap-1 px-2.5 h-10 rounded-lg bg-stone-900 border border-stone-700 hover:border-amber-500/60 text-xs text-stone-200 cursor-pointer"
          title="Open Full Inventory (Tab / I)"
        >
          <Backpack className="w-4 h-4 text-amber-300" />
          <span>Bag</span>
        </button>
      </div>
      )}

      {/* ======================== INTERACTIVE INVENTORY & EVIDENCE JOURNAL MODAL ======================== */}
      {inventoryOpen && hud.phase === 'playing' && !paused && !hud.activePuzzle && (
        <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-3 @xl:p-4">
          <div className="w-full max-w-lg max-h-[90%] overflow-y-auto bg-[#141110] border border-stone-700 rounded-xl p-4 @xl:p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setBagTab('satchel')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    bagTab === 'satchel'
                      ? 'bg-amber-600/25 border-amber-400 text-amber-200'
                      : 'bg-stone-900 border-stone-700 text-stone-300'
                  }`}
                >
                  <Backpack className="w-4 h-4" />
                  <span>Satchel ({hud.inventory.filter(Boolean).length}/6)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBagTab('journal')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    bagTab === 'journal'
                      ? 'bg-amber-600/25 border-amber-400 text-amber-200'
                      : 'bg-stone-900 border-stone-700 text-stone-300'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Evidence ({hud.collectedEvidence.length}/{EVIDENCE_CATALOG.length})</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onToggleInventory}
                className="w-9 h-9 rounded-lg bg-stone-900 border border-stone-700 text-stone-300 flex items-center justify-center hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {bagTab === 'satchel' ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {hud.inventory.map((itemId, idx) => {
                    const selected = hud.selectedSlot === idx;
                    const def = itemId ? ITEM_CATALOG[itemId] : null;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => engineRef.current?.selectSlot(idx)}
                        className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-amber-950/50 border-amber-400'
                            : 'bg-stone-900/80 border-stone-800 hover:border-stone-600'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-mono-num text-stone-500">Slot {idx + 1}</span>
                          {itemId && renderItemIcon(itemId, 'w-4 h-4')}
                        </div>
                        <div className="text-xs font-medium text-stone-200 truncate">
                          {def ? def.name : 'Empty'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Item Description & Actions */}
                <div className="bg-[#1b1715] border border-stone-800 rounded-lg p-3 space-y-3">
                  {selectedDef ? (
                    <>
                      <div className="flex items-center gap-2.5">
                        {renderItemIcon(selectedItemId!, 'w-6 h-6')}
                        <div>
                          <div className="text-sm font-semibold text-amber-200">
                            {selectedDef.name}
                          </div>
                          <div className="text-xs text-stone-300 mt-0.5 leading-relaxed">
                            {selectedDef.description}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.useInventoryItem(hud.selectedSlot);
                            onToggleInventory();
                          }}
                          className="flex-1 py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-bold cursor-pointer"
                        >
                          Use Item
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            engineRef.current?.dropItemAtSlot(hud.selectedSlot);
                          }}
                          className="py-2 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-200 text-xs font-medium cursor-pointer"
                        >
                          Drop (Makes Noise)
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-stone-400 text-center py-2">
                      Select a collected item to read its description, use it, or drop it.
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'diary', label: 'Diaries' },
                      { id: 'photograph', label: 'Photos' },
                      { id: 'newspaper', label: 'News' },
                      { id: 'audio_tape', label: 'Tapes' },
                      { id: 'medical_record', label: 'Medical' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setEvidenceFilter(cat.id)}
                      className={`px-2.5 py-1 rounded border cursor-pointer ${
                        evidenceFilter === cat.id
                          ? 'bg-amber-600/25 border-amber-400 text-amber-200 font-semibold'
                          : 'bg-stone-900 border-stone-800 text-stone-400'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="text-[11px] text-stone-400">
                  Collect at least 8 evidence truths to unlock the Secret True Ending at the Yantra Altar.
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {EVIDENCE_CATALOG.filter(
                    (item) => evidenceFilter === 'all' || item.kind === evidenceFilter
                  ).map((item) => {
                    const found = hud.collectedEvidence.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-lg border ${
                          found
                            ? 'bg-[#1b1715] border-stone-700 text-stone-200'
                            : 'bg-stone-950/60 border-stone-900 text-stone-500'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold text-amber-200">
                              {found ? item.title : `Undiscovered (${item.kind.replace('_', ' ')})`}
                            </div>
                            <div className="text-[10px] text-stone-400">
                              {found ? item.subtitle : `Location: ${item.location}`}
                            </div>
                          </div>
                          {found && item.kind === 'audio_tape' && (
                            <button
                              type="button"
                              onClick={() => engineRef.current?.playEvidenceTape(item.id)}
                              className="flex items-center gap-1 px-2 py-1 rounded bg-sky-700/35 border border-sky-500/70 text-[10px] text-sky-200 font-semibold cursor-pointer hover:bg-sky-700/55"
                            >
                              <Radio className="w-3 h-3" />
                              <span>Play</span>
                            </button>
                          )}
                        </div>
                        {found && (
                          <p className="text-xs text-stone-300 mt-2 leading-relaxed">{item.body}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================== INTERACTIVE PUZZLE MODALS ======================== */}
      {hud.activePuzzle && (
        <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-3 @xl:p-4">
          <div className="w-full max-w-md max-h-[90%] overflow-y-auto bg-[#141110] border border-stone-700 rounded-xl p-4 @xl:p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg text-amber-200 font-semibold">
                  {hud.activePuzzle.title}
                </h2>
                {hud.activePuzzle.subtitle && (
                  <p className="text-xs text-stone-400 mt-1">{hud.activePuzzle.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.closePuzzle()}
                className="w-9 h-9 rounded-lg bg-stone-900 border border-stone-700 text-stone-300 flex items-center justify-center hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {hud.activePuzzle.type === 'note' && (
              <div className="space-y-3">
                {hud.activePuzzle.photoDataUrl && (
                  <div className="mx-auto max-w-[230px] p-2.5 bg-[#2a1d14] border-2 border-[#5c432d] rounded shadow-xl">
                    <div className="p-1.5 bg-[#cbbba0] border border-stone-800">
                      <img
                        src={hud.activePuzzle.photoDataUrl}
                        alt={hud.activePuzzle.title}
                        className="w-full h-auto block object-cover"
                      />
                    </div>
                  </div>
                )}
                <div className="bg-[#1e1915] border border-stone-700/70 rounded-lg p-4 text-sm text-stone-200 leading-relaxed">
                  {hud.activePuzzle.body}
                </div>
              </div>
            )}

            {hud.activePuzzle.type === 'telephone' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-red-300 font-semibold">
                  <PhoneCall className="w-4 h-4 text-red-400" />
                  <span>Connected — House No. 13 Rotary Line</span>
                </div>
                <div className="bg-[#181414] border border-red-950/70 rounded-lg p-4 text-sm text-stone-200 italic leading-relaxed">
                  {hud.activePuzzle.body}
                </div>
                <div className="text-[11px] text-stone-400">
                  Calls answered: {hud.phoneCallsAnswered}. Clue saved to your Mission Tracker.
                </div>
              </div>
            )}

            {hud.activePuzzle.type === 'fusebox' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Fuse A', ok: hud.fuseStates.fuse1 },
                    { label: 'Fuse B', ok: hud.fuseStates.fuse2 },
                    { label: 'Fuse C', ok: hud.fuseStates.fuse3 },
                  ].map((f) => (
                    <div
                      key={f.label}
                      className={`p-2.5 rounded-lg border text-xs text-center ${
                        f.ok
                          ? 'bg-emerald-950/50 border-emerald-600 text-emerald-200'
                          : 'bg-stone-900 border-stone-800 text-stone-400'
                      }`}
                    >
                      <div className="font-semibold">{f.label}</div>
                      <div className="text-[10px] mt-0.5">{f.ok ? 'Inserted' : 'Missing'}</div>
                    </div>
                  ))}
                </div>

                {(!hud.fuseStates.fuse1 || !hud.fuseStates.fuse2 || !hud.fuseStates.fuse3) && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.insertFusesFromInventory()}
                    className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs cursor-pointer"
                  >
                    Insert Fuses from Inventory
                  </button>
                )}

                <div className="pt-2">
                  <div className="text-xs text-stone-400 mb-2">
                    Breaker Levers (Outer levers also flip the center breaker)
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {([0, 1, 2] as const).map((idx) => {
                      const on = hud.fuseStates.switches[idx];
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => engineRef.current?.toggleFuseSwitch(idx)}
                          className={`py-4 rounded-lg border font-mono-num text-xs font-semibold transition-colors cursor-pointer ${
                            on
                              ? 'bg-emerald-700/40 border-emerald-400 text-emerald-100'
                              : 'bg-stone-900 border-stone-700 text-stone-400 hover:border-stone-500'
                          }`}
                        >
                          B-{idx + 1}: {on ? 'ON' : 'OFF'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {hud.activePuzzle.type === 'safe' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {([0, 1, 2] as const).map((idx) => (
                    <div
                      key={idx}
                      className="flex flex-col items-center gap-2 bg-stone-900 border border-stone-700 rounded-lg p-3"
                    >
                      <button
                        type="button"
                        onClick={() => engineRef.current?.rotateSafeDial(idx, 1)}
                        className="w-full py-2 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                      <span className="font-mono-num text-2xl font-bold text-amber-300">
                        {hud.safeCode[idx]}
                      </span>
                      <button
                        type="button"
                        onClick={() => engineRef.current?.rotateSafeDial(idx, -1)}
                        className="w-full py-2 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold cursor-pointer"
                      >
                        -
                      </button>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-stone-400 text-center">
                  Clue lies in the Guest Bedroom diary.
                </p>
              </div>
            )}

            {hud.activePuzzle.type === 'generator' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div
                    className={`p-3 rounded-lg border text-xs ${
                      hud.generatorState.repaired
                        ? 'bg-emerald-950/50 border-emerald-600 text-emerald-200'
                        : 'bg-stone-900 border-stone-700 text-stone-300'
                    }`}
                  >
                    <div className="font-semibold">Alternator Coil</div>
                    <div className="text-[11px] mt-0.5">
                      {hud.generatorState.repaired ? 'Installed' : 'Missing (Study Vault)'}
                    </div>
                  </div>
                  <div
                    className={`p-3 rounded-lg border text-xs ${
                      hud.generatorState.fueled
                        ? 'bg-emerald-950/50 border-emerald-600 text-emerald-200'
                        : 'bg-stone-900 border-stone-700 text-stone-300'
                    }`}
                  >
                    <div className="font-semibold">Diesel / Petrol</div>
                    <div className="text-[11px] mt-0.5">
                      {hud.generatorState.fueled ? 'Tank Full' : 'Empty Tank'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {!hud.generatorState.repaired && (
                    <button
                      type="button"
                      onClick={() => engineRef.current?.installGeneratorPart()}
                      className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs cursor-pointer"
                    >
                      Install Alternator Coil & Belt
                    </button>
                  )}
                  {!hud.generatorState.fueled && (
                    <button
                      type="button"
                      onClick={() => engineRef.current?.fuelBackupGenerator()}
                      className="w-full py-2.5 rounded-lg bg-amber-700 hover:bg-amber-600 text-stone-100 font-semibold text-xs cursor-pointer"
                    >
                      Refuel with Aged Petrol Can
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => engineRef.current?.toggleBackupGenerator()}
                    className={`w-full py-3 rounded-lg font-bold text-xs flex items-center justify-center gap-2 cursor-pointer border ${
                      hud.generatorState.running
                        ? 'bg-emerald-700/40 border-emerald-400 text-emerald-100'
                        : 'bg-stone-900 hover:bg-stone-800 border-stone-600 text-stone-200'
                    }`}
                  >
                    <Power className="w-4 h-4" />
                    <span>{hud.generatorState.running ? 'RUNNING — Stop Engine' : 'START BACKUP GENERATOR'}</span>
                  </button>
                </div>
              </div>
            )}

            {hud.activePuzzle.type === 'drainage' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs bg-stone-900/90 border border-stone-800 rounded-lg px-3 py-2">
                  <span className="flex items-center gap-1.5 text-cyan-300 font-semibold">
                    <Droplets className="w-4 h-4" />
                    <span>Basement Flood Level</span>
                  </span>
                  <span className="font-mono-num text-stone-200">{hud.basementDrain.waterLevelPct}%</span>
                </div>
                <div className="h-2 bg-stone-900 rounded-full overflow-hidden border border-stone-800">
                  <div
                    className="h-full bg-cyan-500 transition-all duration-150"
                    style={{ width: `${hud.basementDrain.waterLevelPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div
                    className={`p-2 rounded border ${
                      hud.generatorState.running
                        ? 'bg-emerald-950/45 border-emerald-700 text-emerald-200'
                        : 'bg-red-950/40 border-red-900 text-red-300'
                    }`}
                  >
                    Exterior Generator: {hud.generatorState.running ? 'ONLINE' : 'OFFLINE'}
                  </div>
                  <div
                    className={`p-2 rounded border ${
                      hud.basementDrain.valveWheelAttached
                        ? 'bg-emerald-950/45 border-emerald-700 text-emerald-200'
                        : 'bg-amber-950/40 border-amber-800 text-amber-200'
                    }`}
                  >
                    Valve #3 Wheel: {hud.basementDrain.valveWheelAttached ? 'FITTED' : 'MISSING'}
                  </div>
                </div>

                {!hud.basementDrain.valveWheelAttached && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.attachDrainValveWheel()}
                    className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-bold cursor-pointer"
                  >
                    Fit Cast-Iron Valve Wheel onto Sump #3
                  </button>
                )}

                <div className="grid grid-cols-3 gap-2">
                  {([0, 1, 2] as const).map((idx) => {
                    const open = hud.basementDrain.valvesAligned[idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => engineRef.current?.toggleDrainValve(idx)}
                        className={`py-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                          open
                            ? 'bg-cyan-700/35 border-cyan-400 text-cyan-100'
                            : 'bg-stone-900 border-stone-700 text-stone-400'
                        }`}
                      >
                        Valve #{idx + 1}: {open ? 'OPEN' : 'SHUT'}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => engineRef.current?.activateDrainagePump()}
                  className="w-full py-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-stone-950 font-bold text-xs cursor-pointer"
                >
                  {hud.basementDrain.flooded ? 'ENGAGE DRAINAGE PUMP' : 'BASEMENT DRAINED'}
                </button>
              </div>
            )}

            {hud.activePuzzle.type === 'gate_mechanism' && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  {[1, 2, 3].map((bNum) => {
                    const retracted = hud.gateMechanism.boltsRetracted >= bNum;
                    return (
                      <div
                        key={bNum}
                        className={`p-2 rounded border text-center font-semibold ${
                          retracted
                            ? 'bg-emerald-950/45 border-emerald-600 text-emerald-200'
                            : 'bg-red-950/40 border-red-900 text-red-300'
                        }`}
                      >
                        Bolt #{bNum}: {retracted ? 'RETRACTED' : 'LOCKED'}
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={hud.gateMechanism.gearInstalled}
                    onClick={() => engineRef.current?.installGatePart('gear')}
                    className={`py-2.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                      hud.gateMechanism.gearInstalled
                        ? 'bg-emerald-950/50 border-emerald-600 text-emerald-200 cursor-default'
                        : hud.inventory.includes('gate_gear')
                        ? 'bg-amber-600 hover:bg-amber-500 border-amber-300 text-stone-950 cursor-pointer'
                        : 'bg-stone-900 border-stone-700 text-stone-400 hover:bg-stone-800 cursor-pointer'
                    }`}
                  >
                    {hud.gateMechanism.gearInstalled
                      ? 'Drive Gear: Fitted'
                      : hud.inventory.includes('gate_gear')
                      ? 'Fit Drive Gear'
                      : 'Need Drive Gear'}
                  </button>

                  <button
                    type="button"
                    disabled={hud.gateMechanism.chainInstalled}
                    onClick={() => engineRef.current?.installGatePart('chain')}
                    className={`py-2.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                      hud.gateMechanism.chainInstalled
                        ? 'bg-emerald-950/50 border-emerald-600 text-emerald-200 cursor-default'
                        : hud.inventory.includes('gate_chain')
                        ? 'bg-amber-600 hover:bg-amber-500 border-amber-300 text-stone-950 cursor-pointer'
                        : 'bg-stone-900 border-stone-700 text-stone-400 hover:bg-stone-800 cursor-pointer'
                    }`}
                  >
                    {hud.gateMechanism.chainInstalled
                      ? 'Drive Chain: Fitted'
                      : hud.inventory.includes('gate_chain')
                      ? 'Fit Drive Chain'
                      : 'Need Drive Chain'}
                  </button>

                  <button
                    type="button"
                    disabled={hud.gateMechanism.pinInstalled}
                    onClick={() => engineRef.current?.installGatePart('pin')}
                    className={`py-2.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                      hud.gateMechanism.pinInstalled
                        ? 'bg-emerald-950/50 border-emerald-600 text-emerald-200 cursor-default'
                        : hud.inventory.includes('gate_bolt_pin')
                        ? 'bg-amber-600 hover:bg-amber-500 border-amber-300 text-stone-950 cursor-pointer'
                        : 'bg-stone-900 border-stone-700 text-stone-400 hover:bg-stone-800 cursor-pointer'
                    }`}
                  >
                    {hud.gateMechanism.pinInstalled
                      ? 'Shear Pin: Fitted'
                      : hud.inventory.includes('gate_bolt_pin')
                      ? 'Fit Shear Pin'
                      : 'Need Shear Pin'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={hud.gateMechanism.crankAttached}
                    onClick={() => engineRef.current?.attachGateCrank()}
                    className={`py-2.5 px-2 rounded-lg border text-xs font-semibold transition-colors ${
                      hud.gateMechanism.crankAttached
                        ? 'bg-emerald-950/50 border-emerald-600 text-emerald-200 cursor-default'
                        : hud.inventory.includes('gate_crank')
                        ? 'bg-amber-600 hover:bg-amber-500 border-amber-300 text-stone-950 cursor-pointer'
                        : 'bg-stone-900 border-stone-700 text-stone-400 hover:bg-stone-800 cursor-pointer'
                    }`}
                  >
                    {hud.gateMechanism.crankAttached
                      ? 'Crank Handle: Mounted'
                      : hud.inventory.includes('gate_crank')
                      ? 'Attach Crank Handle'
                      : 'Need Crank Handle'}
                  </button>

                  <button
                    type="button"
                    onClick={() => engineRef.current?.pullGateLever()}
                    className={`py-2.5 px-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      hud.gateMechanism.leverPulled
                        ? 'bg-amber-600/35 border-amber-400 text-amber-100'
                        : 'bg-stone-900 border-stone-700 text-stone-300 hover:bg-stone-800'
                    }`}
                  >
                    Release Lever: {hud.gateMechanism.leverPulled ? 'ENGAGED' : 'PULL TO ENGAGE'}
                  </button>
                </div>

                {!hud.gateMechanism.keyPadlockOpen &&
                  (hud.inventory.includes('main_gate_key') ||
                    hud.inventory.includes('well_secret_key') ||
                    hud.inventory.includes('bolt_cutters') ||
                    hud.wellState.keyCollected) && (
                    <button
                      type="button"
                      onClick={() => engineRef.current?.unlockGatePadlock()}
                      className="w-full py-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-amber-600/60 text-amber-200 text-xs font-semibold cursor-pointer"
                    >
                      Unlatch Auxiliary Brass Padlock
                    </button>
                  )}

                <button
                  type="button"
                  onClick={() => engineRef.current?.turnGateCrank()}
                  className="w-full py-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs tracking-wide cursor-pointer"
                >
                  {hud.gateMechanism.gateOpen
                    ? 'MAIN GATE OPEN'
                    : `TURN WINCH CRANK (${hud.gateMechanism.crankTurns}/${hud.gateMechanism.maxCrankTurns})`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================== LIVE CCTV SECURITY MONITOR VIEWFINDER ======================== */}
      {hud.cctv.active && hud.phase === 'playing' && !paused && (
        <div className="pointer-events-none absolute inset-0 z-35 flex flex-col justify-between p-4 @xl:p-6">
          {/* Corner Brackets */}
          <div className="flex items-start justify-between pt-10">
            <div className="flex items-center gap-2 bg-black/80 border border-emerald-500/60 rounded-lg px-3 py-1.5 text-xs text-emerald-300 font-mono-num">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              <Camera className="w-4 h-4" />
              <span>REC · {hud.cctv.cameraName} ({hud.cctv.cameraIndex + 1}/{hud.cctv.cameraCount})</span>
            </div>

            {hud.cctv.widowSpottedOnCam && (
              <div className="bg-red-950/95 border border-red-500 rounded-lg px-3 py-1.5 text-xs font-bold text-red-200 animate-pulse">
                MOTION ALERT: THE WIDOW DETECTED ON CAMERA
              </div>
            )}
          </div>

          <div className="pointer-events-auto flex items-center justify-center gap-3 pb-2">
            <button
              type="button"
              onClick={() => engineRef.current?.cycleCctvCamera(-1)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-black/85 hover:bg-stone-900 border border-emerald-500/60 text-emerald-200 text-xs font-semibold cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev Cam</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.exitCctvMode()}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-red-900/90 hover:bg-red-800 border border-red-400 text-stone-100 text-xs font-bold cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Exit Terminal</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.cycleCctvCamera(1)}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-black/85 hover:bg-stone-900 border border-emerald-500/60 text-emerald-200 text-xs font-semibold cursor-pointer"
            >
              <span>Next Cam</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ======================== CAUGHT FLASH ======================== */}
      {hud.phase === 'caught' && (
        <div className="absolute inset-0 z-50 bg-red-950/60 flex items-center justify-center pointer-events-none">
          <div className="text-center space-y-2">
            <ShieldAlert className="w-14 h-14 text-red-400 mx-auto" />
            <div className="font-display text-3xl @xl:text-4xl font-bold text-red-200 tracking-wider">
              THE WIDOW FOUND YOU
            </div>
          </div>
        </div>
      )}

      {/* ======================== PAUSE OVERLAY ======================== */}
      {paused && hud.phase === 'playing' && (
        <div className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-3 @xl:p-4">
          <div className="w-full max-w-sm max-h-[90%] overflow-y-auto bg-[#141110] border border-stone-700 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl text-amber-200 font-semibold">Paused</h2>
              <button
                type="button"
                onClick={onToggleLandscapeMode}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                  landscapeMode
                    ? 'bg-amber-600/20 border-amber-500 text-amber-200'
                    : 'bg-stone-900 border-stone-700 text-stone-300'
                }`}
              >
                <Smartphone
                  className={`w-3.5 h-3.5 ${landscapeMode ? 'rotate-90 text-amber-400' : ''}`}
                />
                <span>{landscapeMode ? 'Landscape: On' : 'Landscape'}</span>
              </button>
            </div>

            <div>
              <div className="text-xs text-stone-400 mb-2">Graphics Quality</div>
              <div className="grid grid-cols-2 @xl:grid-cols-4 gap-2">
                {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onChangeGraphics(g)}
                    className={`py-2 rounded-lg text-xs font-medium cursor-pointer ${
                      graphics === g
                        ? 'bg-stone-100 text-stone-950'
                        : 'bg-stone-900 border border-stone-800 text-stone-300'
                    }`}
                  >
                    {GRAPHICS_CONFIGS[g].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Controls Size & Margin Customization */}
            <div className="space-y-2.5 pt-1 border-t border-stone-800">
              <div className="text-xs text-stone-400">Touch Controls Layout</div>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-stone-300">
                  <span>Button Size</span>
                  <span className="font-mono-num">{Math.round(hudSettings.buttonScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.25}
                  step={0.05}
                  value={hudSettings.buttonScale}
                  onChange={(e) =>
                    onChangeHudSettings({
                      ...hudSettings,
                      buttonScale: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-stone-300">
                  <span>Edge Spacing</span>
                  <span className="font-mono-num">{hudSettings.edgeOffset}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={2}
                  value={hudSettings.edgeOffset}
                  onChange={(e) =>
                    onChangeHudSettings({
                      ...hudSettings,
                      edgeOffset: parseInt(e.target.value, 10),
                    })
                  }
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </label>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={onPauseToggle}
                className="w-full py-2.5 @xl:py-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Night</span>
              </button>
              <button
                type="button"
                onClick={onRestartNight}
                className="w-full py-2.5 @xl:py-3 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Run</span>
              </button>
              <button
                type="button"
                onClick={onQuitToTitle}
                className="w-full py-2.5 @xl:py-3 rounded-lg bg-stone-950 hover:bg-stone-900 border border-stone-800 text-stone-400 text-sm cursor-pointer"
              >
                Save & Exit to Title
              </button>
              {onReplayIntro && (
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="w-full py-2 rounded-lg bg-transparent hover:bg-stone-900 border border-stone-800/80 text-stone-400 text-xs cursor-pointer"
                >
                  Replay Opening Intro
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================== NIGHT 5 CUTSCENE DARKNESS CURTAIN ======================== */}
      {hud.phase === 'death_cutscene' && (
        <div
          className="pointer-events-auto absolute inset-0 z-40 bg-black"
          style={{ opacity: hud.cutsceneDarkness ?? 0 }}
        />
      )}

      {/* ======================== POST-ESCAPE EMOTIONAL EPILOGUE CUTSCENE ======================== */}
      {hud.phase === 'epilogue_cutscene' && (
        <div className="pointer-events-none absolute inset-0 z-40 flex flex-col justify-between">
          {/* Warm sepia nostalgia tint during childhood flashbacks */}
          {hud.epilogueStage === 3 && (
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at center, rgba(245, 196, 118, 0.14) 0%, rgba(72, 42, 16, 0.34) 100%)',
              }}
            />
          )}

          {/* Top & bottom cinema letterbox bars */}
          <div className="relative z-10 h-9 @xl:h-12 w-full bg-black/95 flex items-center justify-end px-4">
            <button
              type="button"
              onClick={() => engineRef.current?.skipEpilogueCutscene()}
              className="pointer-events-auto text-[11px] uppercase tracking-[0.18em] text-stone-400 hover:text-amber-200 px-2.5 py-1 rounded border border-stone-800 bg-stone-950/90 cursor-pointer transition-colors"
            >
              Skip Epilogue
            </button>
          </div>

          {/* Center emotional quote in Stage 5 */}
          {hud.epilogueShowMessage && (
            <div className="relative z-30 px-6 text-center max-w-2xl mx-auto">
              <p className="font-display text-lg @xl:text-2xl text-amber-100/95 tracking-wide leading-relaxed drop-shadow-[0_4px_18px_rgba(0,0,0,0.98)]">
                "Behind every haunting, there was once a forgotten story."
              </p>
            </div>
          )}

          {/* Bottom cinema bar & story subtitles */}
          <div className="relative z-10 flex flex-col items-center">
            {hud.epilogueCaption && (
              <div className="mb-3 mx-4 px-5 py-2 rounded-lg bg-black/85 border border-stone-800/80 text-xs @xl:text-sm text-stone-200 text-center max-w-xl shadow-2xl">
                {hud.epilogueCaption}
              </div>
            )}
            <div className="h-9 @xl:h-12 w-full bg-black/95" />
          </div>

          {/* Fade to black curtain */}
          <div
            className="absolute inset-0 z-20 bg-black"
            style={{ opacity: hud.epilogueDarkness ?? 0 }}
          />
        </div>
      )}

      {/* ======================== GAME OVER (YOU DIED) / ESCAPED ======================== */}
      {hud.phase === 'gameover' && (
        <div className="absolute inset-0 z-50 bg-black flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[92%] overflow-y-auto bg-[#0c0909] border border-red-950/70 rounded-xl p-6 @xl:p-8 text-center space-y-5 shadow-2xl">
            <h2 className="font-display text-4xl @xl:text-5xl font-bold tracking-[0.18em] text-red-500">
              YOU DIED
            </h2>
            <p className="text-sm @xl:text-base text-stone-300 leading-relaxed">
              Five nights have passed. The Wada has claimed another victim.
            </p>
            <div className="bg-stone-950/90 border border-stone-800/80 rounded-lg p-3 text-xs text-stone-400 font-mono-num">
              Time Survived: {formatTime(hud.elapsedSeconds)} · Clues Found: {hud.discoveredClues.length}
            </div>
            <div className="flex flex-col @xl:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={onRestartNight}
                className="flex-1 py-3 rounded-lg bg-red-700 hover:bg-red-600 text-stone-100 font-bold tracking-wider text-sm cursor-pointer transition-colors"
              >
                TRY AGAIN
              </button>
              <button
                type="button"
                onClick={onQuitToTitle}
                className="flex-1 py-3 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 font-semibold tracking-wider text-sm cursor-pointer transition-colors"
              >
                MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {hud.phase === 'escaped' && (
        <div className="absolute inset-0 z-50 bg-black flex items-center justify-center p-3 @xl:p-4">
          <div className="w-full max-w-lg max-h-[92%] overflow-y-auto bg-[#0c0a09] border border-stone-800 rounded-xl p-5 @xl:p-8 text-center space-y-4 @xl:space-y-5 shadow-2xl">
            {/* Final Credits Header */}
            <div className="space-y-2 border-b border-stone-800/80 pb-4">
              <h2 className="font-display text-2xl @xl:text-3xl font-bold tracking-[0.16em] text-amber-300">
                THE CURSED WADA: HOUSE NO. 13
              </h2>
              <div className="text-sm @xl:text-base text-stone-200 font-semibold tracking-wide">
                Created by: Abhishek Karale
              </div>
              <div className="text-xs @xl:text-sm text-stone-300">
                Thank you for playing.
              </div>
              <p className="text-xs @xl:text-sm italic text-red-400/90 pt-1">
                Some places never let you leave.
              </p>
            </div>

            {/* Preserved Ending Outcome Summary */}
            <div className="space-y-2">
              <div className="text-[11px] uppercase tracking-[0.2em] text-emerald-400 font-semibold">
                {hud.escapeRoute === 'motorcycle'
                  ? 'Ending A — Motorcycle Escape'
                  : hud.escapeRoute === 'car_escape'
                  ? 'Ending B — Estate Sedan Escape'
                  : hud.escapeRoute === 'boat_escape'
                  ? 'Ending C — Subterranean River Boat'
                  : hud.escapeRoute === 'underground_tunnel'
                  ? 'Ending D — Underground Passage'
                  : hud.escapeRoute === 'well_escape'
                  ? 'Ending E — Ancient Well Descent'
                  : hud.escapeRoute === 'ritual_banish'
                  ? 'Ending F — Incomplete Ritual Banishment'
                  : hud.escapeRoute === 'secret_true_ending'
                  ? 'Secret True Ending — Archive & Curse Broken'
                  : 'Ending G — Village Highway Flight'}
              </div>
              <p className="text-xs @xl:text-sm text-stone-300 leading-relaxed">
                {hud.escapeRoute === 'motorcycle'
                  ? 'You repaired the abandoned motorcycle, unlocked the Outer Forest Gate, and tore through the Abandoned Village highway while The Widow watched from the rain.'
                  : hud.escapeRoute === 'car_escape'
                  ? 'With battery, belt, fuel, and key restored, the Estate Sedan headlights sliced through the storm as you sped south past the cursed village!'
                  : hud.escapeRoute === 'boat_escape'
                  ? 'After draining the flooded basement, fueling the outboard, and turning the brass key, the wooden skiff carried you safely down the subterranean canal.'
                  : hud.escapeRoute === 'underground_tunnel'
                  ? 'You unlocked the subterranean passage, severed the rusted chains, and emerged through the mossy forest hatch into freedom.'
                  : hud.escapeRoute === 'well_escape'
                  ? 'With the Old Stone Well winch restored and seal key claimed, you escaped through the ancient stone drainage tunnel beneath the estate.'
                  : hud.escapeRoute === 'ritual_banish'
                  ? 'You placed the Copper Yantra Seal onto the energized ancestral altar. A blinding surge shattered the curse—though dark hospital records remain buried.'
                  : hud.escapeRoute === 'secret_true_ending'
                  ? 'Armed with damning diaries, tapes, and Quarantine Ward records, you energized the Yantra Altar and permanently banished both the curse and Doctor Kulkarni’s cover-up.'
                  : 'The Outer Forest Gate and abandoned village road carried you out into the storm-swept dawn, leaving House No. 13 behind.'}
              </p>
            </div>

            <div className="bg-stone-900/90 border border-stone-800 rounded-lg p-3 text-xs text-stone-300 font-mono-num">
              Time: {formatTime(hud.elapsedSeconds)} · Evidence: {hud.collectedEvidence.length}/15 · Clues: {hud.discoveredClues.length} · Night {currentNight}/{hud.maxLives}
            </div>

            <div className="flex flex-col @xl:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={onRestartNight}
                className="flex-1 py-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-sm cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onQuitToTitle}
                className="flex-1 py-3 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-200 text-sm cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
