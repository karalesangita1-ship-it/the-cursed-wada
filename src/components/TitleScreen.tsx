import React from 'react';
import { Volume2, VolumeX, Play, RotateCcw, Smartphone, Film } from 'lucide-react';
import {
  BestRunStats,
  DIFFICULTY_CONFIGS,
  Difficulty,
  GRAPHICS_CONFIGS,
  GraphicsQuality,
  SaveGameData,
} from '../game/types';

interface TitleScreenProps {
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  graphics: GraphicsQuality;
  setGraphics: (g: GraphicsQuality) => void;
  muted: boolean;
  onToggleMute: () => void;
  landscapeMode: boolean;
  onToggleLandscapeMode: () => void;
  savedRun: SaveGameData | null;
  bestStats: BestRunStats;
  onStartNew: () => void;
  onContinue: () => void;
  onReplayIntro: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  difficulty,
  setDifficulty,
  graphics,
  setGraphics,
  muted,
  onToggleMute,
  landscapeMode,
  onToggleLandscapeMode,
  savedRun,
  bestStats,
  onStartNew,
  onContinue,
  onReplayIntro,
}) => {
  return (
    <div className="relative w-full h-full overflow-y-auto bg-[#070709] text-stone-100 flex flex-col justify-between">
      {/* Atmospheric Storm-Night Silhouette Backdrop */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[radial-gradient(ellipse_at_top,_#1b2230_0%,_#09080a_55%,_#040405_100%)]">
        <div
          className="absolute inset-x-0 bottom-0 h-56 opacity-35"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, rgba(12,10,10,0.95) 85%, #050506 100%)',
          }}
        />
        <div className="absolute top-12 right-[16%] w-40 h-40 rounded-full bg-sky-200/5 blur-3xl" />
      </div>

      {/* Top Row */}
      <header className="relative z-10 flex items-center justify-between px-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] py-2.5 @3xl:px-10 @3xl:py-5 border-b border-stone-800/70">
        <div className="flex items-center gap-2.5 shrink-0">
          <img
            src="/src/assets/images/cursed_wada_icon_1797595849188.jpg"
            alt="The Cursed Wada: House No. 13 Icon"
            referrerPolicy="no-referrer"
            className="w-8 h-8 @xl:w-9 @xl:h-9 rounded-lg object-cover border border-red-600/70 shadow-[0_0_12px_rgba(220,38,38,0.45)]"
          />
          <span className="font-display text-sm @xl:text-base @3xl:text-lg tracking-wider text-amber-200/90 whitespace-nowrap">
            WADA NO. 13
          </span>
        </div>

        <div className="flex items-center gap-2 @xl:gap-3 text-xs text-stone-400">
          {bestStats.escapes > 0 && bestStats.bestTimeSeconds !== null && (
            <span className="hidden @2xl:inline font-mono-num mr-1">
              Escapes: {bestStats.escapes} · Best: {formatTime(bestStats.bestTimeSeconds)}
            </span>
          )}
          <button
            type="button"
            onClick={onReplayIntro}
            className="flex items-center gap-1.5 px-2.5 @xl:px-3 py-1.5 @xl:py-2 rounded-lg bg-stone-900/90 border border-stone-700/80 text-stone-200 hover:bg-stone-800 transition-colors min-h-[36px] @xl:min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer"
            title="Replay Opening Cinematic"
          >
            <Film className="w-4 h-4 text-amber-400" />
            <span className="hidden @xl:inline">Replay Intro</span>
          </button>
          <button
            type="button"
            onClick={onToggleLandscapeMode}
            className={`flex items-center gap-1.5 px-2.5 @xl:px-3 py-1.5 @xl:py-2 rounded-lg border transition-colors min-h-[36px] @xl:min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer ${
              landscapeMode
                ? 'bg-amber-600/20 border-amber-500 text-amber-200'
                : 'bg-stone-900/90 border-stone-700/80 text-stone-200 hover:bg-stone-800'
            }`}
            aria-label="Toggle Landscape View Mode"
          >
            <Smartphone className={`w-4 h-4 transition-transform ${landscapeMode ? 'rotate-90 text-amber-400' : 'text-stone-400'}`} />
            <span>{landscapeMode ? 'Landscape: On' : 'Landscape View'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center gap-2 px-2.5 @xl:px-3 py-1.5 @xl:py-2 rounded-lg bg-stone-900/90 border border-stone-700/80 text-stone-200 hover:bg-stone-800 transition-colors min-h-[36px] @xl:min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-amber-500" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
            <span className="hidden @xl:inline">{muted ? 'Muted' : 'Audio On'}</span>
          </button>
        </div>
      </header>

      {/* Main Content — 2-column Landscape-first layout */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] py-3 @xl:py-4 @3xl:px-10 @3xl:py-8 grid grid-cols-1 @xl:grid-cols-12 gap-4 @xl:gap-6 @5xl:gap-8 items-center">
        {/* Left: Story & Primary Actions */}
        <div className="@xl:col-span-6 @5xl:col-span-7 space-y-2.5 @xl:space-y-3.5">
          <div className="flex items-center gap-3.5 @xl:gap-4">
            <img
              src="/src/assets/images/cursed_wada_icon_1797595849188.jpg"
              alt="The Cursed Wada Game Icon"
              referrerPolicy="no-referrer"
              className="w-16 h-16 @xl:w-20 @xl:h-20 rounded-2xl object-cover border border-red-500/70 shadow-[0_0_24px_rgba(185,28,28,0.45)] shrink-0"
            />
            <div className="space-y-1">
              <div className="text-[11px] @xl:text-xs tracking-widest uppercase text-amber-500/90 font-medium">
                3D First-Person Survival Horror
              </div>
              <h1
                className="font-display text-2xl @xl:text-3xl @3xl:text-4xl @5xl:text-5xl font-bold text-stone-100 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                The Cursed Wada: House No. 13
              </h1>
            </div>
          </div>
          <p className="text-xs @xl:text-sm @3xl:text-base text-stone-300 leading-relaxed max-w-xl">
            Stranded outside an abandoned ancestral Wada in the pouring monsoon night, you are
            hunted by The Widow through shadowed halls, secret tunnels, and storm-swept outdoor
            grounds. Stun her to buy precious seconds, repair the old motorcycle or well, and
            escape before Night 5 ends.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 @xl:gap-3 pt-1">
            {savedRun && (
              <button
                type="button"
                onClick={onContinue}
                className="flex items-center gap-2 px-4 @xl:px-6 py-2.5 @xl:py-3.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold text-xs @xl:text-sm transition-colors min-h-[40px] @xl:min-h-[46px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Continue Night ({DIFFICULTY_CONFIGS[savedRun.difficulty].label})</span>
              </button>
            )}

            <button
              type="button"
              onClick={onStartNew}
              className={`flex items-center gap-2 px-4 @xl:px-6 py-2.5 @xl:py-3.5 rounded-lg font-semibold text-xs @xl:text-sm transition-colors min-h-[40px] @xl:min-h-[46px] whitespace-nowrap shrink-0 cursor-pointer ${
                savedRun
                  ? 'bg-stone-900 hover:bg-stone-800 text-stone-100 border border-stone-700'
                  : 'bg-amber-600 hover:bg-amber-500 text-stone-950'
              }`}
            >
              {savedRun ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{savedRun ? 'New Night' : 'Enter the Wada'}</span>
            </button>
          </div>
        </div>

        {/* Right: Difficulty & Graphics Panel */}
        <div className="@xl:col-span-6 @5xl:col-span-5 bg-[#12100f]/95 border border-stone-800 rounded-xl p-3.5 @xl:p-4 @3xl:p-5 space-y-3 @xl:space-y-3.5">
          <div>
            <div className="text-[11px] @xl:text-xs font-medium text-stone-400 mb-1.5 @xl:mb-2">Difficulty Mode</div>
            <div className="grid grid-cols-4 @xl:grid-cols-2 gap-1.5 @xl:gap-2">
              {(['easy', 'normal', 'hard', 'nightmare'] as Difficulty[]).map((d) => {
                const active = difficulty === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`px-2.5 py-2 rounded-lg text-[11px] @xl:text-xs font-medium text-left transition-colors min-h-[36px] @xl:min-h-[40px] cursor-pointer ${
                      active
                        ? 'bg-amber-600/20 border border-amber-500 text-amber-200'
                        : 'bg-stone-900/90 border border-stone-800 text-stone-300 hover:border-stone-700'
                    }`}
                  >
                    {DIFFICULTY_CONFIGS[d].label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] @xl:text-xs text-stone-400 leading-snug">
              {DIFFICULTY_CONFIGS[difficulty].description}
            </p>
          </div>

          <div className="border-t border-stone-800 pt-2.5 @xl:pt-3">
            <div className="text-[11px] @xl:text-xs font-medium text-stone-400 mb-1.5 @xl:mb-2">Graphics Quality</div>
            <div className="grid grid-cols-4 gap-1.5 @xl:gap-2">
              {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((g) => {
                const active = graphics === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGraphics(g)}
                    className={`px-2 py-2 rounded-lg text-[11px] @xl:text-xs font-medium text-center transition-colors min-h-[36px] @xl:min-h-[40px] cursor-pointer ${
                      active
                        ? 'bg-stone-100 text-stone-950'
                        : 'bg-stone-900/90 border border-stone-800 text-stone-300 hover:border-stone-700'
                    }`}
                  >
                    {GRAPHICS_CONFIGS[g].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-stone-800 pt-2.5 @xl:pt-3 text-[11px] text-stone-400 space-y-0.5">
            <div className="text-stone-300 font-medium">Controls</div>
            <div>Mobile: Left Stick Move · Right Drag Look · Stun Aim/Fire · Motorcycle Gas/Steer</div>
            <div className="hidden @3xl:block">
              PC: WASD Move · Mouse Look · Q Aim / Click or V Stun · E Interact · H Hide · C Crouch · F Light
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] py-2 @xl:py-2.5 @3xl:px-10 text-[11px] @xl:text-xs text-stone-500 border-t border-stone-900 flex items-center justify-between">
        <span>Mansion + Outdoor Estate · 10 Missions · 4+ Endings</span>
        <span>Progress saved locally</span>
      </footer>
    </div>
  );
};
