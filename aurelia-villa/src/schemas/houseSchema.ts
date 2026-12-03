import { z } from 'zod';

const Point2DSchema = z.tuple([z.number(), z.number()]);
const RectZoneSchema = z.tuple([z.number(), z.number(), z.number().positive(), z.number().positive()]);

export const LevelSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortName: z.string().min(1),
  elevation: z.number(),
  ceilingElevation: z.number(),
  clearHeight: z.number().positive(),
  slabThickness: z.number().nonnegative(),
  dollhouseCutOffset: z.number().positive(),
});

export const RoomSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  levelId: z.string().min(1),
  category: z.enum(['living', 'bedroom', 'bathroom', 'kitchen', 'circulation', 'outdoor', 'service', 'void']),
  zone: RectZoneSchema,
  polygon: z.array(Point2DSchema).optional(),
  floorMaterial: z.string().min(1),
  wallMaterial: z.string().min(1),
  netAreaSqFt: z.number().nonnegative(),
  finishedDimensions: z.string().min(1),
  spawnPoint: z.tuple([z.number(), z.number(), z.number()]),
  furnitureSummary: z.string(),
  isVoid: z.boolean().optional(),
  isOutdoor: z.boolean().optional(),
});

export const WallSchema = z.object({
  id: z.string().min(1),
  levelId: z.string().min(1),
  start: Point2DSchema,
  end: Point2DSchema,
  thickness: z.number().positive(),
  height: z.number().positive(),
  baseElevation: z.number().optional(),
  interiorMaterial: z.string().min(1),
  exteriorMaterial: z.string().min(1),
  isExterior: z.boolean(),
  isParapet: z.boolean().optional(),
});

export const OpeningSchema = z.object({
  id: z.string().min(1),
  wallId: z.string().min(1),
  type: z.enum(['door', 'double-door', 'sliding-door', 'window', 'archway', 'ventilation']),
  offset: z.number().nonnegative(),
  width: z.number().positive(),
  height: z.number().positive(),
  sillHeight: z.number().nonnegative(),
  swingDirection: z.enum(['in', 'out', 'left', 'right', 'none']).optional(),
  frameMaterial: z.string().optional(),
  panelMaterial: z.string().optional(),
});

export const SlabSchema = z.object({
  id: z.string().min(1),
  levelId: z.string().min(1),
  elevation: z.number(),
  thickness: z.number().positive(),
  outerPolygon: z.array(Point2DSchema).min(3),
  cutouts: z.array(z.array(Point2DSchema).min(3)),
  topMaterial: z.string().min(1),
  bottomMaterial: z.string().min(1),
});

export const StairFlightSchema = z.object({
  id: z.string().min(1),
  startX: z.number(),
  startZ: z.number(),
  endX: z.number(),
  endZ: z.number(),
  width: z.number().positive(),
  bottomY: z.number(),
  topY: z.number(),
  risers: z.number().int().positive(),
  treadDepth: z.number().positive(),
  direction: z.enum(['posZ', 'negZ', 'posX', 'negX']),
});

export const StairLandingSchema = z.object({
  id: z.string().min(1),
  zone: RectZoneSchema,
  elevation: z.number(),
  thickness: z.number().positive(),
});

export const StaircaseSchema = z.object({
  id: z.string().min(1),
  fromLevelId: z.string().min(1),
  toLevelId: z.string().min(1),
  bayZone: RectZoneSchema,
  flights: z.array(StairFlightSchema).min(1),
  landings: z.array(StairLandingSchema),
  guardrailHeight: z.number().positive(),
});

export const FurnitureSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  roomId: z.string().min(1),
  levelId: z.string().min(1),
  position: z.tuple([z.number(), z.number(), z.number()]),
  rotationY: z.number(),
  size: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
  material: z.string().optional(),
  accentMaterial: z.string().optional(),
  collidable: z.boolean(),
});

export const MaterialDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  roughness: z.number().min(0).max(1),
  metalness: z.number().min(0).max(1),
  opacity: z.number().min(0).max(1).optional(),
  transparent: z.boolean().optional(),
  textureType: z.enum(['plaster', 'wood-teak', 'wood-oak', 'marble', 'stone', 'tile', 'grass', 'asphalt', 'pavers', 'fabric', 'solar', 'none']).optional(),
  textureRepeat: z.tuple([z.number().positive(), z.number().positive()]).optional(),
});

export const HouseConfigSchema = z.object({
  project: z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    product: z.string().min(1),
    company: z.string().min(1),
    version: z.string().min(1),
    checksum: z.string().optional(),
  }),
  site: z.object({
    plotWidth: z.number().positive(),
    plotDepth: z.number().positive(),
    buildingWidth: z.number().positive(),
    buildingDepth: z.number().positive(),
    frontSetback: z.number().nonnegative(),
    rearSetback: z.number().nonnegative(),
    leftSetback: z.number().nonnegative(),
    rightSetback: z.number().nonnegative(),
    facing: z.enum(['east', 'west', 'north', 'south']),
  }),
  levels: z.array(LevelSchema).min(1),
  rooms: z.array(RoomSchema).min(1),
  walls: z.array(WallSchema).min(1),
  openings: z.array(OpeningSchema),
  slabs: z.array(SlabSchema).min(1),
  stairs: z.array(StaircaseSchema),
  furniture: z.array(FurnitureSchema),
  materials: z.array(MaterialDefSchema).min(1),
});

/**
 * Validates structural integrity beyond basic schema types:
 * - Every opening fits within its parent wall length and height.
 * - Every room spawn point is inside its room zone.
 * - Every stair connects valid levels.
 */
export function validateHouseConfig(config: unknown) {
  const parsed = HouseConfigSchema.parse(config);
  const wallMap = new Map(parsed.walls.map((w) => [w.id, w]));
  const levelIds = new Set(parsed.levels.map((l) => l.id));

  for (const op of parsed.openings) {
    const wall = wallMap.get(op.wallId);
    if (!wall) {
      throw new Error(`Opening ${op.id} references missing wall ${op.wallId}`);
    }
    const wallLen = Math.hypot(wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]);
    if (op.offset + op.width > wallLen + 0.01) {
      throw new Error(`Opening ${op.id} (${op.offset} + ${op.width}) exceeds wall ${wall.id} length (${wallLen})`);
    }
    if (op.sillHeight + op.height > wall.height + 0.01) {
      throw new Error(`Opening ${op.id} (${op.sillHeight} + ${op.height}) exceeds wall ${wall.id} height (${wall.height})`);
    }
  }

  for (const room of parsed.rooms) {
    if (!levelIds.has(room.levelId)) {
      throw new Error(`Room ${room.id} references missing level ${room.levelId}`);
    }
    if (!room.isVoid) {
      const [rx, rz, rw, rd] = room.zone;
      const [sx, , sz] = room.spawnPoint;
      if (sx < rx || sx > rx + rw || sz < rz || sz > rz + rd) {
        throw new Error(`Room ${room.id} spawnPoint [${sx}, ${sz}] is outside room zone [${rx}, ${rz}, ${rw}, ${rd}]`);
      }
    }
  }

  for (const stair of parsed.stairs) {
    if (!levelIds.has(stair.fromLevelId) || !levelIds.has(stair.toLevelId)) {
      throw new Error(`Stair ${stair.id} references invalid level`);
    }
  }

  return parsed;
}
