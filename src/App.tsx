import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { MobileControls } from './components/MobileControls';
import { StartupSequence } from './components/StartupSequence';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine } from './game/GameEngine';
import { MissionManager } from './game/missionManager';
import {
  BestRunStats,
  DIFFICULTY_CONFIGS,
  Difficulty,
  GraphicsQuality,
  HudButtonSettings,
  HudSnapshot,
  NIGHT_PROGRESSION,
  SaveGameData,
} from './game/types';

const SAVE_KEY = 'wada13_save_v1';
const STATS_KEY = 'wada13_stats_v1';
const PREFS_KEY = 'wada13_prefs_v1';
const INTRO_KEY = 'wada13_intro_done';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const initialPrefs = loadJson<{
    difficulty: Difficulty;
    graphics: GraphicsQuality;
    muted: boolean;
    landscapeMode?: boolean;
    hudSettings?: HudButtonSettings;
  }>(PREFS_KEY, {
    difficulty: 'normal',
    graphics: 'medium',
    muted: false,
    landscapeMode: false,
    hudSettings: { buttonScale: 1, edgeOffset: 0 },
  });

  const [savedRun, setSavedRun] = useState<SaveGameData | null>(() =>
    loadJson<SaveGameData | null>(SAVE_KEY, null)
  );

  const introSeenInitial = (() => {
    try {
      return localStorage.getItem(INTRO_KEY) === 'true';
    } catch {
      return false;
    }
  })();

  const [screen, setScreen] = useState<'startup' | 'title' | 'playing'>(() =>
    !introSeenInitial && !loadJson<SaveGameData | null>(SAVE_KEY, null) ? 'startup' : 'title'
  );
  const [startupMode, setStartupMode] = useState<'full_startup' | 'loading_only' | 'replay_intro'>(
    'full_startup'
  );
  const [startupNext, setStartupNext] = useState<'playing' | 'title'>('playing');

  const [difficulty, setDifficulty] = useState<Difficulty>(initialPrefs.difficulty);
  const [graphics, setGraphics] = useState<GraphicsQuality>(initialPrefs.graphics);
  const [muted, setMuted] = useState<boolean>(initialPrefs.muted);
  const [landscapeMode, setLandscapeMode] = useState<boolean>(Boolean(initialPrefs.landscapeMode));
  const [hudSettings, setHudSettings] = useState<HudButtonSettings>(
    initialPrefs.hudSettings ?? { buttonScale: 1, edgeOffset: 0 }
  );
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [dismissRotateHint, setDismissRotateHint] = useState(false);

  const [bestStats, setBestStats] = useState<BestRunStats>(() =>
    loadJson<BestRunStats>(STATS_KEY, { bestTimeSeconds: null, escapes: 0 })
  );

  const resumePayloadRef = useRef<SaveGameData | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const hudPhaseRef = useRef<HudSnapshot['phase']>('playing');
  const outcomeRecordedRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const emptyWell = { handleAttached: false, repaired: false, bucketRaised: false, keyCollected: false, alligatorFed: false };
    const initialMissions = new MissionManager().evaluate({
      inventory: [null, null, null, null, null, null],
      collectedWorldItems: new Set(),
      fusesInsertedCount: 0,
      powerRestored: false,
      searchedDrawersCount: 0,
      discoveredClues: [],
      courtyardUnlocked: false,
      visitedCourtyard: false,
      basementUnlocked: false,
      visitedBasement: false,
      secretPassageOpen: false,
      safeUnlocked: false,
      garageUnlocked: false,
      garageDrawerUnlocked: false,
      wellState: emptyWell,
      stunGunOwned: false,
      motorcycleRepaired: false,
      motorcycleFueled: false,
      outerGateOpen: false,
      mainGateLocks: { padlock: false, talisman: false, power: false },
      escaped: false,
    });
    return {
      phase: 'playing',
      stamina: 100,
      exhausted: false,
      battery: 100,
      flashlightOn: true,
      crouching: false,
      canStand: true,
      injured: false,
      hidingSpotName: null,
      nearHideSpotName: null,
      promptText: null,
      promptKind: null,
      noiseLevel: 0,
      enemyDanger: 0,
      enemyState: 'patrol',
      enemyStunRemaining: 0,
      nightNumber: 1,
      nightLabel: NIGHT_PROGRESSION[0].label,
      inventory: [null, null, null, null, null, null],
      selectedSlot: 0,
      livesRemaining: DIFFICULTY_CONFIGS[difficulty].maxLives,
      maxLives: DIFFICULTY_CONFIGS[difficulty].maxLives,
      nightTimeRemaining: DIFFICULTY_CONFIGS[difficulty].nightDurationSec,
      elapsedSeconds: 0,
      currentRoom: 'Main Foyer',
      objectiveText: initialMissions.snapshot.activeSummary,
      missionState: initialMissions.snapshot,
      powerRestored: false,
      generatorState: { repaired: false, fueled: false, running: false },
      basementDrain: {
        flooded: true,
        waterLevelPct: 100,
        valveWheelAttached: false,
        valvesAligned: [false, false, false],
        pumpRunning: false,
      },
      cctv: {
        active: false,
        powerOnline: false,
        cameraIndex: 0,
        cameraName: 'CAM-01 Main Foyer',
        cameraCount: 5,
        widowSpottedOnCam: false,
      },
      phoneRinging: false,
      phoneCallsAnswered: 0,
      bookshelfOpen: false,
      discoveredClues: [],
      collectedEvidence: [],
      collectedKeys: [],
      stunGun: {
        owned: false,
        equipped: false,
        aiming: false,
        charges: 2,
        maxCharges: 3,
        cooldownPct: 0,
      },
      motorcycle: {
        mounted: false,
        repaired: false,
        fueled: false,
        fuelPct: 0,
        engineOn: false,
        headlightOn: false,
        speedKmh: 0,
        gateOpen: false,
      },
      car: {
        mounted: false,
        repaired: false,
        batteryInstalled: false,
        fueled: false,
        fuelPct: 0,
        engineOn: false,
        headlightOn: false,
        speedKmh: 0,
      },
      boat: {
        boarded: false,
        basementDrained: false,
        fueled: false,
        unlocked: false,
      },
      wellState: emptyWell,
      gateMechanism: {
        gearInstalled: false,
        chainInstalled: false,
        pinInstalled: false,
        crankAttached: false,
        leverPulled: false,
        crankTurns: 0,
        maxCrankTurns: 3,
        boltsRetracted: 0,
        gateOpen: false,
        keyPadlockOpen: false,
      },
      activeToast: null,
      activePuzzle: null,
      fuseStates: { fuse1: false, fuse2: false, fuse3: false, switches: [false, false, false] },
      safeCode: [0, 0, 0],
    };
  });

  // Persist user preferences
  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ difficulty, graphics, muted, landscapeMode, hudSettings })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [difficulty, graphics, muted, landscapeMode, hudSettings]);

  // Track viewport size for responsive & rotated landscape view mode
  useEffect(() => {
    const check = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  const isPortrait = viewport.h > viewport.w;
  const isPortraitMobile = isPortrait && viewport.w < 600 && !landscapeMode;
  const isRotatedLandscape = landscapeMode && isPortrait;

  const setLandscapeEnabled = useCallback(async (enable: boolean) => {
    setLandscapeMode(enable);
    try {
      const orientation = window.screen?.orientation as ScreenOrientation & {
        lock?: (o: string) => Promise<void>;
        unlock?: () => void;
      };
      if (enable) {
        if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        }
        await orientation?.lock?.('landscape');
      } else {
        orientation?.unlock?.();
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch {
      // Fallback rotated landscape container activates automatically if still portrait
    }
  }, []);

  const toggleLandscapeMode = useCallback(() => {
    void setLandscapeEnabled(!landscapeMode);
  }, [landscapeMode, setLandscapeEnabled]);

  const handleSave = useCallback((data: SaveGameData) => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      setSavedRun(data);
    } catch {
      // ignore
    }
  }, []);

  const clearSave = useCallback(() => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    setSavedRun(null);
  }, []);

  // Mount / tear down GameEngine when playing
  useEffect(() => {
    if (screen !== 'playing' || !canvasHostRef.current) return;

    outcomeRecordedRef.current = false;
    hudPhaseRef.current = 'playing';

    const engine = new GameEngine(
      canvasHostRef.current,
      difficulty,
      graphics,
      (snap) => {
        hudPhaseRef.current = snap.phase;
        setHud(snap);
        if (snap.phase === 'death_cutscene' || snap.phase === 'epilogue_cutscene') {
          setPaused(false);
          setInventoryOpen(false);
          clearSave();
        } else if (snap.phase === 'escaped' && !outcomeRecordedRef.current) {
          outcomeRecordedRef.current = true;
          clearSave();
          setBestStats((prev) => {
            const next: BestRunStats = {
              ...prev,
              escapes: prev.escapes + 1,
              lastOutcome: 'escaped',
              bestTimeSeconds:
                prev.bestTimeSeconds === null
                  ? snap.elapsedSeconds
                  : Math.min(prev.bestTimeSeconds, snap.elapsedSeconds),
            };
            try {
              localStorage.setItem(STATS_KEY, JSON.stringify(next));
            } catch {
              // ignore
            }
            return next;
          });
        } else if (snap.phase === 'gameover' && !outcomeRecordedRef.current) {
          outcomeRecordedRef.current = true;
          clearSave();
          setBestStats((prev) => {
            const next: BestRunStats = {
              ...prev,
              deaths: (prev.deaths ?? 0) + 1,
              lastOutcome: 'night5_died',
            };
            try {
              localStorage.setItem(STATS_KEY, JSON.stringify(next));
            } catch {
              // ignore
            }
            return next;
          });
        }
      },
      resumePayloadRef.current,
      handleSave
    );

    engine.audio.setMuted(muted);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [screen, runKey, difficulty, graphics, clearSave, handleSave]);

  // Sync mute state cleanly without recreating WebGL scene
  useEffect(() => {
    engineRef.current?.audio.setMuted(muted);
  }, [muted]);

  // Global Pause ('P') & Inventory ('Tab' / 'I') shortcuts
  useEffect(() => {
    if (screen !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (hudPhaseRef.current !== 'playing') return;
      if (e.code === 'KeyP') {
        setPaused((prev) => {
          const next = !prev;
          engineRef.current?.setPaused(next);
          return next;
        });
      } else if (e.code === 'Tab' || e.code === 'KeyI') {
        e.preventDefault();
        setInventoryOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        setInventoryOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  const startNewNight = () => {
    clearSave();
    resumePayloadRef.current = null;
    outcomeRecordedRef.current = false;
    hudPhaseRef.current = 'playing';
    setPaused(false);
    setInventoryOpen(false);
    setRunKey((k) => k + 1);
    let introDone = false;
    try {
      introDone = localStorage.getItem(INTRO_KEY) === 'true';
    } catch {
      introDone = false;
    }
    setStartupMode(introDone ? 'loading_only' : 'full_startup');
    setStartupNext('playing');
    setScreen('startup');
  };

  const continueSavedNight = () => {
    if (!savedRun) return;
    setDifficulty(savedRun.difficulty);
    resumePayloadRef.current = savedRun;
    setPaused(false);
    setInventoryOpen(false);
    setRunKey((k) => k + 1);
    setStartupMode('loading_only');
    setStartupNext('playing');
    setScreen('startup');
  };

  const replayOpeningIntro = (fromScreen: 'title' | 'playing') => {
    if (fromScreen === 'playing' && engineRef.current && hud.phase === 'playing') {
      handleSave(engineRef.current.getSaveData());
    }
    setPaused(false);
    setStartupMode('replay_intro');
    setStartupNext('title');
    setScreen('startup');
  };

  const handleTogglePause = () => {
    setPaused((prev) => {
      const next = !prev;
      engineRef.current?.setPaused(next);
      return next;
    });
  };

  const handleQuitToTitle = () => {
    if (engineRef.current && hud.phase === 'playing') {
      handleSave(engineRef.current.getSaveData());
    }
    setPaused(false);
    setScreen('title');
  };

  const handleChangeGraphicsInGame = (g: GraphicsQuality) => {
    if (engineRef.current && hud.phase === 'playing') {
      const snap = engineRef.current.getSaveData();
      snap.graphics = g;
      resumePayloadRef.current = snap;
      handleSave(snap);
    }
    setGraphics(g);
    setPaused(false);
    setRunKey((k) => k + 1);
  };

  const shellStyle: React.CSSProperties | undefined = isRotatedLandscape
    ? {
        position: 'fixed',
        top: 0,
        left: `${viewport.w}px`,
        width: `${viewport.h}px`,
        height: `${viewport.w}px`,
        transform: 'rotate(90deg)',
        transformOrigin: 'top left',
      }
    : undefined;

  if (screen === 'startup') {
    return (
      <div
        className="@container relative w-full h-full bg-black overflow-hidden"
        style={shellStyle}
      >
        <StartupSequence
          mode={startupMode}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          onComplete={() => setScreen(startupNext)}
        />
      </div>
    );
  }

  if (screen === 'title') {
    return (
      <div
        className="@container relative w-full h-full bg-[#090808] overflow-hidden"
        style={shellStyle}
      >
        <TitleScreen
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          graphics={graphics}
          setGraphics={setGraphics}
          muted={muted}
          onToggleMute={() => setMuted((m) => !m)}
          landscapeMode={landscapeMode}
          onToggleLandscapeMode={toggleLandscapeMode}
          savedRun={savedRun}
          bestStats={bestStats}
          onStartNew={startNewNight}
          onContinue={continueSavedNight}
          onReplayIntro={() => replayOpeningIntro('title')}
        />
      </div>
    );
  }

  return (
    <div
      className="@container relative w-full h-full bg-[#050506] overflow-hidden select-none touch-none"
      style={shellStyle}
    >
      {/* Isolated WebGL mount container */}
      <div ref={canvasHostRef} className="w-full h-full" />

      {!paused && hud.phase === 'playing' && !hud.activePuzzle && (
        <MobileControls
          engineRef={engineRef}
          hud={hud}
          rotatedLandscape={isRotatedLandscape}
          hudSettings={hudSettings}
          inventoryOpen={inventoryOpen}
          onOpenInventory={() => {
            document.exitPointerLock?.();
            setInventoryOpen((v) => !v);
          }}
        />
      )}

      <GameHUD
        hud={hud}
        engineRef={engineRef}
        paused={paused}
        onPauseToggle={handleTogglePause}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        landscapeMode={landscapeMode}
        onToggleLandscapeMode={toggleLandscapeMode}
        graphics={graphics}
        onChangeGraphics={handleChangeGraphicsInGame}
        onQuitToTitle={handleQuitToTitle}
        onRestartNight={startNewNight}
        inventoryOpen={inventoryOpen}
        onToggleInventory={() => {
          document.exitPointerLock?.();
          setInventoryOpen((v) => !v);
        }}
        hudSettings={hudSettings}
        onChangeHudSettings={setHudSettings}
        onReplayIntro={() => replayOpeningIntro('playing')}
      />

      {isPortraitMobile && !dismissRotateHint && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 bg-stone-950/95 border border-amber-500/60 rounded-lg px-3.5 py-2 text-xs text-amber-100 shadow-xl max-w-[92%]">
          <span>Switch to Landscape View Mode</span>
          <button
            type="button"
            onClick={() => void setLandscapeEnabled(true)}
            className="px-2.5 py-1 rounded bg-amber-600 text-stone-950 font-semibold whitespace-nowrap cursor-pointer"
          >
            Landscape
          </button>
          <button
            type="button"
            onClick={() => setDismissRotateHint(true)}
            className="text-stone-400 hover:text-stone-200 px-1 cursor-pointer"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
