export type Difficulty = 'easy' | 'normal' | 'hard' | 'nightmare';
export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type ItemId =
  | 'storage_key'
  | 'basement_key'
  | 'main_gate_key'
  | 'courtyard_key'
  | 'temple_key'
  | 'well_handle'
  | 'well_secret_key'
  | 'garage_key'
  | 'motorcycle_key'
  | 'petrol_can'
  | 'repair_kit'
  | 'stun_gun'
  | 'stun_battery'
  | 'fuse_1'
  | 'fuse_2'
  | 'fuse_3'
  | 'crowbar'
  | 'bolt_cutters'
  | 'ritual_talisman'
  | 'battery'
  | 'generator_part'
  | 'valve_wheel'
  | 'hospital_key'
  | 'car_battery'
  | 'car_key'
  | 'boat_key'
  | 'gate_gear'
  | 'gate_chain'
  | 'gate_bolt_pin'
  | 'gate_crank'
  | 'chicken_piece';

export type WeatherState = 'calm_drizzle' | 'heavy_monsoon' | 'dense_fog' | 'thunder_squall';

export type EvidenceKind =
  | 'diary'
  | 'photograph'
  | 'newspaper'
  | 'medical_record'
  | 'audio_tape';

export interface EvidenceItemDef {
  id: string;
  kind: EvidenceKind;
  title: string;
  subtitle: string;
  location: string;
  body: string;
  audioToneSeed?: number;
}

export interface ItemDef {
  id: ItemId;
  name: string;
  description: string;
  icon:
    | 'key'
    | 'fuse'
    | 'crowbar'
    | 'cutters'
    | 'talisman'
    | 'battery'
    | 'handle'
    | 'petrol'
    | 'toolkit'
    | 'stun_gun'
    | 'meat';
  color: string;
}

