import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  Crosshair,
  EyeOff,
  Flashlight,
  Footprints,
  Fuel,
  Gauge,
  Hand,
  Lightbulb,
  LogOut,
  PackageMinus,
  Power,
  Volume2,
  Zap,
} from 'lucide-react';
import { GameEngine } from '../game/GameEngine';
import { HudButtonSettings, HudSnapshot } from '../game/types';

interface MobileControlsProps {
  engineRef: React.RefObject<GameEngine | null>;
  hud: HudSnapshot;
  rotatedLandscape?: boolean;
  hudSettings: HudButtonSettings;
  inventoryOpen: boolean;
  onOpenInventory: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  engineRef,
  hud,
  rotatedLandscape = false,
  hudSettings,
  inventoryOpen,
  onOpenInventory,
}) => {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const joyTouchId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });
  const lookTouchId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });

  // Active vehicle touch states for instant visual feedback
  const motoStateRef = useRef({ throttle: 0, brake: 0, steer: 0 });
  const carStateRef = useRef({ throttle: 0, brake: 0, steer: 0 });

  const syncMotoControls = (patch: Partial<{ throttle: number; brake: number; steer: number }>) => {
    motoStateRef.current = { ...motoStateRef.current, ...patch };
    const { throttle, brake, steer } = motoStateRef.current;
    engineRef.current?.setMotorcycleControls(throttle, brake, steer);
  };

  const syncCarControls = (patch: Partial<{ throttle: number; brake: number; steer: number }>) => {
    carStateRef.current = { ...carStateRef.current, ...patch };
    const { throttle, brake, steer } = carStateRef.current;
    engineRef.current?.setCarControls(throttle, brake, steer);
  };

  const maxRadius = 44;

  const toLocalPoint = (clientX: number, clientY: number) =>
    rotatedLandscape
      ? { x: clientY, y: window.innerWidth - clientX }
      : { x: clientX, y: clientY };

  const handleJoyStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    engineRef.current?.audio.init();
    if (joyTouchId.current !== null) return;
    const t = e.changedTouches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    joyTouchId.current = t.identifier;
    joyOrigin.current = toLocalPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    const pt = toLocalPoint(t.clientX, t.clientY);
    updateJoy(pt.x, pt.y);
  };

  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId.current) {
        const pt = toLocalPoint(t.clientX, t.clientY);
        updateJoy(pt.x, pt.y);
      }
    }
  };

  const handleJoyEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId.current) {
        joyTouchId.current = null;
        setKnob({ x: 0, y: 0 });
        engineRef.current?.setJoystick(0, 0);
      }
    }
  };

  const updateJoy = (cx: number, cy: number) => {
    const dx = cx - joyOrigin.current.x;
    const dy = cy - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setKnob({ x: kx, y: ky });
    engineRef.current?.setJoystick(kx / maxRadius, -ky / maxRadius);
  };

  // Right-half touch camera drag (multi-touch safe)
  const handleLookTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (inventoryOpen) return;
    engineRef.current?.audio.init();
    if (lookTouchId.current !== null) return;
    const t = e.changedTouches[0];
    lookTouchId.current = t.identifier;
    lookLast.current = toLocalPoint(t.clientX, t.clientY);
  };

  const handleLookTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (inventoryOpen) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchId.current) {
        const pt = toLocalPoint(t.clientX, t.clientY);
        const dx = pt.x - lookLast.current.x;
        const dy = pt.y - lookLast.current.y;
        lookLast.current = pt;
        engineRef.current?.addLookDelta(-dx * 0.0048, -dy * 0.0042);
      }
    }
  };

  const handleLookTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId.current) {
        lookTouchId.current = null;
      }
    }
  };

  const mouseDragging = useRef(false);
  const mouseLast = useRef({ x: 0, y: 0 });

  const handleLookMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (inventoryOpen) return;
    engineRef.current?.audio.init();
    if (!rotatedLandscape) {
      engineRef.current?.requestPointerLock();
    }
    mouseDragging.current = true;
    mouseLast.current = toLocalPoint(e.clientX, e.clientY);
  };

  const handleLookMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mouseDragging.current || document.pointerLockElement || inventoryOpen) return;
    const pt = toLocalPoint(e.clientX, e.clientY);
    const dx = pt.x - mouseLast.current.x;
    const dy = pt.y - mouseLast.current.y;
    mouseLast.current = pt;
    engineRef.current?.addLookDelta(-dx * 0.0042, -dy * 0.0038);
  };

  const handleLookMouseUp = () => {
    mouseDragging.current = false;
  };

  const hasSelectedItem = hud.inventory[hud.selectedSlot] !== null;
  const itemCount = hud.inventory.filter(Boolean).length;
  const canHideOrExit = Boolean(hud.nearHideSpotName || hud.hidingSpotName);
  const canInteract = Boolean(hud.promptText && !hud.hidingSpotName);

  const edgePx = Math.round(hudSettings.edgeOffset);
  const scale = hudSettings.buttonScale;

  if (hud.cctv.active) {
    return null;
  }

  // ======================== MOTORCYCLE RIDING CONTROLS ========================
  if (hud.motorcycle.mounted) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        {!inventoryOpen && (
          <div
            className="pointer-events-auto absolute top-14 right-0 bottom-0 left-[28%] touch-none"
            onTouchStart={handleLookTouchStart}
            onTouchMove={handleLookTouchMove}
            onTouchEnd={handleLookTouchEnd}
            onTouchCancel={handleLookTouchEnd}
            onMouseDown={handleLookMouseDown}
            onMouseMove={handleLookMouseMove}
            onMouseUp={handleLookMouseUp}
            onMouseLeave={handleLookMouseUp}
          />
        )}

        {/* Speedometer & Fuel Dash Pill (Bottom Left above Steer) */}
        <div
          className="pointer-events-none absolute flex items-center gap-3 bg-black/85 border border-stone-700/80 rounded-xl px-3 py-2 text-xs text-stone-100 shadow-lg"
          style={{
            left: `calc(max(0.8rem, env(safe-area-inset-left)) + ${edgePx}px)`,
            bottom: `calc(max(4.9rem, env(safe-area-inset-bottom)) + ${Math.round(edgePx * 0.5)}px)`,
          }}
        >
          <div className="flex items-center gap-1.5">
            <Gauge className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num text-sm font-bold text-amber-300">
              {hud.motorcycle.speedKmh}
            </span>
            <span className="text-[10px] text-stone-400">km/h</span>
          </div>
          <span className="text-stone-600">|</span>
          <div className="flex items-center gap-1.5">
            <Fuel className={`w-3.5 h-3.5 ${hud.motorcycle.fuelPct < 20 ? 'text-red-400' : 'text-emerald-400'}`} />
            <span className="font-mono-num text-xs">{hud.motorcycle.fuelPct}%</span>
          </div>
          <span className="text-stone-600 hidden @xl:inline">|</span>
          <span className="hidden @xl:inline text-[10px] text-stone-400">
            {hud.motorcycle.gateOpen ? 'Outer Gate OPEN' : 'Outer Gate LOCKED'}
          </span>
        </div>

        {/* Left Steer Buttons */}
        <div
          className="pointer-events-auto absolute flex items-center gap-2.5"
          style={{
            left: `calc(max(0.8rem, env(safe-area-inset-left)) + ${edgePx}px)`,
            bottom: `calc(max(0.75rem, env(safe-area-inset-bottom)) + ${Math.round(edgePx * 0.5)}px)`,
            transform: `scale(${scale})`,
            transformOrigin: 'bottom left',
          }}
          onTouchStart={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              syncMotoControls({ steer: 1 });
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              syncMotoControls({ steer: 0 });
            }}
            onTouchCancel={() => syncMotoControls({ steer: 0 })}
            onMouseDown={() => syncMotoControls({ steer: 1 })}
            onMouseUp={() => syncMotoControls({ steer: 0 })}
            onMouseLeave={() => syncMotoControls({ steer: 0 })}
            className="w-14 h-14 rounded-full bg-stone-900/90 active:bg-amber-600/40 border border-stone-500 text-stone-100 flex items-center justify-center shadow-lg cursor-pointer"
            aria-label="Steer Left"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              syncMotoControls({ steer: -1 });
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              syncMotoControls({ steer: 0 });
            }}
            onTouchCancel={() => syncMotoControls({ steer: 0 })}
            onMouseDown={() => syncMotoControls({ steer: -1 })}
            onMouseUp={() => syncMotoControls({ steer: 0 })}
            onMouseLeave={() => syncMotoControls({ steer: 0 })}
            className="w-14 h-14 rounded-full bg-stone-900/90 active:bg-amber-600/40 border border-stone-500 text-stone-100 flex items-center justify-center shadow-lg cursor-pointer"
            aria-label="Steer Right"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>

        {/* Right Motorcycle Controls: Engine, Headlight, Dismount, Brake, Gas */}
        <div
          className="pointer-events-auto absolute flex flex-col items-end gap-2"
          style={{
            right: `calc(max(0.8rem, env(safe-area-inset-right)) + ${edgePx}px)`,
            bottom: `calc(max(0.75rem, env(safe-area-inset-bottom)) + ${Math.round(edgePx * 0.5)}px)`,
            transform: `scale(${scale})`,
            transformOrigin: 'bottom right',
          }}
          onTouchStart={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => engineRef.current?.mountOrDismountMotorcycle()}
              className="h-10 px-3 rounded-full bg-stone-900/90 border border-stone-600 text-stone-200 flex items-center gap-1 text-[11px] font-semibold cursor-pointer hover:bg-stone-800"
              title="Dismount (E)"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Dismount</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleMotorcycleHeadlight()}
              className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer ${
                hud.motorcycle.headlightOn
                  ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                  : 'bg-stone-900/90 border-stone-600 text-stone-400'
              }`}
              title="Headlight (L)"
              aria-label="Toggle Motorcycle Headlight"
            >
              <Lightbulb className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleMotorcycleEngine()}
              className={`h-10 px-3 rounded-full border flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
                hud.motorcycle.engineOn
                  ? 'bg-emerald-600/35 border-emerald-400 text-emerald-200'
                  : 'bg-amber-600 text-stone-950 border-amber-300'
              }`}
              title="Start / Stop Engine (R)"
            >
              <Power className="w-3.5 h-3.5" />
              <span>{hud.motorcycle.engineOn ? 'ON' : 'START'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                syncMotoControls({ brake: 1 });
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                syncMotoControls({ brake: 0 });
              }}
              onTouchCancel={() => syncMotoControls({ brake: 0 })}
              onMouseDown={() => syncMotoControls({ brake: 1 })}
              onMouseUp={() => syncMotoControls({ brake: 0 })}
              onMouseLeave={() => syncMotoControls({ brake: 0 })}
              className="w-14 h-12 rounded-xl bg-red-950/85 active:bg-red-700/70 border border-red-500/70 text-red-100 text-[11px] font-bold cursor-pointer"
            >
              BRAKE
            </button>
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                syncMotoControls({ throttle: 1 });
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                syncMotoControls({ throttle: 0 });
              }}
              onTouchCancel={() => syncMotoControls({ throttle: 0 })}
              onMouseDown={() => syncMotoControls({ throttle: 1 })}
              onMouseUp={() => syncMotoControls({ throttle: 0 })}
              onMouseLeave={() => syncMotoControls({ throttle: 0 })}
              className="w-16 h-14 rounded-xl bg-amber-600 active:bg-amber-400 border border-amber-300 text-stone-950 text-xs font-extrabold shadow-lg cursor-pointer"
            >
              GAS
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ======================== ESTATE SEDAN CAR CONTROLS ========================
  if (hud.car.mounted) {
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        {!inventoryOpen && (
          <div
            className="pointer-events-auto absolute top-14 right-0 bottom-0 left-[28%] touch-none"
            onTouchStart={handleLookTouchStart}
            onTouchMove={handleLookTouchMove}
            onTouchEnd={handleLookTouchEnd}
            onTouchCancel={handleLookTouchEnd}
            onMouseDown={handleLookMouseDown}
            onMouseMove={handleLookMouseMove}
            onMouseUp={handleLookMouseUp}
            onMouseLeave={handleLookMouseUp}
          />
        )}

        <div
          className="pointer-events-none absolute flex items-center gap-3 bg-black/85 border border-stone-700/80 rounded-xl px-3 py-2 text-xs text-stone-100 shadow-lg"
          style={{
            left: `calc(max(0.8rem, env(safe-area-inset-left)) + ${edgePx}px)`,
            bottom: `calc(max(4.9rem, env(safe-area-inset-bottom)) + ${Math.round(edgePx * 0.5)}px)`,
          }}
        >
          <div className="flex items-center gap-1.5">
            <Gauge className="w-4 h-4 text-emerald-400" />
            <span className="font-mono-num text-sm font-bold text-emerald-300">
              {hud.car.speedKmh}
            </span>
            <span className="text-[10px] text-stone-400">km/h</span>
          </div>
          <span className="text-stone-600">|</span>
          <div className="flex items-center gap-1.5">
            <Fuel className={`w-3.5 h-3.5 ${hud.car.fuelPct < 20 ? 'text-red-400' : 'text-emerald-400'}`} />
            <span className="font-mono-num text-xs">{hud.car.fuelPct}%</span>
          </div>
          <span className="text-stone-600 hidden @xl:inline">|</span>
          <span className="hidden @xl:inline text-[10px] text-stone-400">
            {hud.car.batteryInstalled ? '12V OK' : 'No Battery'} · {hud.car.repaired ? 'Belt OK' : 'Broken'}
          </span>
        </div>

        <div
          className="pointer-events-auto absolute flex items-center gap-2.5"
          style={{
            left: `calc(max(0.8rem, env(safe-area-inset-left)) + ${edgePx}px)`,
            bottom: `calc(max(0.75rem, env(safe-area-inset-bottom)) + ${Math.round(edgePx * 0.5)}px)`,
            transform: `scale(${scale})`,
            transformOrigin: 'bottom left',
          }}
          onTouchStart={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              syncCarControls({ steer: 1 });
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              syncCarControls({ steer: 0 });
            }}
            onTouchCancel={() => syncCarControls({ steer: 0 })}
            onMouseDown={() => syncCarControls({ steer: 1 })}
            onMouseUp={() => syncCarControls({ steer: 0 })}
            onMouseLeave={() => syncCarControls({ steer: 0 })}
            className="w-14 h-14 rounded-full bg-stone-900/90 active:bg-emerald-600/40 border border-stone-500 text-stone-100 flex items-center justify-center shadow-lg cursor-pointer"
            aria-label="Steer Left"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              syncCarControls({ steer: -1 });
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              syncCarControls({ steer: 0 });
            }}
            onTouchCancel={() => syncCarControls({ steer: 0 })}
            onMouseDown={() => syncCarControls({ steer: -1 })}
            onMouseUp={() => syncCarControls({ steer: 0 })}
            onMouseLeave={() => syncCarControls({ steer: 0 })}
            className="w-14 h-14 rounded-full bg-stone-900/90 active:bg-emerald-600/40 border border-stone-500 text-stone-100 flex items-center justify-center shadow-lg cursor-pointer"
            aria-label="Steer Right"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>

        <div
          className="pointer-events-auto absolute flex flex-col items-end gap-2"
          style={{
            right: `calc(max(0.8rem, env(safe-area-inset-right)) + ${edgePx}px)`,
            bottom: `calc(max(0.75rem, env(safe-area-inset-bottom)) + ${Math.round(edgePx * 0.5)}px)`,
            transform: `scale(${scale})`,
            transformOrigin: 'bottom right',
          }}
          onTouchStart={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => engineRef.current?.mountOrDismountCar()}
              className="h-10 px-3 rounded-full bg-stone-900/90 border border-stone-600 text-stone-200 flex items-center gap-1 text-[11px] font-semibold cursor-pointer hover:bg-stone-800"
              title="Exit Car (E)"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit Car</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.honkCarHorn()}
              className="w-10 h-10 rounded-full border bg-stone-900/90 border-stone-600 text-stone-200 flex items-center justify-center cursor-pointer hover:bg-stone-800"
              title="Horn (B)"
              aria-label="Car Horn"
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleCarHeadlight()}
              className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer ${
                hud.car.headlightOn
                  ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                  : 'bg-stone-900/90 border-stone-600 text-stone-400'
              }`}
              title="Headlight (L)"
              aria-label="Toggle Car Headlights"
            >
              <Lightbulb className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleCarEngine()}
              className={`h-10 px-3 rounded-full border flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
                hud.car.engineOn
                  ? 'bg-emerald-600/35 border-emerald-400 text-emerald-200'
                  : 'bg-amber-600 text-stone-950 border-amber-300'
              }`}
              title="Start / Stop Engine (R)"
            >
              <Power className="w-3.5 h-3.5" />
              <span>{hud.car.engineOn ? 'ON' : 'START'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                syncCarControls({ brake: 1 });
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                syncCarControls({ brake: 0 });
              }}
              onTouchCancel={() => syncCarControls({ brake: 0 })}
              onMouseDown={() => syncCarControls({ brake: 1 })}
              onMouseUp={() => syncCarControls({ brake: 0 })}
              onMouseLeave={() => syncCarControls({ brake: 0 })}
              className="w-14 h-12 rounded-xl bg-red-950/85 active:bg-red-700/70 border border-red-500/70 text-red-100 text-[11px] font-bold cursor-pointer"
            >
              REV
            </button>
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                syncCarControls({ throttle: 1 });
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                syncCarControls({ throttle: 0 });
              }}
              onTouchCancel={() => syncCarControls({ throttle: 0 })}
              onMouseDown={() => syncCarControls({ throttle: 1 })}
              onMouseUp={() => syncCarControls({ throttle: 0 })}
              onMouseLeave={() => syncCarControls({ throttle: 0 })}
              className="w-16 h-14 rounded-xl bg-emerald-600 active:bg-emerald-400 border border-emerald-300 text-stone-950 text-xs font-extrabold shadow-lg cursor-pointer"
            >
              GAS
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ======================== ON-FOOT ANDROID CONTROLS ========================
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* Right-side invisible camera look touch & mouse-drag surface */}
      {!inventoryOpen && (
        <div
          className="pointer-events-auto absolute top-14 right-0 bottom-0 left-[32%] touch-none"
          onTouchStart={handleLookTouchStart}
          onTouchMove={handleLookTouchMove}
          onTouchEnd={handleLookTouchEnd}
          onTouchCancel={handleLookTouchEnd}
          onMouseDown={handleLookMouseDown}
          onMouseMove={handleLookMouseMove}
          onMouseUp={handleLookMouseUp}
          onMouseLeave={handleLookMouseUp}
        />
      )}

      {/* Left Virtual Analog Joystick */}
      {!hud.hidingSpotName && !inventoryOpen && (
        <div
          className="pointer-events-auto absolute w-22 h-22 @3xl:w-26 @3xl:h-26 rounded-full bg-stone-950/70 border border-stone-600/55 flex items-center justify-center touch-none"
          style={{
            left: `calc(max(0.8rem, env(safe-area-inset-left)) + ${edgePx}px)`,
            bottom: `calc(max(0.75rem, env(safe-area-inset-bottom)) + ${Math.round(edgePx * 0.5)}px)`,
            transform: `scale(${scale})`,
            transformOrigin: 'bottom left',
          }}
          onTouchStart={handleJoyStart}
          onTouchMove={handleJoyMove}
          onTouchEnd={handleJoyEnd}
          onTouchCancel={handleJoyEnd}
        >
          <div
            className="w-9 h-9 @3xl:w-11 @3xl:h-11 rounded-full bg-stone-200/85 border border-stone-400 shadow-lg"
            style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
          />
        </div>
      )}

      {/* Right Action Button Cluster (Stun Gun Aim/Fire when equipped + Core Mobile Buttons) */}
      <div
        className="pointer-events-auto absolute flex flex-col items-end gap-1.5"
        style={{
          right: `calc(max(0.8rem, env(safe-area-inset-right)) + ${edgePx}px)`,
          bottom: `calc(max(0.75rem, env(safe-area-inset-bottom)) + ${Math.round(edgePx * 0.5)}px)`,
          transform: `scale(${scale})`,
          transformOrigin: 'bottom right',
        }}
        onTouchStart={(e) => e.stopPropagation()}
      >
        {/* Row 0 (Contextual): Stun Gun Aim & Fire when Stun Gun is equipped */}
        {hud.stunGun.equipped && !hud.hidingSpotName && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => engineRef.current?.toggleAimStunGun()}
              className={`h-9 px-3 rounded-full border flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
                hud.stunGun.aiming
                  ? 'bg-sky-600/35 border-sky-400 text-sky-100'
                  : 'bg-stone-900/95 border-stone-600 text-stone-200'
              }`}
              title="Aim Stun Gun (Q / Right Click)"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{hud.stunGun.aiming ? 'Aimed' : 'Aim'}</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.fireStunGun()}
              className={`h-9 px-3.5 rounded-full border flex items-center gap-1 text-[11px] font-bold cursor-pointer ${
                hud.stunGun.charges > 0
                  ? 'bg-sky-500 hover:bg-sky-400 border-sky-200 text-stone-950 shadow-lg'
                  : 'bg-red-950/70 border-red-800 text-red-300'
              }`}
              title="Fire Stun Gun (V / Left Click)"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>STUN ({hud.stunGun.charges}/{hud.stunGun.maxCharges})</span>
            </button>
          </div>
        )}

        {/* Row 1: Hide Button & Context-Sensitive Interact Button */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canHideOrExit}
            onClick={() => engineRef.current?.toggleHide()}
            className={`min-w-[60px] h-10 px-2.5 rounded-full flex items-center justify-center gap-1 text-[11px] font-semibold border transition-colors ${
              hud.hidingSpotName
                ? 'bg-amber-600 text-stone-950 border-amber-300 cursor-pointer'
                : canHideOrExit
                ? 'bg-stone-900/95 text-amber-200 border-amber-500/75 cursor-pointer hover:bg-stone-800'
                : 'bg-stone-950/60 text-stone-500 border-stone-800/70 opacity-50 cursor-not-allowed'
            }`}
            aria-label={hud.hidingSpotName ? 'Exit Hiding Spot' : 'Hide'}
            title={hud.nearHideSpotName ? `Hide in ${hud.nearHideSpotName} (H)` : 'Move near bed, wardrobe, or screen to hide'}
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>{hud.hidingSpotName ? 'Exit' : 'Hide'}</span>
          </button>

          <button
            type="button"
            disabled={!canInteract}
            onClick={() => engineRef.current?.interact()}
            className={`min-w-[74px] h-10 px-3 rounded-full flex items-center justify-center gap-1.5 text-[11px] font-bold border transition-colors ${
              canInteract
                ? 'bg-amber-600 hover:bg-amber-500 text-stone-950 border-amber-300 shadow-lg cursor-pointer'
                : 'bg-stone-950/60 text-stone-500 border-stone-800/70 opacity-50 cursor-not-allowed'
            }`}
            aria-label="Interact"
            title={hud.promptText ?? 'Look at an object to interact (E)'}
          >
            <Hand className="w-4 h-4" />
            <span>
              {!canInteract
                ? 'Use'
                : hud.promptText && /climb/i.test(hud.promptText)
                ? 'Climb'
                : hud.promptText && /jump|leap/i.test(hud.promptText)
                ? 'Jump'
                : hud.promptText && /break|shatter/i.test(hud.promptText)
                ? 'Break'
                : hud.promptText && /gate|mechanism/i.test(hud.promptText)
                ? 'Gate'
                : 'Interact'}
            </span>
          </button>
        </div>

        {/* Row 2: Drop (when held), Inventory, Flashlight, Crouch, Sprint */}
        <div className="flex items-center gap-1.5">
          {hasSelectedItem && !hud.hidingSpotName && (
            <button
              type="button"
              onClick={() => engineRef.current?.dropSelectedItem()}
              className="w-10 h-10 rounded-full bg-stone-900/90 border border-stone-600/75 text-stone-200 flex items-center justify-center cursor-pointer hover:bg-stone-800"
              aria-label="Drop selected item"
              title="Drop Selected Item (G)"
            >
              <PackageMinus className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenInventory}
            className={`relative w-11 h-11 rounded-full border flex flex-col items-center justify-center transition-colors cursor-pointer ${
              inventoryOpen
                ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                : 'bg-stone-900/90 border-stone-600/75 text-stone-200 hover:bg-stone-800'
            }`}
            aria-label="Open Inventory"
            title="Inventory (Tab / I)"
          >
            <Backpack className="w-4 h-4" />
            <span className="text-[8px] font-mono-num leading-none mt-0.5">{itemCount}/6</span>
          </button>

          <button
            type="button"
            onClick={() => engineRef.current?.toggleFlashlight()}
            className={`w-11 h-11 rounded-full border flex flex-col items-center justify-center transition-colors cursor-pointer ${
              hud.flashlightOn
                ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                : 'bg-stone-900/90 border-stone-600/75 text-stone-400'
            }`}
            aria-label="Toggle Flashlight"
            title="Flashlight (F)"
          >
            <Flashlight className="w-4 h-4" />
            <span
              className={`text-[8px] font-mono-num leading-none mt-0.5 ${
                hud.battery < 20 ? 'text-red-400' : ''
              }`}
            >
              {Math.round(hud.battery)}%
            </span>
          </button>

          {!hud.hidingSpotName && (
            <button
              type="button"
              onClick={() => engineRef.current?.toggleCrouch()}
              className={`w-11 h-11 rounded-full border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                hud.crouching && !hud.canStand
                  ? 'bg-amber-900/40 border-amber-400 text-amber-200'
                  : hud.crouching
                  ? 'bg-sky-600/30 border-sky-400 text-sky-200'
                  : 'bg-stone-900/90 border-stone-600/75 text-stone-300'
              }`}
              aria-label="Toggle Crouch"
              title={
                hud.crouching && !hud.canStand
                  ? 'Blocked above — cannot stand up yet'
                  : 'Crouch (C)'
              }
            >
              <Footprints className="w-4 h-4" />
              <span className="text-[8px] leading-none mt-0.5">
                {hud.crouching ? (!hud.canStand ? 'LOW' : 'DUCK') : 'CROUCH'}
              </span>
            </button>
          )}

          {!hud.hidingSpotName && (
            <button
              type="button"
              disabled={hud.exhausted}
              onTouchStart={(e) => {
                e.stopPropagation();
                if (!hud.exhausted) engineRef.current?.setMobileRun(true);
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                engineRef.current?.setMobileRun(false);
              }}
              onTouchCancel={() => engineRef.current?.setMobileRun(false)}
              onMouseDown={() => {
                if (!hud.exhausted) engineRef.current?.setMobileRun(true);
              }}
              onMouseUp={() => engineRef.current?.setMobileRun(false)}
              onMouseLeave={() => engineRef.current?.setMobileRun(false)}
              className={`w-12 h-12 rounded-full border flex flex-col items-center justify-center text-[9px] font-semibold transition-colors ${
                hud.exhausted
                  ? 'bg-red-950/60 border-red-800/70 text-red-300 opacity-65 cursor-not-allowed'
                  : 'bg-stone-900/95 active:bg-amber-600/40 border-stone-500 text-stone-100 cursor-pointer'
              }`}
              aria-label="Hold to Sprint"
              title="Hold to Sprint (Shift)"
            >
              <Zap className={`w-4 h-4 ${hud.exhausted ? 'text-red-400' : 'text-amber-400'}`} />
              <span>{hud.exhausted ? 'TIRED' : 'SPRINT'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
