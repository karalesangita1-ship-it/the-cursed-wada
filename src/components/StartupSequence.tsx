import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Flashlight, PhoneIncoming, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { HorrorAudioEngine } from '../game/audio';
import { createEnemyMesh } from '../game/enemyMesh';
import { createMaterialLibrary } from '../game/materials';
import { createProceduralTextures } from '../game/textures';

const LOADING_HINTS = [
  'Listen carefully. She can hear you.',
  "Don't trust the darkness.",
  'Some doors should remain closed.',
  'Running makes noise.',
  'Find somewhere to hide.',
];

interface StartupSequenceProps {
  mode: 'full_startup' | 'loading_only' | 'replay_intro';
  muted: boolean;
  onToggleMute: () => void;
  onComplete: () => void;
}

type SeqStage = 'loading' | 'intro' | 'night1';

export const StartupSequence: React.FC<StartupSequenceProps> = ({
  mode,
  muted,
  onToggleMute,
  onComplete,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HorrorAudioEngine | null>(null);
  const stageRef = useRef<SeqStage>(mode === 'replay_intro' ? 'intro' : 'loading');

  const [stage, setStage] = useState<SeqStage>(stageRef.current);
  const [progress, setProgress] = useState(0);
  const [hintIdx, setHintIdx] = useState(() => Math.floor(Math.random() * LOADING_HINTS.length));
  const [subtitle, setSubtitle] = useState<string | null>(null);
  const [phoneCalling, setPhoneCalling] = useState(false);
  const [blackoutOpacity, setBlackoutOpacity] = useState(0);
  const [night1Opacity, setNight1Opacity] = useState(0);

  const completedRef = useRef(false);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted]);

  // Rotate loading hints gently
  useEffect(() => {
    if (stage !== 'loading') return;
    const id = window.setInterval(() => {
      setHintIdx((i) => (i + 1) % LOADING_HINTS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, [stage]);

  const finishSequence = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    try {
      localStorage.setItem('wada13_intro_done', 'true');
    } catch {
      // ignore
    }
    onComplete();
  };

  const triggerNight1Transition = () => {
    if (stageRef.current === 'night1') return;
    stageRef.current = 'night1';
    setStage('night1');
    setSubtitle(null);
    setPhoneCalling(false);
    setBlackoutOpacity(1);
    setNight1Opacity(1);
    try {
      localStorage.setItem('wada13_intro_done', 'true');
    } catch {
      // ignore
    }
    audioRef.current?.fadeAmbientOut(0.9);
    audioRef.current?.playNight1Sting();
    window.setTimeout(() => {
      finishSequence();
    }, 2500);
  };

  const handleSkipIntro = () => {
    audioRef.current?.init();
    triggerNight1Transition();
  };

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let destroyed = false;
    let rafId = 0;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040507);
    scene.fog = new THREE.FogExp2(0x06080b, 0.042);

    const camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      90
    );

    const audio = new HorrorAudioEngine();
    audio.setMuted(muted);
    audioRef.current = audio;

    // Warm procedural textures & materials during real chunked preloading
    const tex = createProceduralTextures(4);
    const mats = createMaterialLibrary(tex, false);

    // Build Atmospheric Wada Exterior + Road + Iron Gate + Widow Silhouette
    const disposables: { dispose: () => void }[] = [mats];
    Object.values(tex).forEach((t) => disposables.push(t));

    const addGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const addMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    const ground = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(140, 140)), mats.terrainGround);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    const road = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(5.2, 70)), mats.forestRoad);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, 24);
    scene.add(road);

    // Mansion Wada Facade at Z = -12
    const mansionGrp = new THREE.Group();
    mansionGrp.position.set(0, 0, -14);
    const facadeMat = mats.plasterWall;
    const roofMat = mats.teakDark;
    const mainBlock = new THREE.Mesh(addGeo(new THREE.BoxGeometry(22, 8.2, 10)), facadeMat);
    mainBlock.position.y = 4.1;
    const roof = new THREE.Mesh(addGeo(new THREE.ConeGeometry(16, 4.2, 4)), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 10.2;
    const porchRoof = new THREE.Mesh(addGeo(new THREE.BoxGeometry(9.6, 0.35, 3.6)), roofMat);
    porchRoof.position.set(0, 3.6, 6.4);
    [-3.6, -1.4, 1.4, 3.6].forEach((px) => {
      const col = new THREE.Mesh(addGeo(new THREE.CylinderGeometry(0.18, 0.22, 3.6, 8)), mats.teakWood);
      col.position.set(px, 1.8, 7.6);
      mansionGrp.add(col);
    });

    // Upstairs flickering window
    const winGlowMat = addMat(
      new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9 })
    );
    const upWindow = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(1.5, 2.0)), winGlowMat);
    upWindow.position.set(4.5, 5.8, 5.05);
    const winLight = new THREE.PointLight(0xffa94d, 4.2, 18, 1.6);
    winLight.position.set(4.5, 5.8, 5.8);

    // Dark windows
    const darkWinMat = addMat(new THREE.MeshBasicMaterial({ color: 0x0c0e12 }));
    [-4.5, -1.6, 1.6].forEach((wx) => {
      const w = new THREE.Mesh(addGeo(new THREE.PlaneGeometry(1.4, 1.9)), darkWinMat);
      w.position.set(wx, 5.8, 5.05);
      mansionGrp.add(w);
    });

    mansionGrp.add(mainBlock, roof, porchRoof, upWindow, winLight);
    scene.add(mansionGrp);

    // Iron Mansion Gate at Z = 0
    const pillarL = new THREE.Mesh(addGeo(new THREE.BoxGeometry(0.85, 3.4, 0.85)), mats.basementStone);
    pillarL.position.set(-2.5, 1.7, 0);
    const pillarR = pillarL.clone();
    pillarR.position.x = 2.5;
    const wallL = new THREE.Mesh(addGeo(new THREE.BoxGeometry(24, 2.4, 0.5)), mats.basementStone);
    wallL.position.set(-14.5, 1.2, 0);
    const wallR = wallL.clone();
    wallR.position.x = 14.5;
    scene.add(pillarL, pillarR, wallL, wallR);

    const gateL = new THREE.Group();
    gateL.position.set(-2.1, 0, 0);
    const gateR = new THREE.Group();
    gateR.position.set(2.1, 0, 0);
    const makeGateLeaf = (dir: 1 | -1) => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(addGeo(new THREE.BoxGeometry(2.1, 0.08, 0.08)), mats.rustedIron);
      top.position.set(dir * 1.05, 2.5, 0);
      g.add(top);
      for (let i = 0; i <= 6; i++) {
        const bar = new THREE.Mesh(addGeo(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 6)), mats.rustedIron);
        bar.position.set(dir * (0.1 + i * 0.32), 1.3, 0);
        g.add(bar);
      }
      return g;
    };
    gateL.add(makeGateLeaf(1));
    gateR.add(makeGateLeaf(-1));
    scene.add(gateL, gateR);

    // Frightening Ghost Silhouette standing behind the gate
    const widowRig = createEnemyMesh(mats);
    widowRig.root.position.set(0.5, 0, -4.5);
    scene.add(widowRig.root);

    // Trees lining the road
    const trunkGeo = addGeo(new THREE.CylinderGeometry(0.22, 0.4, 5.2, 6));
    const crownGeo = addGeo(new THREE.ConeGeometry(2.2, 5.5, 6));
    for (let z = -8; z <= 56; z += 7) {
      [-4.8, 4.8].forEach((tx, sideIdx) => {
        const tr = new THREE.Mesh(trunkGeo, mats.treeBark);
        tr.position.set(tx + (sideIdx === 0 ? -0.5 : 0.5), 2.6, z);
        const cr = new THREE.Mesh(crownGeo, mats.treeFoliage);
        cr.position.set(tr.position.x, 6.2, z);
        scene.add(tr, cr);
      });
    }

    // Simple car interior dashboard hood (for Intro Cutscene Scene 1-2)
    const carGroup = new THREE.Group();
    const hood = new THREE.Mesh(addGeo(new THREE.BoxGeometry(1.75, 0.25, 1.8)), mats.rustedIron);
    hood.position.set(0, -0.55, -1.2);
    const dash = new THREE.Mesh(addGeo(new THREE.BoxGeometry(1.7, 0.3, 0.5)), mats.teakDark);
    dash.position.set(0, -0.38, -0.55);
    const carLight = new THREE.SpotLight(0xfde68a, 5.5, 34, Math.PI / 4.2, 0.6, 1.4);
    carLight.position.set(0, -0.35, -1.4);
    const carTarget = new THREE.Object3D();
    carTarget.position.set(0, -0.6, -16);
    carGroup.add(hood, dash, carLight, carTarget);
    carLight.target = carTarget;
    carGroup.visible = false;
    scene.add(carGroup);

    // Player flashlight for Intro Cutscene Scenes 4-5
    const introFlashlight = new THREE.SpotLight(0xfff1d6, 0, 26, Math.PI / 5, 0.5, 1.4);
    const introFlashTarget = new THREE.Object3D();
    scene.add(introFlashlight, introFlashTarget);
    introFlashlight.target = introFlashTarget;

    // Ambient, moonlight & lightning
    const ambient = new THREE.AmbientLight(0x162030, 0.7);
    const lightning = new THREE.DirectionalLight(0xc7dcff, 0);
    lightning.position.set(-10, 20, 14);
    scene.add(ambient, lightning);

    // Heavy Rain Particles
    const rainCount = 520;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 34;
      rainPos[i * 3 + 1] = Math.random() * 14;
      rainPos[i * 3 + 2] = -22 + Math.random() * 82;
    }
    const rainGeo = addGeo(new THREE.BufferGeometry());
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = addMat(
      new THREE.PointsMaterial({ color: 0xa5bdd8, size: 0.08, transparent: true, opacity: 0.55 })
    );
    const rainPts = new THREE.Points(rainGeo, rainMat);
    rainPts.frustumCulled = false;
    scene.add(rainPts);

    // Drifting low mist sprites
    const fogGeo = addGeo(new THREE.PlaneGeometry(18, 4));
    const fogMat = addMat(
      new THREE.MeshBasicMaterial({ color: 0x263242, transparent: true, opacity: 0.14, depthWrite: false })
    );
    const fogPlanes: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const fp = new THREE.Mesh(fogGeo, fogMat);
      fp.position.set((i - 2.5) * 4, 1.1, -6 + i * 7);
      scene.add(fp);
      fogPlanes.push(fp);
    }

    const onResize = () => {
      if (destroyed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Real async chunked preloading pipeline (0% -> 100%)
    let loadStageComplete = mode === 'replay_intro';
    const runPreload = async () => {
      const waitFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
      const steps: { target: number; run: () => void }[] = [
        { target: 18, run: () => audio.init() },
        { target: 36, run: () => { audio.setRainExposure(1.0); } },
        { target: 58, run: () => { renderer.compile(scene, camera); } },
        { target: 76, run: () => { audio.playThunder(); } },
        { target: 92, run: () => { audio.playWhisperOrScare('whisper'); } },
        { target: 100, run: () => {} },
      ];
      let current = 0;
      for (const s of steps) {
        if (destroyed) return;
        s.run();
        while (current < s.target) {
          if (destroyed) return;
          current = Math.min(s.target, current + 3);
          setProgress(current);
          await new Promise((r) => window.setTimeout(r, 42));
          await waitFrame();
        }
      }
      loadStageComplete = true;
      if (destroyed) return;
      if (mode === 'loading_only') {
        triggerNight1Transition();
      } else if (stageRef.current === 'loading') {
        stageRef.current = 'intro';
        setStage('intro');
      }
    };

    if (!loadStageComplete) {
      void runPreload();
    } else {
      setProgress(100);
    }

    // Main render loop for both 3D Loading Backdrop & Auto Intro Cutscene
    let lastTime = performance.now();
    let elapsed = 0;
    let introTime = 0;
    let lightningTimer = 3.2;
    let lightningFlash = 0;
    let whisperTimer = 4.5;
    const introFlags = { ring: false, stall: false, flashGhost: false, torch: false, gateSlam: false };

    const tick = () => {
      if (destroyed) return;
      const now = performance.now();
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      // Update rain
      const rAttr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < rAttr.count; i++) {
        let ry = rAttr.getY(i) - dt * 16;
        if (ry < 0) ry = 13.5;
        rAttr.setY(i, ry);
      }
      rAttr.needsUpdate = true;

      // Moving fog planes
      fogPlanes.forEach((fp, idx) => {
        fp.position.x = Math.sin(elapsed * 0.25 + idx) * 6.5;
      });

      // Flickering upstairs window light
      const flicker = Math.sin(elapsed * 19) * Math.cos(elapsed * 31) > 0.62 ? 0.35 : 1.0;
      winLight.intensity = 4.2 * flicker;
      winGlowMat.opacity = 0.85 * flicker;

      // Lightning flashes
      lightningTimer -= dt;
      if (lightningTimer <= 0) {
        lightningTimer = 4.5 + Math.random() * 5.0;
        lightningFlash = 1.0;
        audio.playThunder();
      }
      lightningFlash = Math.max(0, lightningFlash - dt * 3.5);
      lightning.intensity = lightningFlash * 4.5;

      // Occasional distant ghost whisper during loading
      if (stageRef.current === 'loading') {
        whisperTimer -= dt;
        if (whisperTimer <= 0) {
          whisperTimer = 5.5;
          audio.playWhisperOrScare('whisper');
        }
        // Slow menacing camera drift looking through the gate toward The Widow & Wada
        camera.position.set(Math.sin(elapsed * 0.25) * 0.9, 1.85, 8.2 - Math.sin(elapsed * 0.12) * 0.8);
        camera.lookAt(0, 2.2, -10);
        carGroup.visible = false;
        widowRig.root.position.set(0.3, 0, -4.5);
        widowRig.updateAnimation(dt, 0, false, false, { motionless: true });
      } else if (stageRef.current === 'intro') {
        introTime += dt;
        if (introTime < 4.2) {
          // Scene 1: Driving down dark forest road
          carGroup.visible = true;
          const p = introTime / 4.2;
          const carZ = THREE.MathUtils.lerp(42, 22, p);
          carGroup.position.set(0, 1.2 + Math.sin(elapsed * 18) * 0.012, carZ);
          camera.position.set(-0.28, 1.26 + Math.sin(elapsed * 18) * 0.008, carZ + 0.15);
          camera.lookAt(0, 1.2, carZ - 14);
          setSubtitle('Midnight. Your car rolls down a flooded forest road...');
        } else if (introTime < 7.8) {
          // Scene 2: Unknown phone call + car breaks down
          carGroup.visible = true;
          if (!introFlags.ring) {
            introFlags.ring = true;
            audio.playPhoneRing();
            setPhoneCalling(true);
          }
          if (!introFlags.stall && introTime > 5.8) {
            introFlags.stall = true;
            audio.playLockedRattle();
            carLight.intensity = 1.6;
          }
          const p = (introTime - 4.2) / 3.6;
          const carZ = THREE.MathUtils.lerp(22, 14.5, p);
          carGroup.position.set(0, 1.2, carZ);
          camera.position.set(-0.28, 1.26, carZ + 0.15);
          camera.lookAt(0, 1.4, -8);
          setSubtitle('Unknown Caller: "Turn back! Never enter House No. 13..."');
        } else if (introTime < 11.4) {
          // Scene 3: Steps out, sees haunted mansion & first ghost appearance at gate
          carGroup.visible = false;
          setPhoneCalling(false);
          if (!introFlags.flashGhost) {
            introFlags.flashGhost = true;
            lightningFlash = 1.0;
            audio.playThunder();
            audio.playWidowShriek();
          }
          const p = (introTime - 7.8) / 3.6;
          camera.position.set(THREE.MathUtils.lerp(-0.4, 0, p), 1.62, THREE.MathUtils.lerp(13.5, 9.5, p));
          camera.lookAt(0.2, 2.0, -4.5);
          widowRig.root.position.set(0.35, 0, -4.2);
          widowRig.updateAnimation(dt, 0, false, false, { motionless: true });
          setSubtitle('Through the lightning, a tall pale figure watches from behind the gate.');
        } else if (introTime < 14.8) {
          // Scene 4: Picks up flashlight & approaches the open gate as Widow vanishes inside
          if (!introFlags.torch) {
            introFlags.torch = true;
            audio.playFlashlightClick();
            introFlashlight.intensity = 5.5;
          }
          const p = (introTime - 11.4) / 3.4;
          gateL.rotation.y = 0.9;
          gateR.rotation.y = -0.9;
          widowRig.root.position.set(0.35 + p * 3.5, 0, -4.2 - p * 4.5);
          widowRig.updateAnimation(dt, 1.8, false, false);
          camera.position.set(0, 1.62 + Math.sin(introTime * 7) * 0.025, THREE.MathUtils.lerp(9.5, 2.0, p));
          camera.lookAt(0, 1.5, -10);
          introFlashlight.position.copy(camera.position);
          introFlashTarget.position.set(0, 1.4, camera.position.z - 8);
          setSubtitle('With only a flashlight, you step past the iron gate toward shelter...');
        } else if (introTime < 17.4) {
          // Scene 5: Gate closes behind & player enters the cursed Wada
          const p = (introTime - 14.8) / 2.6;
          if (!introFlags.gateSlam) {
            introFlags.gateSlam = true;
            audio.playDoorCreak(false);
            audio.playLockedRattle();
          }
          gateL.rotation.y = THREE.MathUtils.lerp(0.9, 0, Math.min(1, p * 2.2));
          gateR.rotation.y = THREE.MathUtils.lerp(-0.9, 0, Math.min(1, p * 2.2));
          camera.position.set(0, 1.62 + Math.sin(introTime * 6.5) * 0.02, THREE.MathUtils.lerp(2.0, -4.8, p));
          camera.lookAt(0, 1.6, -15);
          introFlashlight.position.copy(camera.position);
          introFlashTarget.position.set(0, 1.5, camera.position.z - 8);
          setBlackoutOpacity(Math.max(0, (p - 0.65) / 0.35));
          setSubtitle('The iron gate slams shut behind you.');
        } else {
          triggerNight1Transition();
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      audio.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [mode]);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden select-none">
      {/* Live 3D WebGL Background */}
      <div ref={hostRef} className="w-full h-full" />

      {/* Top Audio Toggle + Skip Button */}
      <div className="absolute top-[max(0.85rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleMute}
          className="w-10 h-10 rounded-lg bg-black/80 border border-stone-700 text-stone-200 flex items-center justify-center hover:bg-stone-800 cursor-pointer"
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-amber-500" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {stage === 'intro' && (
          <button
            type="button"
            onClick={handleSkipIntro}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-black/85 hover:bg-stone-900 border border-amber-500/60 text-amber-200 text-xs font-semibold tracking-wider uppercase cursor-pointer shadow-lg"
          >
            <span>Skip</span>
            <SkipForward className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 1. LOADING SCREEN OVERLAY */}
      {stage === 'loading' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between px-6 py-8 @xl:px-14 @xl:py-10 bg-gradient-to-t from-black/90 via-black/25 to-black/75">
          <div className="flex flex-col items-center text-center space-y-2 mt-1">
            <img
              src="/src/assets/images/cursed_wada_icon_1797595849188.jpg"
              alt="The Cursed Wada: House No. 13"
              referrerPolicy="no-referrer"
              className="w-16 h-16 @xl:w-20 @xl:h-20 rounded-2xl object-cover border border-red-600/75 shadow-[0_0_22px_rgba(220,38,38,0.5)]"
            />
            <h1 className="font-display text-3xl @xl:text-5xl font-bold tracking-[0.18em] text-red-500 drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
              THE CURSED WADA
            </h1>
            <div className="font-display text-lg @xl:text-2xl tracking-[0.35em] text-stone-200 font-semibold">
              HOUSE NO. 13
            </div>
          </div>

          <div className="max-w-lg w-full mx-auto space-y-3">
            <div className="flex items-center justify-between text-xs text-stone-300">
              <div className="flex items-center gap-2">
                <Flashlight className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '4s' }} />
                <span className="tracking-wider uppercase text-[11px] text-amber-200/90">
                  Entering the Estate
                </span>
              </div>
              <span className="font-mono-num font-bold text-amber-300">{progress}%</span>
            </div>

            <div className="h-2 w-full bg-stone-900/90 border border-stone-700/80 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-700 via-amber-500 to-amber-300 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="text-center text-xs @xl:text-sm text-stone-300 italic min-h-[20px]">
              "{LOADING_HINTS[hintIdx]}"
            </p>

            <p className="text-center text-[11px] tracking-[0.22em] uppercase text-stone-500 pt-2">
              Something is waiting for you...
            </p>
          </div>
        </div>
      )}

      {/* 2. INTRO CUTSCENE SUBTITLES & PHONE OVERLAY */}
      {stage === 'intro' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-6">
          {phoneCalling ? (
            <div className="mt-4 mx-auto flex items-center gap-2.5 bg-red-950/90 border border-red-500/70 rounded-xl px-4 py-2 text-xs text-red-100 shadow-2xl">
              <PhoneIncoming className="w-4 h-4 text-red-300 animate-pulse" />
              <span className="font-semibold tracking-wider">UNKNOWN CALLER</span>
            </div>
          ) : (
            <div />
          )}

          {subtitle && (
            <div className="max-w-xl mx-auto mb-4 px-5 py-2.5 rounded-lg bg-black/85 border border-stone-700/70 text-xs @xl:text-sm text-stone-100 text-center shadow-2xl">
              {subtitle}
            </div>
          )}
        </div>
      )}

      {/* 3. BLACKOUT & NIGHT 1 TITLE CARD */}
      <div
        className="pointer-events-none absolute inset-0 z-40 bg-black flex flex-col items-center justify-center transition-opacity duration-700"
        style={{ opacity: Math.max(blackoutOpacity, night1Opacity) }}
      >
        {stage === 'night1' && (
          <div className="text-center space-y-2 animate-pulse">
            <div className="font-display text-4xl @xl:text-6xl font-bold tracking-[0.35em] text-stone-100">
              NIGHT 1
            </div>
            <div className="text-xs @xl:text-sm tracking-[0.22em] uppercase text-red-400/90">
              Quiet Haunting — Survive and Escape
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