export const ITEM_CATALOG: Record<ItemId, ItemDef> = {
  storage_key: {
    id: 'storage_key',
    name: 'Rusty Storage Key',
    description: 'Opens the ground-floor Kothar (Storage Room).',
    icon: 'key',
    color: '#d97706',
  },
  basement_key: {
    id: 'basement_key',
    name: 'Iron Basement Key',
    description: 'Unlocks the stairwell descending to the cellar.',
    icon: 'key',
    color: '#94a3b8',
  },
  main_gate_key: {
    id: 'main_gate_key',
    name: 'Brass Haveli Key',
    description: 'Unlocks the brass padlock on the Outer Estate Gate.',
    icon: 'key',
    color: '#fbbf24',
  },
  courtyard_key: {
    id: 'courtyard_key',
    name: 'Courtyard Iron Key',
    description: 'Unlocks the heavy Foyer Courtyard Door leading outside.',
    icon: 'key',
    color: '#e2e8f0',
  },
  temple_key: {
    id: 'temple_key',
    name: 'Temple Sanctum Key',
    description: 'Found behind the temple idol. Unlocks the locked garage drawer.',
    icon: 'key',
    color: '#f59e0b',
  },
  well_handle: {
    id: 'well_handle',
    name: 'Well Pulley Handle',
    description: 'Forged iron winch crank used to repair the Old Stone Well.',
    icon: 'handle',
    color: '#cbd5e1',
  },
  well_secret_key: {
    id: 'well_secret_key',
    name: 'Well Seal Key',
    description: 'Retrieved from the well bucket. Unlocks the Outer Forest Gate & Well Escape.',
    icon: 'key',
    color: '#38bdf8',
  },
  garage_key: {
    id: 'garage_key',
    name: 'Broken Garage Key',
    description: 'Unlocks the rusted padlock on the Broken Garage.',
    icon: 'key',
    color: '#fb923c',
  },
  motorcycle_key: {
    id: 'motorcycle_key',
    name: 'Motorcycle Ignition Key',
    description: 'Starts the abandoned motorcycle parked inside the garage.',
    icon: 'key',
    color: '#facc15',
  },
  petrol_can: {
    id: 'petrol_can',
    name: 'Petrol Can',
    description: 'Multi-purpose fuel jerrycan for the Motorcycle, Backup Generator, Car, or Boat.',
    icon: 'petrol',
    color: '#dc2626',
  },
  repair_kit: {
    id: 'repair_kit',
    name: 'Mechanic Repair Kit',
    description: 'Heavy wrenches & spark plugs to repair the Motorcycle or Escape Car.',
    icon: 'toolkit',
    color: '#60a5fa',
  },
  stun_gun: {
    id: 'stun_gun',
    name: 'High-Voltage Stun Gun',
    description: 'Non-lethal arc weapon. Temporarily paralyzes The Widow without killing her.',
    icon: 'stun_gun',
    color: '#38bdf8',
  },
  chicken_piece: {
    id: 'chicken_piece',
    name: 'Raw Chicken Piece',
    description: 'Fresh meat from the Wada Kitchen. Toss into the Old Stone Well to feed and distract the Alligator.',
    icon: 'meat',
    color: '#fb7185',
  },
  stun_battery: {
    id: 'stun_battery',
    name: 'Stun Power Cell',
    description: 'Select and use to reload +2 charges into the Stun Gun.',
    icon: 'battery',
    color: '#06b6d4',
  },
  fuse_1: {
    id: 'fuse_1',
    name: 'Electrical Fuse A',
    description: 'Red cartridge fuse for the Main Electrical Panel.',
    icon: 'fuse',
    color: '#ef4444',
  },
  fuse_2: {
    id: 'fuse_2',
    name: 'Electrical Fuse B',
    description: 'Blue cartridge fuse for the Main Electrical Panel.',
    icon: 'fuse',
    color: '#38bdf8',
  },
  fuse_3: {
    id: 'fuse_3',
    name: 'Electrical Fuse C',
    description: 'Amber cartridge fuse for the Main Electrical Panel.',
    icon: 'fuse',
    color: '#f59e0b',
  },
  crowbar: {
    id: 'crowbar',
    name: 'Forged Crowbar',
    description: 'Pries open nailed planks blocking the Attic stairwell and sealed hatches.',
    icon: 'crowbar',
    color: '#a1a1aa',
  },
  bolt_cutters: {
    id: 'bolt_cutters',
    name: 'Heavy Bolt Cutters',
    description: 'Cuts rusted chains on the Underground Sewer Grate and Tunnel Hatch.',
    icon: 'cutters',
    color: '#f97316',
  },
  ritual_talisman: {
    id: 'ritual_talisman',
    name: 'Copper Yantra Seal',
    description: 'Breaks the cursed ward on the Outer Gate or purges the Altar.',
    icon: 'talisman',
    color: '#eab308',
  },
  battery: {
    id: 'battery',
    name: 'Dry Cell Battery',
    description: 'Select and use to restore +55% charge to your flashlight.',
    icon: 'battery',
    color: '#22c55e',
  },
  generator_part: {
    id: 'generator_part',
    name: 'Alternator Coil & Belt',
    description: 'Replacement ignition coil needed to repair the Exterior Backup Generator.',
    icon: 'handle',
    color: '#f59e0b',
  },
  valve_wheel: {
    id: 'valve_wheel',
    name: 'Cast-Iron Valve Wheel',
    description: 'Fits the missing Basement Drainage Pipe manifold to pump out the floodwater.',
    icon: 'handle',
    color: '#38bdf8',
  },
  hospital_key: {
    id: 'hospital_key',
    name: 'Quarantine Ward Key',
    description: 'Biohazard steel key unlocking the Secret Underground Hospital wing.',
    icon: 'key',
    color: '#f43f5e',
  },
  car_battery: {
    id: 'car_battery',
    name: '12V Heavy Car Battery',
    description: 'Restores ignition power to the abandoned Estate Sedan.',
    icon: 'battery',
    color: '#34d399',
  },
  car_key: {
    id: 'car_key',
    name: 'Estate Sedan Car Key',
    description: 'Starts the abandoned car parked near the Village Crossroads.',
    icon: 'key',
    color: '#eab308',
  },
  boat_key: {
    id: 'boat_key',
    name: 'Canal Boat Brass Key',
    description: 'Unlocks and starts the subterranean river skiff docked beneath the Wada.',
    icon: 'key',
    color: '#2dd4bf',
  },
  gate_gear: {
    id: 'gate_gear',
    name: 'Gate Drive Gear',
    description: 'Toothed cast-iron bevel gear for the Main Compound Gate lockbox.',
    icon: 'handle',
    color: '#94a3b8',
  },
  gate_chain: {
    id: 'gate_chain',
    name: 'Heavy Drive Chain',
    description: 'Links the bevel gear to the Main Gate winch sprocket.',
    icon: 'crowbar',
    color: '#cbd5e1',
  },
  gate_bolt_pin: {
    id: 'gate_bolt_pin',
    name: 'Locking Bolt Shear Pin',
    description: 'Couples the release lever to the three heavy iron gate bolts.',
    icon: 'handle',
    color: '#f59e0b',
  },
  gate_crank: {
    id: 'gate_crank',
    name: 'Iron Gate Crank Handle',
    description: 'Forged hand crank from inside the Wada. Turns the repaired Main Gate winch.',
    icon: 'handle',
    color: '#fbbf24',
  },
};

