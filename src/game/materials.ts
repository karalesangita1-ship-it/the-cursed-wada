import * as THREE from 'three';
import { TextureBundle } from './textures';

export interface MaterialLibrary {
  plasterWall: THREE.MeshStandardMaterial;
  teakWood: THREE.MeshStandardMaterial;
  teakDark: THREE.MeshStandardMaterial;
  tileFloor: THREE.MeshStandardMaterial;
  woodFloor: THREE.MeshStandardMaterial;
  basementStone: THREE.MeshStandardMaterial;
  bathTile: THREE.MeshStandardMaterial;
  rustedIron: THREE.MeshStandardMaterial;
  tarnishedBrass: THREE.MeshStandardMaterial;
  mirrorGlass: THREE.MeshPhysicalMaterial;
  windowGlass: THREE.MeshPhysicalMaterial;
  crimsonFabric: THREE.MeshStandardMaterial;
  mattressCloth: THREE.MeshStandardMaterial;
  portraitMat: THREE.MeshStandardMaterial;
  yantraMat: THREE.MeshStandardMaterial;
  bulbOff: THREE.MeshStandardMaterial;
  bulbOn: THREE.MeshStandardMaterial;
  terrainGround: THREE.MeshStandardMaterial;
  cobbleStone: THREE.MeshStandardMaterial;
  forestRoad: THREE.MeshStandardMaterial;
  treeBark: THREE.MeshStandardMaterial;
  treeFoliage: THREE.MeshStandardMaterial;
  corrugatedMetal: THREE.MeshStandardMaterial;
  widowSkin: THREE.MeshStandardMaterial;
  widowCloth: THREE.MeshStandardMaterial;
  cobwebMat: THREE.MeshStandardMaterial;
  stainMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(
  tex: TextureBundle,
  isSoftwareGl: boolean
): MaterialLibrary {
  const plasterWall = new THREE.MeshStandardMaterial({
    map: tex.plasterColor,
    bumpMap: tex.plasterBump,
    bumpScale: 0.035,
    roughness: 0.9,
    metalness: 0.02,
  });

  const teakWood = new THREE.MeshStandardMaterial({
    map: tex.teakColor,
    bumpMap: tex.teakBump,
    bumpScale: 0.025,
    roughness: 0.65,
    metalness: 0.05,
  });

  const teakDark = new THREE.MeshStandardMaterial({
    map: tex.teakColor,
    bumpMap: tex.teakBump,
    bumpScale: 0.02,
    color: new THREE.Color(0x6e5444),
    roughness: 0.55,
    metalness: 0.08,
  });

  const tileFloor = new THREE.MeshStandardMaterial({
    map: tex.tileFloorColor,
    bumpMap: tex.tileFloorBump,
    bumpScale: 0.02,
    roughness: 0.48,
    metalness: 0.08,
  });

  const woodFloor = new THREE.MeshStandardMaterial({
    map: tex.teakColor,
    bumpMap: tex.teakBump,
    bumpScale: 0.025,
    color: new THREE.Color(0x886852),
    roughness: 0.72,
    metalness: 0.04,
  });

  const basementStone = new THREE.MeshStandardMaterial({
    map: tex.stoneColor,
    bumpMap: tex.stoneBump,
    bumpScale: 0.05,
    roughness: 0.88,
    metalness: 0.05,
  });

  const bathTile = new THREE.MeshStandardMaterial({
    map: tex.bathTileColor,
    roughness: 0.35,
    metalness: 0.05,
  });

  const rustedIron = new THREE.MeshStandardMaterial({
    map: tex.rustMetalColor,
    roughness: 0.62,
    metalness: 0.76,
  });

  const tarnishedBrass = new THREE.MeshStandardMaterial({
    map: tex.brassColor,
    roughness: 0.32,
    metalness: 0.88,
  });

  const mirrorGlass = new THREE.MeshPhysicalMaterial({
    color: 0x7c8a88,
    roughness: 0.08,
    metalness: 0.92,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const windowGlass = new THREE.MeshPhysicalMaterial({
    color: 0x1d2932,
    roughness: 0.2,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.45,
    transparent: true,
    opacity: isSoftwareGl ? 0.45 : 0.85,
    ior: 1.5,
  });

  const crimsonFabric = new THREE.MeshStandardMaterial({
    map: tex.fabricColor,
    roughness: 0.92,
    metalness: 0.0,
  });

  const mattressCloth = new THREE.MeshStandardMaterial({
    color: 0x6b6458,
    roughness: 0.95,
    metalness: 0.0,
  });

  const portraitMat = new THREE.MeshStandardMaterial({
    map: tex.portraitColor,
    roughness: 0.55,
    metalness: 0.05,
  });

  const yantraMat = new THREE.MeshStandardMaterial({
    map: tex.yantraColor,
    roughness: 0.72,
    metalness: 0.15,
    emissive: new THREE.Color(0x3a0f04),
    emissiveIntensity: 0.45,
  });

  const bulbOff = new THREE.MeshStandardMaterial({
    color: 0x44403c,
    roughness: 0.3,
    metalness: 0.1,
  });

  const bulbOn = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: new THREE.Color(0xf59e0b),
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const terrainGround = new THREE.MeshStandardMaterial({
    map: tex.terrainColor,
    bumpMap: tex.terrainBump,
    bumpScale: 0.04,
    roughness: 0.94,
    metalness: 0.02,
  });

  const cobbleStone = new THREE.MeshStandardMaterial({
    map: tex.cobbleColor,
    bumpMap: tex.stoneBump,
    bumpScale: 0.035,
    roughness: 0.82,
    metalness: 0.05,
  });

  const forestRoad = new THREE.MeshStandardMaterial({
    map: tex.terrainColor,
    bumpMap: tex.terrainBump,
    bumpScale: 0.025,
    color: new THREE.Color(0x5a4c3e),
    roughness: 0.9,
    metalness: 0.03,
  });

  const treeBark = new THREE.MeshStandardMaterial({
    map: tex.barkColor,
    roughness: 0.92,
    metalness: 0.02,
  });

  const treeFoliage = new THREE.MeshStandardMaterial({
    map: tex.foliageColor,
    roughness: 0.88,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });

  const corrugatedMetal = new THREE.MeshStandardMaterial({
    map: tex.corrugatedColor,
    roughness: 0.56,
    metalness: 0.68,
  });

  const widowSkin = new THREE.MeshStandardMaterial({
    map: tex.widowFaceColor,
    roughness: 0.78,
    metalness: 0.04,
    emissive: new THREE.Color(0x18171a),
    emissiveIntensity: 0.25,
  });

  const widowCloth = new THREE.MeshStandardMaterial({
    map: tex.widowClothColor,
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const cobwebMat = new THREE.MeshStandardMaterial({
    map: tex.cobwebColor,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const stainMat = new THREE.MeshStandardMaterial({
    map: tex.stainColor,
    transparent: true,
    roughness: 0.96,
    metalness: 0.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const allMaterials = [
    plasterWall,
    teakWood,
    teakDark,
    tileFloor,
    woodFloor,
    basementStone,
    bathTile,
    rustedIron,
    tarnishedBrass,
    mirrorGlass,
    windowGlass,
    crimsonFabric,
    mattressCloth,
    portraitMat,
    yantraMat,
    bulbOff,
    bulbOn,
    terrainGround,
    cobbleStone,
    forestRoad,
    treeBark,
    treeFoliage,
    corrugatedMetal,
    widowSkin,
    widowCloth,
    cobwebMat,
    stainMat,
  ];

  const allTextures = Object.values(tex);

  return {
    plasterWall,
    teakWood,
    teakDark,
    tileFloor,
    woodFloor,
    basementStone,
    bathTile,
    rustedIron,
    tarnishedBrass,
    mirrorGlass,
    windowGlass,
    crimsonFabric,
    mattressCloth,
    portraitMat,
    yantraMat,
    bulbOff,
    bulbOn,
    terrainGround,
    cobbleStone,
    forestRoad,
    treeBark,
    treeFoliage,
    corrugatedMetal,
    widowSkin,
    widowCloth,
    cobwebMat,
    stainMat,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
