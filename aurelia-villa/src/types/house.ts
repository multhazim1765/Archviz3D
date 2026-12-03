export type ViewMode = 'exterior' | 'dollhouse' | 'plan' | 'walkthrough';

export type CameraPreset = 'home' | 'front' | 'left' | 'back' | 'right' | 'top';

export type Point2D = [number, number];

export type RectZone = [number, number, number, number]; // [x, z, width, depth]

export interface LevelConfig {
  id: string;
  name: string;
  shortName: string;
  elevation: number;       // Finished floor level (Y in feet)
  ceilingElevation: number; // Ceiling level (Y in feet)
  clearHeight: number;
  slabThickness: number;
  dollhouseCutOffset: number; // Default cut height above floor elevation
}

export interface RoomConfig {
  id: string;
  name: string;
  levelId: string;
  category: 'living' | 'bedroom' | 'bathroom' | 'kitchen' | 'circulation' | 'outdoor' | 'service' | 'void';
  zone: RectZone;
  polygon?: Point2D[];
  floorMaterial: string;
  wallMaterial: string;
  netAreaSqFt: number;
  finishedDimensions: string;
  spawnPoint: [number, number, number]; // [x, y, z] in feet
  furnitureSummary: string;
  isVoid?: boolean;
  isOutdoor?: boolean;
}

export type OpeningType = 'door' | 'double-door' | 'sliding-door' | 'window' | 'archway' | 'ventilation';

export interface OpeningConfig {
  id: string;
  wallId: string;
  type: OpeningType;
  offset: number;     // Distance along wall from start point (ft)
  width: number;      // Opening width (ft)
  height: number;     // Opening height (ft)
  sillHeight: number; // Height from floor elevation (ft)
  swingDirection?: 'in' | 'out' | 'left' | 'right' | 'none';
  frameMaterial?: string;
  panelMaterial?: string;
}

export interface WallConfig {
  id: string;
  levelId: string;
  start: Point2D;
  end: Point2D;
  thickness: number;
  height: number;
  baseElevation?: number;
  interiorMaterial: string;
  exteriorMaterial: string;
  isExterior: boolean;
  isParapet?: boolean;
}

export interface SlabConfig {
  id: string;
  levelId: string;
  elevation: number; // Top surface Y (ft)
  thickness: number;
  outerPolygon: Point2D[];
  cutouts: Point2D[][];
  topMaterial: string;
  bottomMaterial: string;
}

export interface StairFlightConfig {
  id: string;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  width: number;
  bottomY: number;
  topY: number;
  risers: number;
  treadDepth: number;
  direction: 'posZ' | 'negZ' | 'posX' | 'negX';
}

export interface StairLandingConfig {
  id: string;
  zone: RectZone;
  elevation: number;
  thickness: number;
}

export interface StaircaseConfig {
  id: string;
  fromLevelId: string;
  toLevelId: string;
  bayZone: RectZone;
  flights: StairFlightConfig[];
  landings: StairLandingConfig[];
  guardrailHeight: number;
}

export type FurnitureType =
  | 'king-bed'
  | 'queen-bed'
  | 'single-bed'
  | 'wardrobe'
  | 'bedside-table'
  | 'study-desk'
  | 'office-chair'
  | 'dressing-table'
  | 'sectional-sofa'
  | 'sofa'
  | 'armchair'
  | 'coffee-table'
  | 'tv-console'
  | 'bookshelf'
  | 'dining-table'
  | 'dining-chair'
  | 'kitchen-counter'
  | 'kitchen-island'
  | 'refrigerator'
  | 'stove-chimney'
  | 'sink'
  | 'washing-machine'
  | 'wc'
  | 'vanity'
  | 'shower'
  | 'chandelier'
  | 'pendant-light'
  | 'ceiling-fan'
  | 'rug'
  | 'planter'
  | 'outdoor-sofa'
  | 'outdoor-table'
  | 'outdoor-chair'
  | 'solar-panel'
  | 'water-tank'
  | 'ac-unit';

export interface FurnitureConfig {
  id: string;
  type: FurnitureType;
  roomId: string;
  levelId: string;
  position: [number, number, number]; // [x, y_offset_from_level, z]
  rotationY: number; // radians
  size: [number, number, number]; // [width, height, depth]
  material?: string;
  accentMaterial?: string;
  collidable: boolean;
}

export interface MaterialDef {
  id: string;
  name: string;
  color: string;
  roughness: number;
  metalness: number;
  opacity?: number;
  transparent?: boolean;
  textureType?: 'plaster' | 'wood-teak' | 'wood-oak' | 'marble' | 'stone' | 'tile' | 'grass' | 'asphalt' | 'pavers' | 'fabric' | 'solar' | 'none';
  textureRepeat?: [number, number];
}

export interface HouseConfig {
  project: {
    id: string;
    name: string;
    product: string;
    company: string;
    version: string;
    checksum?: string;
  };
  site: {
    plotWidth: number;
    plotDepth: number;
    buildingWidth: number;
    buildingDepth: number;
    frontSetback: number;
    rearSetback: number;
    leftSetback: number;
    rightSetback: number;
    facing: 'east' | 'west' | 'north' | 'south';
  };
  levels: LevelConfig[];
  rooms: RoomConfig[];
  walls: WallConfig[];
  openings: OpeningConfig[];
  slabs: SlabConfig[];
  stairs: StaircaseConfig[];
  furniture: FurnitureConfig[];
  materials: MaterialDef[];
}