export interface DifficultyConfig {
  label: string;
  description: string;
  enemyWalkSpeed: number;
  enemyChaseSpeed: number;
  hearingMultiplier: number;
  visionRange: number;
  visionFovDeg: number;
  searchDuration: number;
  hideCheckChance: number;
  batteryDrainRate: number;
  maxLives: number;
  nightDurationSec: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    label: 'Easy',
    description: 'Slower stalker, forgiving stealth, 5 nights (2m 30s each).',
    enemyWalkSpeed: 1.85,
    enemyChaseSpeed: 3.35,
    hearingMultiplier: 0.72,
    visionRange: 10.5,
    visionFovDeg: 78,
    searchDuration: 6,
    hideCheckChance: 0.15,
    batteryDrainRate: 0.38,
    maxLives: 5,
    nightDurationSec: 150,
  },
  normal: {
    label: 'Normal',
    description: 'Balanced suspense, keen hearing, 5 nights (2m each).',
    enemyWalkSpeed: 2.2,
    enemyChaseSpeed: 4.1,
    hearingMultiplier: 1.0,
    visionRange: 13.5,
    visionFovDeg: 92,
    searchDuration: 9,
    hideCheckChance: 0.38,
    batteryDrainRate: 0.55,
    maxLives: 5,
    nightDurationSec: 120,
  },
  hard: {
    label: 'Hard',
    description: 'Relentless hunter, checks hiding spots, 5 fast nights.',
    enemyWalkSpeed: 2.55,
    enemyChaseSpeed: 4.65,
    hearingMultiplier: 1.32,
    visionRange: 16.5,
    visionFovDeg: 105,
    searchDuration: 12,
    hideCheckChance: 0.65,
    batteryDrainRate: 0.75,
    maxLives: 5,
    nightDurationSec: 105,
  },
  nightmare: {
    label: 'Nightmare',
    description: 'Hyper-alert predator, heavy battery drain, 5 brief nights.',
    enemyWalkSpeed: 2.9,
    enemyChaseSpeed: 5.15,
    hearingMultiplier: 1.65,
    visionRange: 19.5,
    visionFovDeg: 118,
    searchDuration: 15,
    hideCheckChance: 0.85,
    batteryDrainRate: 1.05,
    maxLives: 5,
    nightDurationSec: 90,
  },
};

export interface NightModifiers {
  night: number;
  label: string;
  walkSpeedMul: number;
  chaseSpeedMul: number;
  hearingMul: number;
  searchAggressionMul: number;
  hideCheckBonus: number;
}

export const NIGHT_PROGRESSION: NightModifiers[] = [
  { night: 1, label: 'Night 1 — Quiet Haunting', walkSpeedMul: 0.9, chaseSpeedMul: 0.92, hearingMul: 0.88, searchAggressionMul: 0.8, hideCheckBonus: -0.08 },
  { night: 2, label: 'Night 2 — Keen Ears', walkSpeedMul: 0.98, chaseSpeedMul: 0.98, hearingMul: 1.18, searchAggressionMul: 0.95, hideCheckBonus: 0.0 },
  { night: 3, label: 'Night 3 — Restless Search', walkSpeedMul: 1.04, chaseSpeedMul: 1.04, hearingMul: 1.25, searchAggressionMul: 1.22, hideCheckBonus: 0.12 },
  { night: 4, label: 'Night 4 — Relentless Pursuit', walkSpeedMul: 1.1, chaseSpeedMul: 1.14, hearingMul: 1.35, searchAggressionMul: 1.35, hideCheckBonus: 0.2 },
  { night: 5, label: 'Night 5 — The Final Hunt', walkSpeedMul: 1.18, chaseSpeedMul: 1.22, hearingMul: 1.5, searchAggressionMul: 1.5, hideCheckBonus: 0.28 },
];

export interface GraphicsConfig {
  label: string;
  pixelRatioCap: number;
  shadows: boolean;
  shadowMapSize: number;
  dustCount: number;
  rainCount: number;
  anisotropyCap: number;
  enableExtraCritters: boolean;
}

