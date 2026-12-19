export interface WallBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  material: 'plaster' | 'teak' | 'stone' | 'bath' | 'iron';
  castShadow?: boolean;
  /** Optional ID if this wall is removable/movable (e.g. secret passage) */
  dynamicId?: string;
}

export interface FloorSlab {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  material: 'tile' | 'wood' | 'stone' | 'bath';
}

export interface StairRamp {
  id: string;
  axis: 'x' | 'z';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  startCoord: number;
  endCoord: number;
  startY: number;
  endY: number;
  steps: number;
  material: 'teak' | 'stone';
}

export interface RoomZone {
  id: string;
  name: string;
  floor: 'basement' | 'ground' | 'first' | 'attic' | 'outdoor';
  surface: 'wood' | 'stone' | 'tile' | 'dirt' | 'grass';
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface WaypointNode {
  id: string;
  x: number;
  y: number;
  z: number;
  neighbors: string[];
  /** Optional door ID blocking this edge/node if locked */
  doorId?: string;
  /** Optional climbable ground window ID gating traversal */
  windowId?: string;
}

export const WALL_BOXES: WallBox[] = [
  // ======================== GROUND FLOOR (Y: 0 .. 3.6) ========================
  // Outer West Perimeter split around Bath Window (Z in [-2.25, -0.75]) and Living Window (Z in [8.85, 10.35])
  { minX: -12.15, maxX: -11.85, minY: 0, maxY: 3.6, minZ: -12.15, maxZ: -2.25, material: 'plaster' },
  { minX: -12.15, maxX: -11.85, minY: 0, maxY: 0.85, minZ: -2.25, maxZ: -0.75, material: 'plaster' }, // Bath sill
  { minX: -12.15, maxX: -11.85, minY: 2.25, maxY: 3.6, minZ: -2.25, maxZ: -0.75, material: 'plaster' }, // Bath lintel
  { minX: -12.15, maxX: -11.85, minY: 0, maxY: 3.6, minZ: -0.75, maxZ: 8.85, material: 'plaster' },
  { minX: -12.15, maxX: -11.85, minY: 0, maxY: 0.85, minZ: 8.85, maxZ: 10.35, material: 'plaster' }, // Living sill
  { minX: -12.15, maxX: -11.85, minY: 2.25, maxY: 3.6, minZ: 8.85, maxZ: 10.35, material: 'plaster' }, // Living lintel
  { minX: -12.15, maxX: -11.85, minY: 0, maxY: 3.6, minZ: 10.35, maxZ: 12.15, material: 'plaster' },
  // East Perimeter split around Secret Study Vault doorway (Z in [-9.4, -7.2]) & Kitchen Window (Z in [9.05, 10.55])
  { minX: 11.85, maxX: 12.15, minY: 0, maxY: 3.6, minZ: -12.15, maxZ: -9.4, material: 'plaster' },
  { minX: 11.85, maxX: 12.15, minY: 2.75, maxY: 3.6, minZ: -9.4, maxZ: -7.2, material: 'teak' },
  { minX: 11.85, maxX: 12.15, minY: 0, maxY: 3.6, minZ: -7.2, maxZ: 9.05, material: 'plaster' },
  { minX: 11.85, maxX: 12.15, minY: 0, maxY: 0.85, minZ: 9.05, maxZ: 10.55, material: 'plaster' }, // Kitchen sill
  { minX: 11.85, maxX: 12.15, minY: 2.25, maxY: 3.6, minZ: 9.05, maxZ: 10.55, material: 'plaster' }, // Kitchen lintel
  { minX: 11.85, maxX: 12.15, minY: 0, maxY: 3.6, minZ: 10.55, maxZ: 12.15, material: 'plaster' },
  // Secret Study Archive Vault Enclosure (X: 12.0 .. 16.2, Z: -11.8 .. -5.2)
  { minX: 16.05, maxX: 16.35, minY: 0, maxY: 3.6, minZ: -11.8, maxZ: -5.2, material: 'stone' },
  { minX: 12.0, maxX: 16.2, minY: 0, maxY: 3.6, minZ: -11.95, maxZ: -11.65, material: 'stone' },
  { minX: 12.0, maxX: 16.2, minY: 0, maxY: 3.6, minZ: -5.35, maxZ: -5.05, material: 'stone' },
  // North outer wall split around Backside Window (X in [4.05, 5.55])
  { minX: -12.0, maxX: 4.05, minY: 0, maxY: 3.6, minZ: -12.15, maxZ: -11.85, material: 'plaster' },
  { minX: 4.05, maxX: 5.55, minY: 0, maxY: 0.85, minZ: -12.15, maxZ: -11.85, material: 'plaster' }, // Backyard sill
  { minX: 4.05, maxX: 5.55, minY: 2.25, maxY: 3.6, minZ: -12.15, maxZ: -11.85, material: 'plaster' }, // Backyard lintel
  { minX: 5.55, maxX: 12.0, minY: 0, maxY: 3.6, minZ: -12.15, maxZ: -11.85, material: 'plaster' },
  // South outer wall with Main Gate opening at X in [-1.2, 1.2]
  { minX: -12.0, maxX: -1.2, minY: 0, maxY: 3.6, minZ: 11.85, maxZ: 12.15, material: 'plaster' },
  { minX: 1.2, maxX: 12.0, minY: 0, maxY: 3.6, minZ: 11.85, maxZ: 12.15, material: 'plaster' },
  { minX: -1.2, maxX: 1.2, minY: 2.75, maxY: 3.6, minZ: 11.85, maxZ: 12.15, material: 'teak' }, // Gate lintel

  // West Corridor Spine Wall (X = -2.8)
  { minX: -2.95, maxX: -2.65, minY: 0, maxY: 3.6, minZ: 7.3, maxZ: 12.0, material: 'plaster' },
  { minX: -2.95, maxX: -2.65, minY: 2.6, maxY: 3.6, minZ: 5.7, maxZ: 7.3, material: 'teak' }, // Living door lintel
  { minX: -2.95, maxX: -2.65, minY: 0, maxY: 3.6, minZ: -0.7, maxZ: 5.7, material: 'plaster' },
  { minX: -2.95, maxX: -2.65, minY: 2.6, maxY: 3.6, minZ: -2.3, maxZ: -0.7, material: 'teak' }, // Bath door lintel
  { minX: -2.95, maxX: -2.65, minY: 0, maxY: 3.6, minZ: -7.2, maxZ: -2.3, material: 'plaster' },
  { minX: -2.95, maxX: -2.65, minY: 2.6, maxY: 3.6, minZ: -8.8, maxZ: -7.2, material: 'teak' }, // Basement door lintel
  { minX: -2.95, maxX: -2.65, minY: 0, maxY: 3.6, minZ: -12.0, maxZ: -8.8, material: 'plaster' },

  // East Corridor Spine Wall (X = +2.8)
  { minX: 2.65, maxX: 2.95, minY: 0, maxY: 3.6, minZ: 7.3, maxZ: 12.0, material: 'plaster' },
  { minX: 2.65, maxX: 2.95, minY: 2.6, maxY: 3.6, minZ: 5.7, maxZ: 7.3, material: 'teak' }, // Kitchen door lintel
  { minX: 2.65, maxX: 2.95, minY: 0, maxY: 3.6, minZ: -0.7, maxZ: 5.7, material: 'plaster' },
  { minX: 2.65, maxX: 2.95, minY: 2.6, maxY: 3.6, minZ: -2.3, maxZ: -0.7, material: 'teak' }, // Storage door lintel
  { minX: 2.65, maxX: 2.95, minY: 0, maxY: 3.6, minZ: -7.2, maxZ: -2.3, material: 'plaster' },
  { minX: 2.65, maxX: 2.95, minY: 2.6, maxY: 3.6, minZ: -8.8, maxZ: -7.2, material: 'teak' }, // Study arch lintel
  { minX: 2.65, maxX: 2.95, minY: 0, maxY: 3.6, minZ: -12.0, maxZ: -8.8, material: 'plaster' },

  // Wing Dividers (Ground Floor)
  { minX: -12.0, maxX: -2.8, minY: 0, maxY: 3.6, minZ: 1.85, maxZ: 2.15, material: 'plaster' },  // Living / Bath
  { minX: -12.0, maxX: -2.8, minY: 0, maxY: 3.6, minZ: -5.15, maxZ: -4.85, material: 'plaster' }, // Bath / Basement vestibule
  { minX: 2.8, maxX: 12.0, minY: 0, maxY: 3.6, minZ: 1.85, maxZ: 2.15, material: 'plaster' },   // Kitchen / Storage
  { minX: 2.8, maxX: 12.0, minY: 0, maxY: 3.6, minZ: -5.15, maxZ: -4.85, material: 'plaster' },  // Storage / Study

  // ======================== FIRST FLOOR (Y: 4.0 .. 7.6) ========================
  // West Perimeter split around Master Bedroom Window (Z in [8.05, 9.55])
  { minX: -12.15, maxX: -11.85, minY: 4.0, maxY: 7.6, minZ: -12.15, maxZ: 8.05, material: 'plaster' },
  { minX: -12.15, maxX: -11.85, minY: 4.0, maxY: 4.85, minZ: 8.05, maxZ: 9.55, material: 'plaster' },
  { minX: -12.15, maxX: -11.85, minY: 6.25, maxY: 7.6, minZ: 8.05, maxZ: 9.55, material: 'plaster' },
  { minX: -12.15, maxX: -11.85, minY: 4.0, maxY: 7.6, minZ: 9.55, maxZ: 12.15, material: 'plaster' },
  // East Perimeter split around Guest Bedroom East Window (Z in [8.05, 9.55])
  { minX: 11.85, maxX: 12.15, minY: 4.0, maxY: 7.6, minZ: -12.15, maxZ: 8.05, material: 'plaster' },
  { minX: 11.85, maxX: 12.15, minY: 4.0, maxY: 4.85, minZ: 8.05, maxZ: 9.55, material: 'plaster' },
  { minX: 11.85, maxX: 12.15, minY: 6.25, maxY: 7.6, minZ: 8.05, maxZ: 9.55, material: 'plaster' },
  { minX: 11.85, maxX: 12.15, minY: 4.0, maxY: 7.6, minZ: 9.55, maxZ: 12.15, material: 'plaster' },
  { minX: -12.0, maxX: 12.0, minY: 4.0, maxY: 7.6, minZ: -12.15, maxZ: -11.85, material: 'plaster' },
  // South Perimeter split around Balcony Door (X in [-1.1, 1.1]) and Guest South Window (X in [7.65, 9.15])
  { minX: -12.0, maxX: -1.1, minY: 4.0, maxY: 7.6, minZ: 11.85, maxZ: 12.15, material: 'plaster' },
  { minX: -1.1, maxX: 1.1, minY: 6.6, maxY: 7.6, minZ: 11.85, maxZ: 12.15, material: 'teak' }, // Balcony doorway lintel
  { minX: 1.1, maxX: 7.65, minY: 4.0, maxY: 7.6, minZ: 11.85, maxZ: 12.15, material: 'plaster' },
  { minX: 7.65, maxX: 9.15, minY: 4.0, maxY: 4.85, minZ: 11.85, maxZ: 12.15, material: 'plaster' },
  { minX: 7.65, maxX: 9.15, minY: 6.25, maxY: 7.6, minZ: 11.85, maxZ: 12.15, material: 'plaster' },
  { minX: 9.15, maxX: 12.0, minY: 4.0, maxY: 7.6, minZ: 11.85, maxZ: 12.15, material: 'plaster' },

  // West Upper Spine Wall (X = -2.8)
  { minX: -2.95, maxX: -2.65, minY: 4.0, maxY: 7.6, minZ: 7.3, maxZ: 12.0, material: 'plaster' },
  { minX: -2.95, maxX: -2.65, minY: 6.6, maxY: 7.6, minZ: 5.7, maxZ: 7.3, material: 'teak' }, // Master bed lintel
  { minX: -2.95, maxX: -2.65, minY: 4.0, maxY: 7.6, minZ: -0.7, maxZ: 5.7, material: 'plaster' },
  { minX: -2.95, maxX: -2.65, minY: 6.6, maxY: 7.6, minZ: -2.3, maxZ: -0.7, material: 'teak' }, // Upper bath lintel
  { minX: -2.95, maxX: -2.65, minY: 4.0, maxY: 7.6, minZ: -12.0, maxZ: -2.3, material: 'plaster' },

  // East Upper Spine Wall (X = +2.8)
  { minX: 2.65, maxX: 2.95, minY: 4.0, maxY: 7.6, minZ: 7.3, maxZ: 12.0, material: 'plaster' },
  { minX: 2.65, maxX: 2.95, minY: 6.6, maxY: 7.6, minZ: 5.7, maxZ: 7.3, material: 'teak' }, // Guest bed lintel
  { minX: 2.65, maxX: 2.95, minY: 4.0, maxY: 7.6, minZ: -0.7, maxZ: 5.7, material: 'plaster' },
  { minX: 2.65, maxX: 2.95, minY: 6.6, maxY: 7.6, minZ: -2.3, maxZ: -0.7, material: 'teak' }, // Attic access lintel
  { minX: 2.65, maxX: 2.95, minY: 4.0, maxY: 7.6, minZ: -12.0, maxZ: -2.3, material: 'plaster' },

  // Upper Wing Dividers
  { minX: -12.0, maxX: -2.8, minY: 4.0, maxY: 7.6, minZ: 1.85, maxZ: 2.15, material: 'plaster' },
  { minX: 2.8, maxX: 12.0, minY: 4.0, maxY: 7.6, minZ: 1.85, maxZ: 2.15, material: 'plaster' },

  // ======================== ATTIC (Y: 7.8 .. 10.8) ========================
  { minX: -6.15, maxX: -5.85, minY: 7.8, maxY: 10.8, minZ: -5.65, maxZ: 5.65, material: 'teak' },
  { minX: 11.75, maxX: 12.05, minY: 7.8, maxY: 10.8, minZ: -5.65, maxZ: 5.65, material: 'teak' },
  { minX: -6.0, maxX: 11.9, minY: 7.8, maxY: 10.8, minZ: -5.65, maxZ: -5.35, material: 'teak' },
  { minX: -6.0, maxX: 11.9, minY: 7.8, maxY: 10.8, minZ: 5.35, maxZ: 5.65, material: 'teak' },

  // ======================== BASEMENT & SECRET TUNNEL (Y: -3.8 .. -0.2) ========================
  // Outer Basement Perimeter (West wall carved at Z in [-5.8, -4.0] for Hospital; North wall carved at X in [6.2, 9.2] for Canal Boat)
  { minX: -12.15, maxX: -11.85, minY: -3.8, maxY: -0.2, minZ: -12.15, maxZ: -5.8, material: 'stone' },
  { minX: -12.15, maxX: -11.85, minY: -1.3, maxY: -0.2, minZ: -5.8, maxZ: -4.0, material: 'stone' },
  { minX: -12.15, maxX: -11.85, minY: -3.8, maxY: -0.2, minZ: -4.0, maxZ: 3.15, material: 'stone' },
  { minX: -12.0, maxX: 6.2, minY: -3.8, maxY: -0.2, minZ: -12.15, maxZ: -11.85, material: 'stone' },
  { minX: 6.2, maxX: 9.2, minY: -1.1, maxY: -0.2, minZ: -12.15, maxZ: -11.85, material: 'stone' },
  { minX: 9.2, maxX: 12.0, minY: -3.8, maxY: -0.2, minZ: -12.15, maxZ: -11.85, material: 'stone' },
  { minX: -12.0, maxX: 3.65, minY: -3.8, maxY: -0.2, minZ: 2.85, maxZ: 3.15, material: 'stone' }, // Cellar South wall
  { minX: 11.85, maxX: 12.15, minY: -3.8, maxY: -0.2, minZ: -28.0, maxZ: 12.15, material: 'stone' }, // East tunnel & canal outer
  { minX: 3.35, maxX: 3.65, minY: -3.8, maxY: -0.2, minZ: -28.0, maxZ: -12.0, material: 'stone' }, // West canal wall
  { minX: 3.5, maxX: 12.0, minY: -3.8, maxY: -0.2, minZ: -28.15, maxZ: -27.85, material: 'stone' }, // Far north canal bulkhead

  // Secret Underground Hospital Wing (X: -24.5 .. -12.0, Z: -11.5 .. 2.5, Y: -3.8 .. -0.2)
  { minX: -24.65, maxX: -24.35, minY: -3.8, maxY: -0.2, minZ: -11.65, maxZ: 2.65, material: 'stone' },
  { minX: -24.5, maxX: -12.0, minY: -3.8, maxY: -0.2, minZ: -11.65, maxZ: -11.35, material: 'stone' },
  { minX: -24.5, maxX: -12.0, minY: -3.8, maxY: -0.2, minZ: 2.35, maxZ: 2.65, material: 'stone' },

  // Partition between Main Cellar and Secret Underground Passage (X = 3.5)
  { minX: 3.35, maxX: 3.65, minY: -3.8, maxY: -0.2, minZ: -12.0, maxZ: -3.2, material: 'stone' },
  { minX: 3.35, maxX: 3.65, minY: -3.8, maxY: -0.2, minZ: -0.8, maxZ: 12.0, material: 'stone' },
  // Secret Movable Stone Door at X=3.5, Z in [-3.2, -0.8]
  { minX: 3.35, maxX: 3.65, minY: -3.8, maxY: -0.2, minZ: -3.2, maxZ: -0.8, material: 'stone', dynamicId: 'secret_wall' },

  // Secret Passage North Wall & Ritual Chamber South Exit (Z = 12.0, Tunnel Grate at X in [7.2, 8.8])
  { minX: 3.5, maxX: 7.2, minY: -3.8, maxY: -0.2, minZ: 11.85, maxZ: 12.15, material: 'stone' },
  { minX: 8.8, maxX: 12.0, minY: -3.8, maxY: -0.2, minZ: 11.85, maxZ: 12.15, material: 'stone' },
  { minX: 7.2, maxX: 8.8, minY: -1.1, maxY: -0.2, minZ: 11.85, maxZ: 12.15, material: 'stone' },
];

export const FLOOR_SLABS: FloorSlab[] = [
  // Ground Floor Slab (with Basement Stairwell cutout X in [-10.8, -3.8], Z in [-10.2, -6.8])
  { minX: -12.0, maxX: 12.0, minY: -0.2, maxY: 0.0, minZ: -6.8, maxZ: 12.0, material: 'tile' },
  { minX: -12.0, maxX: 12.0, minY: -0.2, maxY: 0.0, minZ: -12.0, maxZ: -10.2, material: 'tile' },
  { minX: -12.0, maxX: -10.8, minY: -0.2, maxY: 0.0, minZ: -10.2, maxZ: -6.8, material: 'tile' },
  { minX: -3.8, maxX: 12.0, minY: -0.2, maxY: 0.0, minZ: -10.2, maxZ: -6.8, material: 'tile' },

  // First Floor Slab (Y: 3.6 .. 4.0) with Grand Stairwell cutout X in [-1.45, 1.45], Z in [-10.4, -4.4]
  { minX: -12.0, maxX: -1.45, minY: 3.6, maxY: 4.0, minZ: -12.0, maxZ: 12.0, material: 'wood' },
  { minX: 1.45, maxX: 12.0, minY: 3.6, maxY: 4.0, minZ: -12.0, maxZ: 12.0, material: 'wood' },
  { minX: -1.45, maxX: 1.45, minY: 3.6, maxY: 4.0, minZ: -4.4, maxZ: 12.0, material: 'wood' },
  { minX: -1.45, maxX: 1.45, minY: 3.6, maxY: 4.0, minZ: -12.0, maxZ: -10.4, material: 'wood' },
  // Accessible First-Floor South Veranda Balcony (overlooks compound)
  { minX: -4.4, maxX: 4.4, minY: 3.6, maxY: 4.0, minZ: 12.0, maxZ: 14.8, material: 'wood' },

  // First Floor Ceiling / Attic Floor Slab (Y: 7.6 .. 7.8) with Attic Stairwell cutout X in [4.0, 10.6], Z in [-3.7, -0.3]
  { minX: -12.0, maxX: 4.0, minY: 7.6, maxY: 7.8, minZ: -12.0, maxZ: 12.0, material: 'wood' },
  { minX: 10.6, maxX: 12.0, minY: 7.6, maxY: 7.8, minZ: -12.0, maxZ: 12.0, material: 'wood' },
  { minX: 4.0, maxX: 10.6, minY: 7.6, maxY: 7.8, minZ: -12.0, maxZ: -3.7, material: 'wood' },
  { minX: 4.0, maxX: 10.6, minY: 7.6, maxY: 7.8, minZ: -0.3, maxZ: 12.0, material: 'wood' },

  // Attic Roof Slab
  { minX: -6.2, maxX: 12.1, minY: 10.8, maxY: 11.1, minZ: -5.8, maxZ: 5.8, material: 'wood' },

  // Basement Floor Slab
  { minX: -12.0, maxX: 12.0, minY: -4.1, maxY: -3.8, minZ: -12.0, maxZ: 12.0, material: 'stone' },

  // Secret Underground Hospital Floor & Ceiling Slabs
  { minX: -24.5, maxX: -12.0, minY: -4.1, maxY: -3.8, minZ: -11.5, maxZ: 2.5, material: 'tile' },
  { minX: -24.5, maxX: -12.0, minY: -0.35, maxY: -0.1, minZ: -11.5, maxZ: 2.5, material: 'stone' },

  // Subterranean Canal Dock Floor & Ceiling Slabs (X: 3.5..12.0, Z: -28.0..-12.0)
  { minX: 3.5, maxX: 12.0, minY: -4.1, maxY: -3.8, minZ: -28.0, maxZ: -12.0, material: 'stone' },
  { minX: 3.5, maxX: 12.0, minY: -0.35, maxY: -0.1, minZ: -28.0, maxZ: -12.0, material: 'stone' },

  // Secret Study Archive Vault Floor & Ceiling (Y: 0 .. 3.6)
  { minX: 12.0, maxX: 16.3, minY: -0.2, maxY: 0.0, minZ: -11.9, maxZ: -5.1, material: 'wood' },
  { minX: 12.0, maxX: 16.3, minY: 3.45, maxY: 3.75, minZ: -11.9, maxZ: -5.1, material: 'wood' },
];

export const STAIR_RAMPS: StairRamp[] = [
  {
    id: 'grand_stairs',
    axis: 'z',
    minX: -1.3,
    maxX: 1.3,
    minZ: -10.3,
    maxZ: -4.5,
    startCoord: -4.5,
    endCoord: -10.3,
    startY: 0.0,
    endY: 4.0,
    steps: 14,
    material: 'teak',
  },
  {
    id: 'basement_stairs',
    axis: 'x',
    minX: -10.6,
    maxX: -4.0,
    minZ: -9.8,
    maxZ: -7.1,
    startCoord: -4.0,
    endCoord: -10.6,
    startY: 0.0,
    endY: -3.8,
    steps: 14,
    material: 'stone',
  },
  {
    id: 'attic_stairs',
    axis: 'x',
    minX: 4.2,
    maxX: 10.4,
    minZ: -3.5,
    maxZ: -0.5,
    startCoord: 4.2,
    endCoord: 10.4,
    startY: 4.0,
    endY: 7.8,
    steps: 12,
    material: 'teak',
  },
  {
    id: 'underground_stairs',
    axis: 'z',
    minX: 7.2,
    maxX: 8.8,
    minZ: 12.1,
    maxZ: 17.6,
    startCoord: 12.1,
    endCoord: 17.6,
    startY: -3.8,
    endY: 0.0,
    steps: 14,
    material: 'stone',
  },
];

export const ROOM_ZONES: RoomZone[] = [
  { id: 'foyer', name: 'Main Foyer', floor: 'ground', surface: 'tile', minX: -2.8, maxX: 2.8, minY: -0.1, maxY: 3.6, minZ: 4.0, maxZ: 12.0 },
  { id: 'ground_corridor', name: 'Central Corridor', floor: 'ground', surface: 'tile', minX: -2.8, maxX: 2.8, minY: -0.1, maxY: 3.6, minZ: -12.0, maxZ: 4.0 },
  { id: 'living_room', name: 'Darbar Living Room', floor: 'ground', surface: 'wood', minX: -12.0, maxX: -2.8, minY: -0.1, maxY: 3.6, minZ: 2.0, maxZ: 12.0 },
  { id: 'kitchen', name: 'Dining & Kitchen', floor: 'ground', surface: 'tile', minX: 2.8, maxX: 12.0, minY: -0.1, maxY: 3.6, minZ: 2.0, maxZ: 12.0 },
  { id: 'ground_bath', name: 'Ground Bathroom', floor: 'ground', surface: 'tile', minX: -12.0, maxX: -2.8, minY: -0.1, maxY: 3.6, minZ: -5.0, maxZ: 2.0 },
  { id: 'storage', name: 'Kothar Storage Room', floor: 'ground', surface: 'wood', minX: 2.8, maxX: 12.0, minY: -0.1, maxY: 3.6, minZ: -5.0, maxZ: 2.0 },
  { id: 'basement_vestibule', name: 'Basement Stairwell', floor: 'ground', surface: 'stone', minX: -12.0, maxX: -2.8, minY: -2.0, maxY: 3.6, minZ: -12.0, maxZ: -5.0 },
  { id: 'study_vault', name: 'Secret Family Gallery', floor: 'ground', surface: 'wood', minX: 12.0, maxX: 16.3, minY: -0.1, maxY: 3.6, minZ: -11.9, maxZ: -5.1 },
  { id: 'study_alcove', name: 'Study & Safe Alcove', floor: 'ground', surface: 'wood', minX: 2.8, maxX: 12.0, minY: -0.1, maxY: 3.6, minZ: -12.0, maxZ: -5.0 },

  { id: 'upper_balcony', name: 'First-Floor Balcony', floor: 'first', surface: 'wood', minX: -4.5, maxX: 4.5, minY: 3.85, maxY: 7.6, minZ: 12.0, maxZ: 15.0 },
  { id: 'upper_gallery', name: 'Upper Gallery', floor: 'first', surface: 'wood', minX: -2.8, maxX: 2.8, minY: 3.9, maxY: 7.6, minZ: -12.0, maxZ: 12.0 },
  { id: 'master_bedroom', name: 'Master Bedroom', floor: 'first', surface: 'wood', minX: -12.0, maxX: -2.8, minY: 3.9, maxY: 7.6, minZ: 2.0, maxZ: 12.0 },
  { id: 'guest_bedroom', name: 'Guest Bedroom', floor: 'first', surface: 'wood', minX: 2.8, maxX: 12.0, minY: 3.9, maxY: 7.6, minZ: 2.0, maxZ: 12.0 },
  { id: 'upper_bath', name: 'Upper Bathroom', floor: 'first', surface: 'tile', minX: -12.0, maxX: -2.8, minY: 3.9, maxY: 7.6, minZ: -12.0, maxZ: 2.0 },
  { id: 'attic_access', name: 'Attic Landing Room', floor: 'first', surface: 'wood', minX: 2.8, maxX: 12.0, minY: 3.9, maxY: 7.6, minZ: -12.0, maxZ: 2.0 },

  { id: 'attic', name: 'Dusty Attic', floor: 'attic', surface: 'wood', minX: -6.0, maxX: 12.0, minY: 7.7, maxY: 11.0, minZ: -5.5, maxZ: 5.5 },

  { id: 'underground_hospital', name: 'Secret Underground Hospital', floor: 'basement', surface: 'tile', minX: -24.6, maxX: -12.0, minY: -4.0, maxY: -0.2, minZ: -11.6, maxZ: 2.6 },
  { id: 'basement_cellar', name: 'Basement Cellar', floor: 'basement', surface: 'stone', minX: -12.0, maxX: 3.5, minY: -4.0, maxY: -0.2, minZ: -12.0, maxZ: 3.0 },
  { id: 'subterranean_canal', name: 'Subterranean Canal Dock', floor: 'basement', surface: 'stone', minX: 3.5, maxX: 12.0, minY: -4.0, maxY: -0.2, minZ: -28.0, maxZ: -12.0 },
  { id: 'secret_passage', name: 'Secret Underground Passage', floor: 'basement', surface: 'stone', minX: 3.5, maxX: 12.0, minY: -4.0, maxY: -0.2, minZ: -12.0, maxZ: 12.0 },

  // Outdoor Estate, Forest Road & Abandoned Village Zones
  { id: 'watchman_cabin', name: "Watchman's Gatehouse", floor: 'outdoor', surface: 'tile', minX: -9.7, maxX: -4.5, minY: -0.2, maxY: 3.6, minZ: 27.4, maxZ: 33.1 },
  { id: 'cctv_room', name: 'CCTV Security Room', floor: 'outdoor', surface: 'tile', minX: -10.2, maxX: -4.4, minY: -0.2, maxY: 3.6, minZ: 14.4, maxZ: 19.0 },
  { id: 'storage_shed', name: 'Outdoor Storage Shed', floor: 'outdoor', surface: 'wood', minX: -24.5, maxX: -18.5, minY: -0.2, maxY: 3.6, minZ: 0.5, maxZ: 7.5 },
  { id: 'broken_garage', name: 'Broken Garage', floor: 'outdoor', surface: 'stone', minX: 17.5, maxX: 25.5, minY: -0.2, maxY: 4.0, minZ: 13.5, maxZ: 22.5 },
  { id: 'abandoned_temple', name: 'Old Abandoned Temple', floor: 'outdoor', surface: 'stone', minX: 9.0, maxX: 16.5, minY: -0.2, maxY: 5.0, minZ: 20.0, maxZ: 27.5 },
  { id: 'stone_well', name: 'Old Stone Well', floor: 'outdoor', surface: 'dirt', minX: -13.5, maxX: -5.5, minY: -0.2, maxY: 4.0, minZ: 18.0, maxZ: 26.0 },
  { id: 'tunnel_entrance', name: 'Underground Tunnel Hatch', floor: 'outdoor', surface: 'stone', minX: 5.0, maxX: 11.0, minY: -4.0, maxY: 3.0, minZ: 12.0, maxZ: 19.5 },
  { id: 'abandoned_garden', name: 'Abandoned Garden', floor: 'outdoor', surface: 'grass', minX: -30.0, maxX: -12.5, minY: -0.2, maxY: 5.0, minZ: -18.0, maxZ: 14.0 },
  { id: 'backyard_water', name: 'Flooded Backside Pool', floor: 'outdoor', surface: 'stone', minX: -8.5, maxX: 10.5, minY: -0.2, maxY: 3.0, minZ: -17.8, maxZ: -12.18 },
  { id: 'graveyard', name: 'Old Wada Graveyard', floor: 'outdoor', surface: 'grass', minX: -16.0, maxX: 6.0, minY: -0.2, maxY: 5.0, minZ: -31.0, maxZ: -13.5 },
  { id: 'water_tank', name: 'Water Tank Yard', floor: 'outdoor', surface: 'dirt', minX: 12.5, maxX: 28.0, minY: -0.2, maxY: 9.0, minZ: -25.0, maxZ: -4.0 },
  { id: 'village_house', name: 'Abandoned Village Cottage', floor: 'outdoor', surface: 'wood', minX: -16.2, maxX: -7.8, minY: -0.2, maxY: 4.0, minZ: 53.8, maxZ: 62.2 },
  { id: 'village_temple', name: 'Village Roadside Shrine', floor: 'outdoor', surface: 'stone', minX: 7.8, maxX: 15.8, minY: -0.2, maxY: 5.0, minZ: 55.8, maxZ: 64.2 },
  { id: 'village_school', name: 'Abandoned Village Schoolhouse', floor: 'outdoor', surface: 'wood', minX: -18.8, maxX: -8.3, minY: -0.2, maxY: 4.2, minZ: 73.8, maxZ: 85.2 },
  { id: 'village_busstop', name: 'Village Bus Stop', floor: 'outdoor', surface: 'stone', minX: 5.3, maxX: 10.7, minY: -0.2, maxY: 4.0, minZ: 87.8, maxZ: 94.2 },
  { id: 'forest_road', name: 'Village Highway', floor: 'outdoor', surface: 'dirt', minX: -4.5, maxX: 4.5, minY: -0.2, maxY: 8.0, minZ: 36.0, maxZ: 126.0 },
  { id: 'abandoned_village', name: 'Abandoned Village', floor: 'outdoor', surface: 'dirt', minX: -30.0, maxX: 30.0, minY: -0.2, maxY: 8.0, minZ: 46.0, maxZ: 126.0 },
  { id: 'courtyard', name: 'Wada Courtyard', floor: 'outdoor', surface: 'dirt', minX: -31.0, maxX: 31.0, minY: -0.2, maxY: 12.0, minZ: -31.0, maxZ: 36.0 },
  { id: 'outer_perimeter', name: 'Compound Outer Grounds', floor: 'outdoor', surface: 'grass', minX: -42.0, maxX: 42.0, minY: -0.2, maxY: 12.0, minZ: -42.0, maxZ: 42.0 },
];

// Connected 3D Waypoint Graph for Enemy Pathfinding (Enemy never teleports!)
export const WAYPOINTS: WaypointNode[] = [
  // Ground Spine
  { id: 'g_foyer', x: 0, y: 0, z: 8.0, neighbors: ['g_cor_s', 'out_veranda'] },
  { id: 'g_cor_s', x: 0, y: 0, z: 5.5, neighbors: ['g_foyer', 'g_cor_mid', 'g_living_door', 'g_kitchen_door'] },
  { id: 'g_cor_mid', x: 0, y: 0, z: -1.5, neighbors: ['g_cor_s', 'g_bath_door', 'g_storage_door', 'g_cor_n'] },
  { id: 'g_cor_n', x: 0, y: 0, z: -4.2, neighbors: ['g_cor_mid', 'g_stair_bot', 'g_cor_nw', 'g_cor_ne'] },
  { id: 'g_cor_nw', x: -2.0, y: 0, z: -8.0, neighbors: ['g_cor_n', 'g_base_door', 'g_cor_top_w'] },
  { id: 'g_cor_ne', x: 2.0, y: 0, z: -8.0, neighbors: ['g_cor_n', 'g_study_in', 'g_cor_top_e'] },
  { id: 'g_cor_top_w', x: -1.8, y: 0, z: -11.0, neighbors: ['g_cor_nw'] },
  { id: 'g_cor_top_e', x: 1.8, y: 0, z: -11.0, neighbors: ['g_cor_ne'] },

  // Ground Rooms
  { id: 'g_living_door', x: -3.5, y: 0, z: 6.5, neighbors: ['g_cor_s', 'g_living_c'], doorId: 'door_living' },
  { id: 'g_living_c', x: -7.2, y: 0, z: 6.5, neighbors: ['g_living_door', 'out_win_living'] },
  { id: 'g_kitchen_door', x: 3.5, y: 0, z: 6.5, neighbors: ['g_cor_s', 'g_kitchen_c'], doorId: 'door_kitchen' },
  { id: 'g_kitchen_c', x: 7.2, y: 0, z: 6.5, neighbors: ['g_kitchen_door', 'out_win_kitchen'] },
  { id: 'g_bath_door', x: -3.5, y: 0, z: -1.5, neighbors: ['g_cor_mid', 'g_bath_c'], doorId: 'door_ground_bath' },
  { id: 'g_bath_c', x: -6.8, y: 0, z: -1.5, neighbors: ['g_bath_door'] },
  { id: 'g_storage_door', x: 3.5, y: 0, z: -1.5, neighbors: ['g_cor_mid', 'g_storage_c'], doorId: 'door_storage' },
  { id: 'g_storage_c', x: 7.2, y: 0, z: -1.5, neighbors: ['g_storage_door'] },
  { id: 'g_study_in', x: 5.5, y: 0, z: -8.2, neighbors: ['g_cor_ne', 'g_study_vault'] },
  { id: 'g_study_vault', x: 14.0, y: 0, z: -8.3, neighbors: ['g_study_in'], doorId: 'bookshelf_door' },

  // Grand Staircase -> First Floor
  { id: 'g_stair_bot', x: 0, y: 0, z: -4.4, neighbors: ['g_cor_n', 'g_stair_mid'] },
  { id: 'g_stair_mid', x: 0, y: 2.0, z: -7.4, neighbors: ['g_stair_bot', 'f1_stair_top'] },
  { id: 'f1_stair_top', x: 0, y: 4.0, z: -10.8, neighbors: ['g_stair_mid', 'f1_cor_nw', 'f1_cor_ne'] },
  { id: 'f1_cor_nw', x: -2.0, y: 4.0, z: -8.0, neighbors: ['f1_stair_top', 'f1_cor_mid'] },
  { id: 'f1_cor_ne', x: 2.0, y: 4.0, z: -8.0, neighbors: ['f1_stair_top', 'f1_cor_mid'] },
  { id: 'f1_cor_mid', x: 0, y: 4.0, z: -1.5, neighbors: ['f1_cor_nw', 'f1_cor_ne', 'f1_bath_door', 'f1_attic_door', 'f1_cor_s'] },
  { id: 'f1_cor_s', x: 0, y: 4.0, z: 6.5, neighbors: ['f1_cor_mid', 'f1_master_door', 'f1_guest_door', 'f1_balcony'] },
  { id: 'f1_balcony', x: 0, y: 4.0, z: 10.2, neighbors: ['f1_cor_s', 'f1_balcony_out'] },
  { id: 'f1_balcony_out', x: 0, y: 4.0, z: 13.4, neighbors: ['f1_balcony'], doorId: 'door_balcony' },

  // First Floor Rooms
  { id: 'f1_master_door', x: -3.5, y: 4.0, z: 6.5, neighbors: ['f1_cor_s', 'f1_master_c'], doorId: 'door_master' },
  { id: 'f1_master_c', x: -7.2, y: 4.0, z: 6.5, neighbors: ['f1_master_door'] },
  { id: 'f1_guest_door', x: 3.5, y: 4.0, z: 6.5, neighbors: ['f1_cor_s', 'f1_guest_c'], doorId: 'door_guest' },
  { id: 'f1_guest_c', x: 7.2, y: 4.0, z: 6.5, neighbors: ['f1_guest_door'] },
  { id: 'f1_bath_door', x: -3.5, y: 4.0, z: -1.5, neighbors: ['f1_cor_mid', 'f1_bath_c'], doorId: 'door_upper_bath' },
  { id: 'f1_bath_c', x: -6.8, y: 4.0, z: -1.5, neighbors: ['f1_bath_door'] },
  { id: 'f1_attic_door', x: 3.6, y: 4.0, z: -1.8, neighbors: ['f1_cor_mid', 'attic_mid'], doorId: 'door_attic' },
  { id: 'attic_mid', x: 7.3, y: 5.9, z: -2.0, neighbors: ['f1_attic_door', 'attic_top'] },
  { id: 'attic_top', x: 10.6, y: 7.8, z: -2.0, neighbors: ['attic_mid', 'attic_c'] },
  { id: 'attic_c', x: 2.0, y: 7.8, z: 1.5, neighbors: ['attic_top'] },

  // Basement Stairwell -> Basement Cellar -> Secret Passage -> Outdoor Tunnel Exit
  { id: 'g_base_door', x: -3.6, y: 0, z: -8.3, neighbors: ['g_cor_nw', 'b_stair_mid'], doorId: 'door_basement' },
  { id: 'b_stair_mid', x: -7.2, y: -1.9, z: -8.4, neighbors: ['g_base_door', 'b_stair_bot'] },
  { id: 'b_stair_bot', x: -10.6, y: -3.8, z: -8.4, neighbors: ['b_stair_mid', 'b_cellar_c'] },
  { id: 'b_cellar_c', x: -3.0, y: -3.8, z: -5.0, neighbors: ['b_stair_bot', 'b_fuse', 'b_secret_door', 'b_hospital_door'] },
  { id: 'b_hospital_door', x: -12.0, y: -3.8, z: -4.9, neighbors: ['b_cellar_c', 'b_hospital_c'], doorId: 'door_hospital' },
  { id: 'b_hospital_c', x: -18.0, y: -3.8, z: -4.5, neighbors: ['b_hospital_door'] },
  { id: 'b_fuse', x: -2.0, y: -3.8, z: -9.5, neighbors: ['b_cellar_c'] },
  { id: 'b_secret_door', x: 2.5, y: -3.8, z: -2.0, neighbors: ['b_cellar_c', 'b_tunnel_n'], doorId: 'secret_wall' },
  { id: 'b_tunnel_n', x: 6.5, y: -3.8, z: -2.0, neighbors: ['b_secret_door', 'b_ritual_c'] },
  { id: 'b_ritual_c', x: 8.0, y: -3.8, z: 7.5, neighbors: ['b_tunnel_n', 'b_tunnel_ramp'] },
  { id: 'b_tunnel_ramp', x: 8.0, y: -3.8, z: 11.4, neighbors: ['b_ritual_c', 'out_tunnel_exit'], doorId: 'tunnel_grate' },

  // Outdoor Courtyard, CCTV Room, Buildings, Graveyard, Well, Temple & Forest Road
  { id: 'out_veranda', x: 0, y: 0, z: 14.5, neighbors: ['g_foyer', 'out_courtyard_c', 'out_well', 'out_tunnel_exit', 'out_cctv_front'], doorId: 'courtyard_door' },
  { id: 'out_cctv_front', x: -2.8, y: 0, z: 16.7, neighbors: ['out_veranda', 'out_courtyard_c', 'out_cctv_in'] },
  { id: 'out_cctv_in', x: -7.0, y: 0, z: 16.7, neighbors: ['out_cctv_front'], doorId: 'door_cctv' },
  { id: 'out_courtyard_c', x: 0, y: 0, z: 22.0, neighbors: ['out_veranda', 'out_cctv_front', 'out_well', 'out_temple', 'out_gate_approach'] },
  { id: 'out_well', x: -6.5, y: 0, z: 22.0, neighbors: ['out_veranda', 'out_courtyard_c', 'out_sw_corner'] },
  { id: 'out_sw_corner', x: -16.5, y: 0, z: 17.0, neighbors: ['out_well', 'out_garden_s'] },
  { id: 'out_garden_s', x: -16.2, y: 0, z: 9.5, neighbors: ['out_sw_corner', 'out_shed_front', 'out_garden_n', 'out_win_living'] },
  { id: 'out_win_living', x: -13.2, y: 0, z: 9.6, neighbors: ['out_garden_s', 'g_living_c'], windowId: 'win_living' },
  { id: 'out_shed_front', x: -16.2, y: 0, z: 4.0, neighbors: ['out_garden_s', 'out_shed_in', 'out_garden_n'] },
  { id: 'out_shed_in', x: -20.5, y: 0, z: 4.0, neighbors: ['out_shed_front'], doorId: 'door_shed' },
  { id: 'out_garden_n', x: -17.5, y: 0, z: -9.5, neighbors: ['out_garden_s', 'out_shed_front', 'out_graveyard_w', 'out_wall_breach_in'] },
  { id: 'out_wall_breach_in', x: -28.5, y: 0, z: -17.0, neighbors: ['out_garden_n', 'out_wall_breach_out'] },
  { id: 'out_wall_breach_out', x: -33.8, y: 0, z: -17.0, neighbors: ['out_wall_breach_in', 'out_perim_w'] },
  { id: 'out_perim_w', x: -34.0, y: 0, z: 14.0, neighbors: ['out_wall_breach_out', 'out_perim_s_w'] },
  { id: 'out_perim_s_w', x: -18.0, y: 0, z: 38.5, neighbors: ['out_perim_w', 'out_forest_road'] },
  { id: 'out_graveyard_w', x: -14.0, y: 0, z: -21.0, neighbors: ['out_garden_n', 'out_graveyard_c'] },
  { id: 'out_graveyard_c', x: -3.0, y: 0, z: -22.5, neighbors: ['out_graveyard_w', 'out_north_e'] },
  { id: 'out_north_e', x: 10.5, y: 0, z: -20.5, neighbors: ['out_graveyard_c', 'out_water_tank'] },
  { id: 'out_water_tank', x: 17.5, y: 0, z: -12.5, neighbors: ['out_north_e', 'out_east_lane'] },
  { id: 'out_east_lane', x: 16.5, y: 0, z: 3.0, neighbors: ['out_water_tank', 'out_garage_front', 'out_win_kitchen', 'out_side_gate_in'] },
  { id: 'out_win_kitchen', x: 13.2, y: 0, z: 9.8, neighbors: ['out_east_lane', 'g_kitchen_c'], windowId: 'win_kitchen' },
  { id: 'out_side_gate_in', x: 28.5, y: 0, z: 5.0, neighbors: ['out_east_lane', 'out_side_gate_out'] },
  { id: 'out_side_gate_out', x: 33.8, y: 0, z: 5.0, neighbors: ['out_side_gate_in', 'out_perim_e'], doorId: 'door_side_gate' },
  { id: 'out_perim_e', x: 34.0, y: 0, z: 24.0, neighbors: ['out_side_gate_out', 'out_perim_s_e'] },
  { id: 'out_perim_s_e', x: 18.0, y: 0, z: 38.5, neighbors: ['out_perim_e', 'out_forest_road'] },
  { id: 'out_tunnel_exit', x: 8.0, y: 0, z: 18.6, neighbors: ['b_tunnel_ramp', 'out_veranda', 'out_temple'] },
  { id: 'out_temple', x: 7.5, y: 0, z: 24.0, neighbors: ['out_courtyard_c', 'out_tunnel_exit', 'out_garage_front'] },
  { id: 'out_garage_front', x: 15.0, y: 0, z: 18.0, neighbors: ['out_east_lane', 'out_temple', 'out_garage_in'] },
  { id: 'out_garage_in', x: 20.8, y: 0, z: 18.0, neighbors: ['out_garage_front'], doorId: 'door_garage' },
  { id: 'out_gate_approach', x: 0, y: 0, z: 32.5, neighbors: ['out_courtyard_c', 'out_watchman_front', 'out_forest_road'] },
  { id: 'out_watchman_front', x: -3.2, y: 0, z: 30.2, neighbors: ['out_gate_approach', 'out_watchman_in'] },
  { id: 'out_watchman_in', x: -7.0, y: 0, z: 30.2, neighbors: ['out_watchman_front'], doorId: 'door_watchman' },
  { id: 'out_forest_road', x: 0, y: 0, z: 42.5, neighbors: ['out_gate_approach', 'out_perim_s_w', 'out_perim_s_e', 'out_village_n'], doorId: 'outer_exit_gate' },
  { id: 'out_village_n', x: 0, y: 0, z: 54.0, neighbors: ['out_forest_road', 'out_village_house', 'out_village_mid'] },
  { id: 'out_village_house', x: -11.0, y: 0, z: 58.0, neighbors: ['out_village_n'], doorId: 'door_village_house' },
  { id: 'out_village_mid', x: 0, y: 0, z: 76.0, neighbors: ['out_village_n', 'out_village_s'] },
  { id: 'out_village_s', x: 0, y: 0, z: 96.0, neighbors: ['out_village_mid'] },
];

export function getRoomAt(x: number, y: number, z: number): RoomZone {
  for (const r of ROOM_ZONES) {
    if (x >= r.minX && x <= r.maxX && y >= r.minY && y <= r.maxY && z >= r.minZ && z <= r.maxZ) {
      return r;
    }
  }
  if (Math.abs(x) > 12.1 || Math.abs(z) > 12.1) {
    return ROOM_ZONES[ROOM_ZONES.length - 1];
  }
  return ROOM_ZONES[1];
}