export const GRAPHICS_CONFIGS: Record<GraphicsQuality, GraphicsConfig> = {
  low: {
    label: 'Low',
    pixelRatioCap: 1.0,
    shadows: false,
    shadowMapSize: 512,
    dustCount: 90,
    rainCount: 160,
    anisotropyCap: 2,
    enableExtraCritters: false,
  },
  medium: {
    label: 'Medium',
    pixelRatioCap: 1.35,
    shadows: true,
    shadowMapSize: 1024,
    dustCount: 200,
    rainCount: 360,
    anisotropyCap: 4,
    enableExtraCritters: true,
  },
  high: {
    label: 'High',
    pixelRatioCap: 1.75,
    shadows: true,
    shadowMapSize: 2048,
    dustCount: 360,
    rainCount: 620,
    anisotropyCap: 8,
    enableExtraCritters: true,
  },
  ultra: {
    label: 'Ultra',
    pixelRatioCap: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    dustCount: 540,
    rainCount: 950,
    anisotropyCap: 16,
    enableExtraCritters: true,
  },
};

export type EnemyState = 'patrol' | 'investigate' | 'search' | 'chase' | 'stunned';

export interface ActivePuzzle {
  type: 'fusebox' | 'safe' | 'note' | 'telephone' | 'drainage' | 'generator' | 'gate_mechanism';
  title: string;
  subtitle?: string;
  body?: string;
  photoDataUrl?: string;
}

export interface GateMechanismHudState {
  gearInstalled: boolean;
  chainInstalled: boolean;
  pinInstalled: boolean;
  crankAttached: boolean;
  leverPulled: boolean;
  crankTurns: number;
  maxCrankTurns: number;
  boltsRetracted: number;
  gateOpen: boolean;
  keyPadlockOpen: boolean;
}

export interface MissionStep {
  id: string;
  label: string;
  completed: boolean;
}

export interface MissionView {
  id: string;
  number: number;
  title: string;
  completed: boolean;
  steps: MissionStep[];
}

export interface MissionProgressSnapshot {
  currentMissionIndex: number;
  missions: MissionView[];
  activeSummary: string;
  completedMissionIds: string[];
}

export interface HudButtonSettings {
  buttonScale: number;
  edgeOffset: number;
}

export interface StunGunHudState {
  owned: boolean;
  equipped: boolean;
  aiming: boolean;
  charges: number;
  maxCharges: number;
  cooldownPct: number;
}

export interface MotorcycleHudState {
  mounted: boolean;
  repaired: boolean;
  fueled: boolean;
  fuelPct: number;
  engineOn: boolean;
  headlightOn: boolean;
  speedKmh: number;
  gateOpen: boolean;
}

export interface CarHudState {
  mounted: boolean;
  repaired: boolean;
  batteryInstalled: boolean;
  fueled: boolean;
  fuelPct: number;
  engineOn: boolean;
  headlightOn: boolean;
  speedKmh: number;
}

export interface BoatHudState {
  boarded: boolean;
  basementDrained: boolean;
  fueled: boolean;
  unlocked: boolean;
}

export interface GeneratorHudState {
  repaired: boolean;
  fueled: boolean;
  running: boolean;
}

export interface BasementDrainHudState {
  flooded: boolean;
  waterLevelPct: number;
  valveWheelAttached: boolean;
  valvesAligned: [boolean, boolean, boolean];
  pumpRunning: boolean;
}

export interface CctvHudState {
  active: boolean;
  powerOnline: boolean;
  cameraIndex: number;
  cameraName: string;
  cameraCount: number;
  widowSpottedOnCam: boolean;
}

export interface WellHudState {
  handleAttached: boolean;
  repaired: boolean;
  bucketRaised: boolean;
  keyCollected: boolean;
  alligatorFed: boolean;
}

export type EscapeRouteId =
  | 'motorcycle'
  | 'car_escape'
  | 'boat_escape'
  | 'underground_tunnel'
  | 'well_escape'
  | 'main_gate'
  | 'ritual_banish'
  | 'secret_true_ending';

export interface HudSnapshot {
  phase:
    | 'playing'
    | 'caught'
    | 'death_cutscene'
    | 'escape_cutscene'
    | 'epilogue_cutscene'
    | 'gameover'
    | 'escaped';
  gameoverReason?: 'night5_expired' | 'caught_out';
  cutsceneStage?: 1 | 2 | 3 | 4;
  cutsceneDarkness?: number;
  epilogueStage?: 1 | 2 | 3 | 4 | 5;
  epilogueDarkness?: number;
  epilogueCaption?: string;
  epilogueShowMessage?: boolean;
  escapeRoute?: EscapeRouteId;
  stamina: number;
  exhausted: boolean;
  battery: number;
  flashlightOn: boolean;
  crouching: boolean;
  canStand: boolean;
  injured: boolean;
  wadingInWater?: boolean;
  weatherLabel?: string;
  hidingSpotName: string | null;
  nearHideSpotName: string | null;
  hideInspectingWarning?: boolean;
  promptText: string | null;
  promptKind: string | null;
  noiseLevel: number;
  enemyDanger: number;
  enemyState: EnemyState;
  enemyStunRemaining: number;
  nightNumber: number;
  nightLabel: string;
  inventory: (ItemId | null)[];
  selectedSlot: number;
  livesRemaining: number;
  maxLives: number;
  nightTimeRemaining: number;
  elapsedSeconds: number;
  currentRoom: string;
  objectiveText: string;
  missionState: MissionProgressSnapshot;
  powerRestored: boolean;
  generatorState: GeneratorHudState;
  basementDrain: BasementDrainHudState;
  cctv: CctvHudState;
  phoneRinging: boolean;
  phoneCallsAnswered: number;
  bookshelfOpen: boolean;
  discoveredClues: string[];
  collectedEvidence: string[];
  collectedKeys: ItemId[];
  stunGun: StunGunHudState;
  motorcycle: MotorcycleHudState;
  car: CarHudState;
  boat: BoatHudState;
  wellState: WellHudState;
  gateMechanism: GateMechanismHudState;
  activeToast: string | null;
  activePuzzle: ActivePuzzle | null;
  fuseStates: { fuse1: boolean; fuse2: boolean; fuse3: boolean; switches: [boolean, boolean, boolean] };
  safeCode: [number, number, number];
}

export interface SaveGameData {
  version: number;
  difficulty: Difficulty;
  graphics: GraphicsQuality;
  playerPos: [number, number, number];
  playerYaw: number;
  livesRemaining: number;
  nightTimeRemaining?: number;
  battery: number;
  elapsedSeconds: number;
  inventory: (ItemId | null)[];
  selectedSlot: number;
  unlockedDoorIds: string[];
  openedDrawerIds: string[];
  collectedWorldItems: string[];
  droppedItems: { id: ItemId; pos: [number, number, number] }[];
  movedProps: { id: string; pos: [number, number, number] }[];
  powerRestored: boolean;
  fuse1Inserted: boolean;
  fuse2Inserted: boolean;
  fuse3Inserted?: boolean;
  safeUnlocked: boolean;
  secretPassageOpen: boolean;
  bookshelfOpen?: boolean;
  visitedBasement?: boolean;
  visitedCourtyard?: boolean;
  visitedVillage?: boolean;
  visitedHospital?: boolean;
  mainGateLocks: { padlock: boolean; talisman: boolean; power: boolean };
  discoveredClues: string[];
  collectedEvidence?: string[];
  completedMissionIds?: string[];
  stunGunOwned?: boolean;
  stunGunCharges?: number;
  wellState?: WellHudState;
  generatorState?: GeneratorHudState;
  basementDrain?: BasementDrainHudState;
  phoneCallsAnswered?: number;
  motorcycleState?: {
    repaired: boolean;
    fueled: boolean;
    fuelPct: number;
    engineOn: boolean;
    headlightOn: boolean;
    pos: [number, number, number];
    yaw: number;
    outerGateOpen: boolean;
  };
  carState?: {
    repaired: boolean;
    batteryInstalled: boolean;
    fueled: boolean;
    fuelPct: number;
    headlightOn: boolean;
    pos: [number, number, number];
    yaw: number;
  };
  boatState?: {
    unlocked: boolean;
    fueled: boolean;
  };
  openedContainers?: string[];
  openedWindowStates?: { id: string; shutterOpen: boolean; glassBroken: boolean; grillOpen: boolean }[];
  gateMechanismState?: {
    gearInstalled: boolean;
    chainInstalled: boolean;
    pinInstalled: boolean;
    crankAttached: boolean;
    leverPulled: boolean;
    crankTurns: number;
    keyPadlockOpen: boolean;
  };
  savedAt: number;
  layoutSeed?: number;
  targetSafeCode?: [number, number, number];
  roomSwitches?: Record<string, boolean>;
}

export interface BestRunStats {
  bestTimeSeconds: number | null;
  escapes: number;
  deaths?: number;
  lastOutcome?: 'escaped' | 'night5_died';
}
