import { HouseConfig } from '../types/house';
import { AURELIA_MATERIALS } from './materialsData';
import { validateHouseConfig } from '../schemas/houseSchema';
import { computeConfigChecksum } from '../utils/checksum';

const EXT_WALL = 0.75; // 9 inches
const INT_WALL = 0.375; // 4.5 inches

const rawConfig: HouseConfig = {
  project: {
    id: 'VMK-VILLA-001',
    name: 'The Aurelia Villa',
    product: 'VMAKITEC ArchViz 3D',
    company: 'VMAKITEC Services and Tech Solutions',
    version: '1.0.0',
  },
  site: {
    plotWidth: 50,
    plotDepth: 70,
    buildingWidth: 40,
    buildingDepth: 45,
    frontSetback: 15,
    rearSetback: 10,
    leftSetback: 5,
    rightSetback: 5,
    facing: 'east',
  },
  levels: [
    {
      id: 'ground',
      name: 'Ground Floor',
      shortName: 'GF',
      elevation: 1.5,
      ceilingElevation: 12.5,
      clearHeight: 11.0,
      slabThickness: 1.5,
      dollhouseCutOffset: 8.5,
    },
    {
      id: 'first',
      name: 'First Floor',
      shortName: '1F',
      elevation: 13.0,
      ceilingElevation: 23.0,
      clearHeight: 10.0,
      slabThickness: 0.5,
      dollhouseCutOffset: 8.0,
    },
    {
      id: 'roof',
      name: 'Roof Terrace',
      shortName: 'RF',
      elevation: 23.5,
      ceilingElevation: 32.0,
      clearHeight: 8.5,
      slabThickness: 0.5,
      dollhouseCutOffset: 7.5,
    },
  ],
  rooms: [
    // ================= GROUND FLOOR =================
    {
      id: 'gf-living',
      name: 'Double-Height Living',
      levelId: 'ground',
      category: 'living',
      zone: [0, 0, 15, 18],
      floorMaterial: 'marble-floor',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 248.4,
      finishedDimensions: "14'-0\" × 17'-9\"",
      spawnPoint: [7.5, 1.5, 9.0],
      furnitureSummary: 'Sectional sofa, 2 accent armchairs, coffee table, area rug, TV console, chandelier',
    },
    {
      id: 'gf-foyer',
      name: 'Entrance Foyer',
      levelId: 'ground',
      category: 'circulation',
      zone: [15, 0, 10, 12],
      floorMaterial: 'marble-floor',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 106.5,
      finishedDimensions: "9'-7\" × 11'-1\"",
      spawnPoint: [20.0, 1.5, 6.0],
      furnitureSummary: 'Wooden main double door, entry console, decorative mirror, indoor planter',
    },
    {
      id: 'gf-formal-lounge',
      name: 'Formal Lounge',
      levelId: 'ground',
      category: 'living',
      zone: [25, 0, 15, 18],
      floorMaterial: 'marble-floor',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 244.0,
      finishedDimensions: "14'-0\" × 17'-5\"",
      spawnPoint: [32.5, 1.5, 9.0],
      furnitureSummary: '3-seater sofa, 2 armchairs, coffee table, rug, side console',
    },
    {
      id: 'gf-family-lounge',
      name: 'Family Lounge',
      levelId: 'ground',
      category: 'living',
      zone: [0, 18, 15, 12],
      floorMaterial: 'marble-floor',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 165.0,
      finishedDimensions: "14'-0\" × 11'-9\"",
      spawnPoint: [7.5, 1.5, 24.0],
      furnitureSummary: 'Lounge sofa, coffee table, TV console, bookshelf',
    },
    {
      id: 'gf-stair',
      name: 'Stair & Circulation',
      levelId: 'ground',
      category: 'circulation',
      zone: [15, 12, 10, 18],
      floorMaterial: 'marble-floor',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 168.0,
      finishedDimensions: "9'-7\" × 17'-6\"",
      spawnPoint: [20.0, 1.5, 13.5],
      furnitureSummary: 'Dog-legged staircase to First Floor (20 risers) with glass & teak balustrade',
    },
    {
      id: 'gf-dining',
      name: 'Dining Room',
      levelId: 'ground',
      category: 'living',
      zone: [25, 18, 15, 12],
      floorMaterial: 'marble-floor',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 165.0,
      finishedDimensions: "14'-0\" × 11'-9\"",
      spawnPoint: [32.5, 1.5, 24.0],
      furnitureSummary: '6-seater dining table, 6 dining chairs, pendant lights, crockery cabinet',
    },
    {
      id: 'gf-guest-bed',
      name: 'Guest Bedroom',
      levelId: 'ground',
      category: 'bedroom',
      zone: [0, 30, 15, 15],
      floorMaterial: 'oak-wood',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 196.0,
      finishedDimensions: "14'-0\" × 14'-0\"",
      spawnPoint: [7.5, 1.5, 37.5],
      furnitureSummary: 'Queen bed, 2 bedside tables, wardrobe, study desk & chair',
    },
    {
      id: 'gf-utility',
      name: 'Utility',
      levelId: 'ground',
      category: 'service',
      zone: [15, 30, 10, 7],
      floorMaterial: 'bathroom-tile',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 61.5,
      finishedDimensions: "9'-7\" × 6'-5\"",
      spawnPoint: [20.0, 1.5, 33.5],
      furnitureSummary: 'Washing machine, utility sink, storage shelves',
    },
    {
      id: 'gf-guest-bath',
      name: 'Guest Bathroom',
      levelId: 'ground',
      category: 'bathroom',
      zone: [15, 37, 10, 8],
      floorMaterial: 'bathroom-tile',
      wallMaterial: 'ceramic-tile',
      netAreaSqFt: 68.0,
      finishedDimensions: "9'-7\" × 7'-1\"",
      spawnPoint: [20.0, 1.5, 41.0],
      furnitureSummary: 'WC, vanity with mirror, glass-partitioned shower',
    },
    {
      id: 'gf-kitchen',
      name: 'Kitchen',
      levelId: 'ground',
      category: 'kitchen',
      zone: [25, 30, 15, 15],
      floorMaterial: 'ceramic-tile',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 196.0,
      finishedDimensions: "14'-0\" × 14'-0\"",
      spawnPoint: [30.0, 1.5, 36.0],
      furnitureSummary: 'Modular L-counter, kitchen island, refrigerator, stove & chimney, sink',
    },

    // ================= FIRST FLOOR =================
    {
      id: 'ff-void',
      name: 'Open-to-Below Void',
      levelId: 'first',
      category: 'void',
      zone: [0, 0, 15, 18],
      floorMaterial: 'glass-arch',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 248.4,
      finishedDimensions: "14'-0\" × 17'-9\"",
      spawnPoint: [7.5, 13.0, 22.0], // Safe spawn in adjacent family lounge if clicked
      furnitureSummary: 'Double-height volume overlooking Ground Floor Living Room',
      isVoid: true,
    },
    {
      id: 'ff-balcony',
      name: 'Front Balcony',
      levelId: 'first',
      category: 'outdoor',
      zone: [15, 0, 25, 6],
      floorMaterial: 'terrace-paver',
      wallMaterial: 'warm-white-plaster',
      netAreaSqFt: 138.0,
      finishedDimensions: "24'-0\" × 5'-9\"",
      spawnPoint: [22.0, 13.0, 3.0],
      furnitureSummary: 'Toughened glass railing, 2 outdoor lounge chairs, side table, planters',
      isOutdoor: true,
    },
    {
      id: 'ff-passage',
      name: 'Upper Passage',
      levelId: 'first',
      category: 'circulation',
      zone: [15, 6, 10, 6],
      floorMaterial: 'marble-floor',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 54.0,
      finishedDimensions: "9'-7\" × 5'-7\"",
      spawnPoint: [20.0, 13.0, 9.0],
      furnitureSummary: 'Balcony sliding door access, circulation to Master Suite and Staircase',
    },
    {
      id: 'ff-master-bed',
      name: 'Master Bedroom',
      levelId: 'first',
      category: 'bedroom',
      zone: [25, 6, 15, 12],
      floorMaterial: 'oak-wood',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 162.0,
      finishedDimensions: "14'-0\" × 11'-7\"",
      spawnPoint: [30.0, 13.0, 12.0],
      furnitureSummary: 'King bed with upholstered headboard, 2 bedside tables, TV console, balcony access',
    },
    {
      id: 'ff-stair',
      name: 'Stair & Landing',
      levelId: 'first',
      category: 'circulation',
      zone: [15, 12, 10, 18],
      floorMaterial: 'marble-floor',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 168.0,
      finishedDimensions: "9'-7\" × 17'-6\"",
      spawnPoint: [20.0, 13.0, 13.5],
      furnitureSummary: 'Staircase landing from Ground Floor & flight up to Roof Terrace (18 risers)',
    },
    {
      id: 'ff-family-lounge',
      name: 'Upper Family Lounge',
      levelId: 'first',
      category: 'living',
      zone: [0, 18, 15, 12],
      floorMaterial: 'oak-wood',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 162.0,
      finishedDimensions: "14'-0\" × 11'-7\"",
      spawnPoint: [7.5, 13.0, 24.0],
      furnitureSummary: 'Sofa, coffee table, glass railing overlooking Double-Height Living',
    },
    {
      id: 'ff-dressing',
      name: 'Walk-in Dressing',
      levelId: 'first',
      category: 'service',
      zone: [25, 18, 15, 6],
      floorMaterial: 'oak-wood',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 78.0,
      finishedDimensions: "14'-0\" × 5'-7\"",
      spawnPoint: [32.5, 13.0, 21.0],
      furnitureSummary: 'Full-height wardrobes, dressing table with mirror',
    },
    {
      id: 'ff-master-bath',
      name: 'Master Bathroom',
      levelId: 'first',
      category: 'bathroom',
      zone: [25, 24, 15, 6],
      floorMaterial: 'bathroom-tile',
      wallMaterial: 'ceramic-tile',
      netAreaSqFt: 78.0,
      finishedDimensions: "14'-0\" × 5'-7\"",
      spawnPoint: [32.5, 13.0, 27.0],
      furnitureSummary: 'Double vanity, WC, glass-enclosed rain shower',
    },
    {
      id: 'ff-bed-3',
      name: 'Bedroom 3',
      levelId: 'first',
      category: 'bedroom',
      zone: [0, 30, 15, 15],
      floorMaterial: 'oak-wood',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 196.0,
      finishedDimensions: "14'-0\" × 14'-0\"",
      spawnPoint: [7.5, 13.0, 37.5],
      furnitureSummary: 'Queen bed, wardrobe, study desk & chair, bedside tables',
    },
    {
      id: 'ff-rear-passage',
      name: 'Rear Passage',
      levelId: 'first',
      category: 'circulation',
      zone: [15, 30, 10, 7],
      floorMaterial: 'marble-floor',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 61.5,
      finishedDimensions: "9'-7\" × 6'-5\"",
      spawnPoint: [20.0, 13.0, 33.5],
      furnitureSummary: 'Connects Bedroom 3, Bedroom 4, Common Bathroom, and Staircase',
    },
    {
      id: 'ff-common-bath',
      name: 'Common Bathroom',
      levelId: 'first',
      category: 'bathroom',
      zone: [15, 37, 10, 8],
      floorMaterial: 'bathroom-tile',
      wallMaterial: 'ceramic-tile',
      netAreaSqFt: 68.0,
      finishedDimensions: "9'-7\" × 7'-1\"",
      spawnPoint: [20.0, 13.0, 41.0],
      furnitureSummary: 'WC, vanity with mirror, glass shower enclosure',
    },
    {
      id: 'ff-bed-4',
      name: 'Bedroom 4',
      levelId: 'first',
      category: 'bedroom',
      zone: [25, 30, 15, 15],
      floorMaterial: 'oak-wood',
      wallMaterial: 'interior-paint',
      netAreaSqFt: 196.0,
      finishedDimensions: "14'-0\" × 14'-0\"",
      spawnPoint: [32.5, 13.0, 37.5],
      furnitureSummary: 'Queen bed, wardrobe, study desk & chair, bedside tables',
    },

    // ================= ROOF TERRACE =================
    {
      id: 'rf-open-terrace',
      name: 'Open Terrace',
      levelId: 'roof',
      category: 'outdoor',
      zone: [0, 0, 15, 18],
      floorMaterial: 'terrace-paver',
      wallMaterial: 'warm-white-plaster',
      netAreaSqFt: 256.0,
      finishedDimensions: "14'-3\" × 18'-0\"",
      spawnPoint: [7.5, 23.5, 9.0],
      furnitureSummary: 'Open walkable terrace with parapet & outdoor lounge seating',
      isOutdoor: true,
    },
    {
      id: 'rf-pergola',
      name: 'Pergola Lounge',
      levelId: 'roof',
      category: 'outdoor',
      zone: [25, 0, 15, 15],
      floorMaterial: 'teak-wood',
      wallMaterial: 'warm-white-plaster',
      netAreaSqFt: 210.0,
      finishedDimensions: "14'-3\" × 14'-9\"",
      spawnPoint: [32.5, 23.5, 7.5],
      furnitureSummary: 'Modern teak pergola, outdoor sofa, outdoor dining table & chairs',
      isOutdoor: true,
    },
    {
      id: 'rf-stair-enclosure',
      name: 'Stair Enclosure',
      levelId: 'roof',
      category: 'circulation',
      zone: [15, 12, 10, 18],
      floorMaterial: 'marble-floor',
      wallMaterial: 'warm-white-plaster',
      netAreaSqFt: 162.0,
      finishedDimensions: "9'-3\" × 17'-3\"",
      spawnPoint: [20.0, 23.5, 13.5],
      furnitureSummary: 'Staircase headroom enclosure with roof access door',
    },
    {
      id: 'rf-garden',
      name: 'Rooftop Garden',
      levelId: 'roof',
      category: 'outdoor',
      zone: [0, 30, 15, 12],
      floorMaterial: 'grass-lawn',
      wallMaterial: 'warm-white-plaster',
      netAreaSqFt: 170.0,
      finishedDimensions: "14'-3\" × 12'-0\"",
      spawnPoint: [7.5, 23.5, 36.0],
      furnitureSummary: 'Raised planters, manicured rooftop turf, greenery',
      isOutdoor: true,
    },
    {
      id: 'rf-service',
      name: 'Water Tank & Service',
      levelId: 'roof',
      category: 'service',
      zone: [15, 37, 10, 8],
      floorMaterial: 'concrete-slab',
      wallMaterial: 'charcoal-panel',
      netAreaSqFt: 72.0,
      finishedDimensions: "9'-3\" × 7'-6\"",
      spawnPoint: [20.0, 23.5, 38.0],
      furnitureSummary: 'Screened overhead water tank & HVAC outdoor condenser units',
      isOutdoor: true,
    },
    {
      id: 'rf-solar',
      name: 'Solar Panel Zone',
      levelId: 'roof',
      category: 'service',
      zone: [25, 35, 15, 10],
      floorMaterial: 'terrace-paver',
      wallMaterial: 'warm-white-plaster',
      netAreaSqFt: 140.0,
      finishedDimensions: "14'-3\" × 9'-6\"",
      spawnPoint: [26.0, 23.5, 36.0],
      furnitureSummary: '6.0 kW tilted monocrystalline solar photovoltaic array',
      isOutdoor: true,
    },
  ],

  slabs: [
    // Ground floor plinth + finished slab
    {
      id: 'slab-ground',
      levelId: 'ground',
      elevation: 1.5,
      thickness: 1.5,
      outerPolygon: [
        [0, 0],
        [40, 0],
        [40, 45],
        [0, 45],
      ],
      cutouts: [],
      topMaterial: 'marble-floor',
      bottomMaterial: 'concrete-slab',
    },
    // First floor slab with Double-Height Void & Stairwell cutout
    {
      id: 'slab-first',
      levelId: 'first',
      elevation: 13.0,
      thickness: 0.5,
      outerPolygon: [
        [0, 0],
        [40, 0],
        [40, 45],
        [0, 45],
      ],
      cutouts: [
        // Double-height living void [0, 0, 15, 18]
        [
          [0, 0],
          [15, 0],
          [15, 18],
          [0, 18],
        ],
        // Stairwell opening [15.2, 15.0, 6.4, 12.0] leaving X=21.6..25.0 (3.4 ft) gallery & Z=27..30 (3.0 ft) rear landing
        [
          [15.2, 15.0],
          [21.6, 15.0],
          [21.6, 27.0],
          [15.2, 27.0],
        ],
      ],
      topMaterial: 'oak-wood',
      bottomMaterial: 'interior-paint',
    },
    // Roof terrace slab with Stairwell cutout
    {
      id: 'slab-roof',
      levelId: 'roof',
      elevation: 23.5,
      thickness: 0.5,
      outerPolygon: [
        [0, 0],
        [40, 0],
        [40, 45],
        [0, 45],
      ],
      cutouts: [
        // Roof stairwell opening [15.2, 15.0, 6.4, 12.0]
        [
          [15.2, 15.0],
          [21.6, 15.0],
          [21.6, 27.0],
          [15.2, 27.0],
        ],
      ],
      topMaterial: 'terrace-paver',
      bottomMaterial: 'interior-paint',
    },
    // Stair enclosure roof cap
    {
      id: 'slab-stair-roof',
      levelId: 'roof',
      elevation: 32.0,
      thickness: 0.5,
      outerPolygon: [
        [15, 12],
        [25, 12],
        [25, 30],
        [15, 30],
      ],
      cutouts: [],
      topMaterial: 'concrete-slab',
      bottomMaterial: 'interior-paint',
    },
  ],

  walls: [
    // ================= GROUND FLOOR EXTERIOR =================
    // Front (Z=0): Double-height living glazing section (height 21.5 spans GF+FF!)
    { id: 'gf-ext-front-living', levelId: 'ground', start: [0, 0], end: [15, 0], thickness: EXT_WALL, height: 21.5, interiorMaterial: 'interior-paint', exteriorMaterial: 'charcoal-panel', isExterior: true },
    { id: 'gf-ext-front-foyer', levelId: 'ground', start: [15, 0], end: [25, 0], thickness: EXT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },
    { id: 'gf-ext-front-lounge', levelId: 'ground', start: [25, 0], end: [40, 0], thickness: EXT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },

    // Rear (Z=45)
    { id: 'gf-ext-rear', levelId: 'ground', start: [0, 45], end: [40, 45], thickness: EXT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },

    // Left (X=0): Double-height living section (height 21.5) + rear section (height 11.0)
    { id: 'gf-ext-left-living', levelId: 'ground', start: [0, 0], end: [0, 18], thickness: EXT_WALL, height: 21.5, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },
    { id: 'gf-ext-left-rear', levelId: 'ground', start: [0, 18], end: [0, 45], thickness: EXT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },

    // Right (X=40)
    { id: 'gf-ext-right', levelId: 'ground', start: [40, 0], end: [40, 45], thickness: EXT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },

    // ================= GROUND FLOOR INTERIOR =================
    { id: 'gf-int-x15-front', levelId: 'ground', start: [15, 0], end: [15, 18], thickness: INT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'gf-int-x15-mid', levelId: 'ground', start: [15, 18], end: [15, 30], thickness: INT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'gf-int-x15-rear', levelId: 'ground', start: [15, 30], end: [15, 45], thickness: INT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },

    { id: 'gf-int-x25-front', levelId: 'ground', start: [25, 0], end: [25, 18], thickness: INT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'gf-int-x25-mid', levelId: 'ground', start: [25, 18], end: [25, 30], thickness: INT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'gf-int-x25-rear', levelId: 'ground', start: [25, 30], end: [25, 45], thickness: INT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },

    { id: 'gf-int-z12-foyer', levelId: 'ground', start: [15, 12], end: [25, 12], thickness: INT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'gf-int-z18-dining', levelId: 'ground', start: [25, 18], end: [40, 18], thickness: INT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'gf-int-z30-all', levelId: 'ground', start: [0, 30], end: [40, 30], thickness: INT_WALL, height: 11.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'gf-int-z37-bath', levelId: 'ground', start: [15, 37], end: [25, 37], thickness: INT_WALL, height: 11.0, interiorMaterial: 'ceramic-tile', exteriorMaterial: 'interior-paint', isExterior: false },

    // ================= FIRST FLOOR EXTERIOR =================
    // Note: Front balcony is open at Z=0..6, so actual enclosed front wall is at Z=6 (X=15..40)
    { id: 'ff-ext-front-z6', levelId: 'first', start: [15, 6], end: [40, 6], thickness: EXT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'charcoal-panel', isExterior: true },
    { id: 'ff-ext-rear', levelId: 'first', start: [0, 45], end: [40, 45], thickness: EXT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },
    { id: 'ff-ext-left-rear', levelId: 'first', start: [0, 18], end: [0, 45], thickness: EXT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },
    { id: 'ff-ext-right', levelId: 'first', start: [40, 6], end: [40, 45], thickness: EXT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },

    // ================= FIRST FLOOR INTERIOR =================
    // Void edge wall along X=15 from Z=6..18 (with opening to void/balcony)
    { id: 'ff-int-x15-front', levelId: 'first', start: [15, 6], end: [15, 18], thickness: INT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'ff-int-x15-mid', levelId: 'first', start: [15, 18], end: [15, 30], thickness: INT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'ff-int-x15-rear', levelId: 'first', start: [15, 30], end: [15, 45], thickness: INT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },

    { id: 'ff-int-x25-front', levelId: 'first', start: [25, 6], end: [25, 30], thickness: INT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'ff-int-x25-rear', levelId: 'first', start: [25, 30], end: [25, 45], thickness: INT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },

    { id: 'ff-int-z12-passage', levelId: 'first', start: [15, 12], end: [25, 12], thickness: INT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'ff-int-z18-dressing', levelId: 'first', start: [25, 18], end: [40, 18], thickness: INT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'ff-int-z24-mbath', levelId: 'first', start: [25, 24], end: [40, 24], thickness: INT_WALL, height: 10.0, interiorMaterial: 'ceramic-tile', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'ff-int-z30-all', levelId: 'first', start: [0, 30], end: [40, 30], thickness: INT_WALL, height: 10.0, interiorMaterial: 'interior-paint', exteriorMaterial: 'interior-paint', isExterior: false },
    { id: 'ff-int-z37-cbath', levelId: 'first', start: [15, 37], end: [25, 37], thickness: INT_WALL, height: 10.0, interiorMaterial: 'ceramic-tile', exteriorMaterial: 'interior-paint', isExterior: false },

    // ================= ROOF PARAPETS & STAIR ENCLOSURE =================
    { id: 'rf-parapet-front', levelId: 'roof', start: [0, 0], end: [40, 0], thickness: EXT_WALL, height: 3.5, interiorMaterial: 'warm-white-plaster', exteriorMaterial: 'warm-white-plaster', isExterior: true, isParapet: true },
    { id: 'rf-parapet-rear', levelId: 'roof', start: [0, 45], end: [40, 45], thickness: EXT_WALL, height: 3.5, interiorMaterial: 'warm-white-plaster', exteriorMaterial: 'warm-white-plaster', isExterior: true, isParapet: true },
    { id: 'rf-parapet-left', levelId: 'roof', start: [0, 0], end: [0, 45], thickness: EXT_WALL, height: 3.5, interiorMaterial: 'warm-white-plaster', exteriorMaterial: 'warm-white-plaster', isExterior: true, isParapet: true },
    { id: 'rf-parapet-right', levelId: 'roof', start: [40, 0], end: [40, 45], thickness: EXT_WALL, height: 3.5, interiorMaterial: 'warm-white-plaster', exteriorMaterial: 'warm-white-plaster', isExterior: true, isParapet: true },

    // Stair enclosure walls (height 8.5 ft up to Y=32.0)
    { id: 'rf-stair-front', levelId: 'roof', start: [15, 12], end: [25, 12], thickness: EXT_WALL, height: 8.5, interiorMaterial: 'interior-paint', exteriorMaterial: 'charcoal-panel', isExterior: true },
    { id: 'rf-stair-rear', levelId: 'roof', start: [15, 30], end: [25, 30], thickness: EXT_WALL, height: 8.5, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },
    { id: 'rf-stair-left', levelId: 'roof', start: [15, 12], end: [15, 30], thickness: EXT_WALL, height: 8.5, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },
    { id: 'rf-stair-right', levelId: 'roof', start: [25, 12], end: [25, 30], thickness: EXT_WALL, height: 8.5, interiorMaterial: 'interior-paint', exteriorMaterial: 'warm-white-plaster', isExterior: true },
  ],

  openings: [
    // ================= GROUND FLOOR OPENINGS =================
    // Double-height curtain wall on front living
    { id: 'op-dh-front', wallId: 'gf-ext-front-living', type: 'window', offset: 1.0, width: 13.0, height: 19.5, sillHeight: 0.75, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    // Tall accent window on left living
    { id: 'op-dh-left', wallId: 'gf-ext-left-living', type: 'window', offset: 6.5, width: 4.5, height: 18.0, sillHeight: 2.0, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    // Main wooden entrance double door
    { id: 'op-main-door', wallId: 'gf-ext-front-foyer', type: 'double-door', offset: 2.5, width: 5.0, height: 8.5, sillHeight: 0.0, swingDirection: 'in', frameMaterial: 'metal-black', panelMaterial: 'teak-wood' },
    // Formal lounge front window
    { id: 'op-gf-lounge-front', wallId: 'gf-ext-front-lounge', type: 'window', offset: 3.0, width: 9.0, height: 7.0, sillHeight: 2.0, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    // Formal lounge right window
    { id: 'op-gf-lounge-right', wallId: 'gf-ext-right', type: 'window', offset: 5.0, width: 8.0, height: 6.5, sillHeight: 2.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    // Dining right window
    { id: 'op-gf-dining-right', wallId: 'gf-ext-right', type: 'window', offset: 20.5, width: 7.0, height: 6.5, sillHeight: 2.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    // Kitchen right window
    { id: 'op-gf-kitchen-right', wallId: 'gf-ext-right', type: 'window', offset: 35.0, width: 5.0, height: 4.5, sillHeight: 3.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    // Rear windows & service door
    { id: 'op-gf-guest-rear', wallId: 'gf-ext-rear', type: 'window', offset: 4.5, width: 6.0, height: 5.5, sillHeight: 3.0, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-gf-bath-vent', wallId: 'gf-ext-rear', type: 'ventilation', offset: 18.5, width: 3.0, height: 2.5, sillHeight: 6.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-gf-kitchen-door', wallId: 'gf-ext-rear', type: 'door', offset: 26.5, width: 3.0, height: 7.5, sillHeight: 0.0, swingDirection: 'out', frameMaterial: 'metal-black', panelMaterial: 'teak-wood' },
    { id: 'op-gf-kitchen-rear', wallId: 'gf-ext-rear', type: 'window', offset: 32.0, width: 5.5, height: 4.5, sillHeight: 3.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    // Left rear windows (Family lounge & Guest bed)
    { id: 'op-gf-family-left', wallId: 'gf-ext-left-rear', type: 'window', offset: 3.5, width: 5.0, height: 5.5, sillHeight: 3.0, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-gf-guest-left', wallId: 'gf-ext-left-rear', type: 'window', offset: 16.5, width: 6.0, height: 5.5, sillHeight: 3.0, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },

    // Ground floor interior passages & doors
    { id: 'op-gf-arch-living-foyer', wallId: 'gf-int-x15-front', type: 'archway', offset: 2.0, width: 8.0, height: 9.5, sillHeight: 0.0 },
    { id: 'op-gf-arch-family-stair', wallId: 'gf-int-x15-mid', type: 'archway', offset: 2.5, width: 7.0, height: 9.0, sillHeight: 0.0 },
    { id: 'op-gf-door-guest-bath', wallId: 'gf-int-x15-rear', type: 'door', offset: 9.5, width: 2.75, height: 7.5, sillHeight: 0.0, swingDirection: 'in', panelMaterial: 'oak-wood' },
    { id: 'op-gf-arch-foyer-lounge', wallId: 'gf-int-x25-front', type: 'archway', offset: 2.5, width: 7.0, height: 9.5, sillHeight: 0.0 },
    { id: 'op-gf-arch-stair-dining', wallId: 'gf-int-x25-mid', type: 'archway', offset: 2.25, width: 7.5, height: 9.0, sillHeight: 0.0 },
    { id: 'op-gf-door-utility', wallId: 'gf-int-x25-rear', type: 'door', offset: 2.0, width: 3.0, height: 7.5, sillHeight: 0.0, swingDirection: 'in', panelMaterial: 'oak-wood' },
    { id: 'op-gf-arch-foyer-stair', wallId: 'gf-int-z12-foyer', type: 'archway', offset: 1.25, width: 7.5, height: 9.5, sillHeight: 0.0 },
    { id: 'op-gf-arch-lounge-dining', wallId: 'gf-int-z18-dining', type: 'archway', offset: 2.5, width: 10.0, height: 9.5, sillHeight: 0.0 },
    { id: 'op-gf-door-guest-bed', wallId: 'gf-int-z30-all', type: 'door', offset: 10.5, width: 3.25, height: 7.5, sillHeight: 0.0, swingDirection: 'in', panelMaterial: 'teak-wood' },
    { id: 'op-gf-arch-dining-kitchen', wallId: 'gf-int-z30-all', type: 'archway', offset: 27.5, width: 10.0, height: 9.0, sillHeight: 0.0 },

    // ================= FIRST FLOOR OPENINGS =================
    { id: 'op-ff-balcony-passage', wallId: 'ff-ext-front-z6', type: 'sliding-door', offset: 2.0, width: 6.0, height: 8.0, sillHeight: 0.0, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-balcony-master', wallId: 'ff-ext-front-z6', type: 'sliding-door', offset: 13.5, width: 8.0, height: 8.0, sillHeight: 0.0, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-master-right', wallId: 'ff-ext-right', type: 'window', offset: 3.0, width: 6.0, height: 5.5, sillHeight: 2.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-mbath-right', wallId: 'ff-ext-right', type: 'ventilation', offset: 19.5, width: 3.0, height: 2.5, sillHeight: 5.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-bed4-right', wallId: 'ff-ext-right', type: 'window', offset: 28.5, width: 6.0, height: 5.5, sillHeight: 2.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-bed3-rear', wallId: 'ff-ext-rear', type: 'window', offset: 4.5, width: 6.0, height: 5.5, sillHeight: 2.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-cbath-rear', wallId: 'ff-ext-rear', type: 'ventilation', offset: 18.5, width: 3.0, height: 2.5, sillHeight: 5.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-bed4-rear', wallId: 'ff-ext-rear', type: 'window', offset: 29.5, width: 6.0, height: 5.5, sillHeight: 2.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-family-left', wallId: 'ff-ext-left-rear', type: 'window', offset: 3.5, width: 5.0, height: 5.5, sillHeight: 2.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-bed3-left', wallId: 'ff-ext-left-rear', type: 'window', offset: 16.5, width: 6.0, height: 5.5, sillHeight: 2.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },

    // First floor interior doors, overlook glazing & passages
    { id: 'op-ff-win-void-passage', wallId: 'ff-int-x15-front', type: 'window', offset: 1.0, width: 5.0, height: 5.5, sillHeight: 3.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-win-stair-family', wallId: 'ff-int-x15-mid', type: 'window', offset: 0.5, width: 8.0, height: 5.5, sillHeight: 3.5, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
    { id: 'op-ff-arch-stair-family', wallId: 'ff-int-x15-mid', type: 'archway', offset: 9.0, width: 3.0, height: 8.5, sillHeight: 0.0 },
    { id: 'op-ff-door-bed3', wallId: 'ff-int-z30-all', type: 'door', offset: 10.5, width: 3.25, height: 7.5, sillHeight: 0.0, swingDirection: 'in', panelMaterial: 'teak-wood' },
    { id: 'op-ff-door-cbath', wallId: 'ff-int-z37-cbath', type: 'door', offset: 1.0, width: 2.75, height: 7.5, sillHeight: 0.0, swingDirection: 'in', panelMaterial: 'oak-wood' },
    { id: 'op-ff-door-bed4', wallId: 'ff-int-x25-rear', type: 'door', offset: 0.8, width: 3.25, height: 7.5, sillHeight: 0.0, swingDirection: 'in', panelMaterial: 'teak-wood' },
    { id: 'op-ff-arch-stair-rear', wallId: 'ff-int-z30-all', type: 'archway', offset: 16.5, width: 7.0, height: 8.5, sillHeight: 0.0 },
    { id: 'op-ff-arch-passage-stair', wallId: 'ff-int-z12-passage', type: 'archway', offset: 1.5, width: 7.0, height: 8.5, sillHeight: 0.0 },
    { id: 'op-ff-door-master', wallId: 'ff-int-x25-front', type: 'door', offset: 2.5, width: 3.5, height: 8.0, sillHeight: 0.0, swingDirection: 'in', panelMaterial: 'teak-wood' },
    { id: 'op-ff-arch-master-dressing', wallId: 'ff-int-z18-dressing', type: 'archway', offset: 5.5, width: 4.0, height: 8.0, sillHeight: 0.0 },
    { id: 'op-ff-door-master-bath', wallId: 'ff-int-z24-mbath', type: 'door', offset: 5.5, width: 2.75, height: 7.5, sillHeight: 0.0, swingDirection: 'in', panelMaterial: 'oak-wood' },

    // ================= ROOF STAIR ENCLOSURE =================
    { id: 'op-rf-stair-door', wallId: 'rf-stair-front', type: 'door', offset: 3.25, width: 3.5, height: 7.5, sillHeight: 0.0, swingDirection: 'out', frameMaterial: 'metal-black', panelMaterial: 'teak-wood' },
    { id: 'op-rf-stair-win', wallId: 'rf-stair-rear', type: 'window', offset: 2.5, width: 5.0, height: 4.0, sillHeight: 3.0, frameMaterial: 'metal-black', panelMaterial: 'glass-arch' },
  ],

  stairs: [
    {
      id: 'stair-gf-ff',
      fromLevelId: 'ground',
      toLevelId: 'first',
      bayZone: [15, 12, 10, 18],
      guardrailHeight: 3.5,
      flights: [
        {
          id: 'gf-ff-flight-1',
          startX: 15.3,
          startZ: 15.0,
          endX: 18.2,
          endZ: 24.0,
          width: 2.9,
          bottomY: 1.5,
          topY: 7.25,
          risers: 10,
          treadDepth: 0.9,
          direction: 'posZ',
        },
        {
          id: 'gf-ff-flight-2',
          startX: 18.6,
          startZ: 24.0,
          endX: 21.5,
          endZ: 15.0,
          width: 2.9,
          bottomY: 7.25,
          topY: 13.0,
          risers: 10,
          treadDepth: 0.9,
          direction: 'negZ',
        },
      ],
      landings: [
        {
          id: 'gf-ff-mid-landing',
          zone: [15.2, 24.0, 6.4, 3.8],
          elevation: 7.25,
          thickness: 0.5,
        },
      ],
    },
    {
      id: 'stair-ff-roof',
      fromLevelId: 'first',
      toLevelId: 'roof',
      bayZone: [15, 12, 10, 18],
      guardrailHeight: 3.5,
      flights: [
        {
          id: 'ff-rf-flight-1',
          startX: 15.3,
          startZ: 15.0,
          endX: 18.2,
          endZ: 23.1,
          width: 2.9,
          bottomY: 13.0,
          topY: 18.25,
          risers: 9,
          treadDepth: 0.9,
          direction: 'posZ',
        },
        {
          id: 'ff-rf-flight-2',
          startX: 18.6,
          startZ: 23.1,
          endX: 21.5,
          endZ: 15.0,
          width: 2.9,
          bottomY: 18.25,
          topY: 23.5,
          risers: 9,
          treadDepth: 0.9,
          direction: 'negZ',
        },
      ],
      landings: [
        {
          id: 'ff-rf-mid-landing',
          zone: [15.2, 23.1, 6.4, 3.8],
          elevation: 18.25,
          thickness: 0.5,
        },
      ],
    },
  ],

  furniture: [
    // ================= GROUND FLOOR FURNITURE =================
    // Double-Height Living [0, 0, 15, 18]
    { id: 'f-gf-liv-rug', type: 'rug', roomId: 'gf-living', levelId: 'ground', position: [7.5, 0.02, 9.5], rotationY: 0, size: [9.5, 0.05, 11.5], collidable: false },
    { id: 'f-gf-liv-sofa', type: 'sectional-sofa', roomId: 'gf-living', levelId: 'ground', position: [4.2, 0, 9.5], rotationY: Math.PI / 2, size: [8.5, 2.7, 5.5], collidable: true },
    { id: 'f-gf-liv-coffee', type: 'coffee-table', roomId: 'gf-living', levelId: 'ground', position: [7.8, 0, 9.5], rotationY: 0, size: [3.2, 1.4, 4.5], collidable: true },
    { id: 'f-gf-liv-chair1', type: 'armchair', roomId: 'gf-living', levelId: 'ground', position: [10.8, 0, 6.0], rotationY: -Math.PI * 0.65, size: [2.8, 2.7, 2.8], collidable: true },
    { id: 'f-gf-liv-chair2', type: 'armchair', roomId: 'gf-living', levelId: 'ground', position: [10.8, 0, 13.0], rotationY: -Math.PI * 0.35, size: [2.8, 2.7, 2.8], collidable: true },
    { id: 'f-gf-liv-tv', type: 'tv-console', roomId: 'gf-living', levelId: 'ground', position: [13.8, 0, 14.5], rotationY: -Math.PI / 2, size: [5.5, 2.0, 1.5], collidable: true },
    { id: 'f-gf-liv-plant', type: 'planter', roomId: 'gf-living', levelId: 'ground', position: [2.0, 0, 2.5], rotationY: 0, size: [1.6, 4.5, 1.6], collidable: true },
    { id: 'f-gf-liv-chand', type: 'chandelier', roomId: 'gf-living', levelId: 'ground', position: [7.5, 14.5, 9.0], rotationY: 0, size: [4.5, 6.5, 4.5], collidable: false },

    // Entrance Foyer [15, 0, 10, 12]
    { id: 'f-gf-foy-console', type: 'tv-console', roomId: 'gf-foyer', levelId: 'ground', position: [16.2, 0, 6.0], rotationY: Math.PI / 2, size: [4.0, 2.6, 1.2], collidable: true },
    { id: 'f-gf-foy-plant', type: 'planter', roomId: 'gf-foyer', levelId: 'ground', position: [23.6, 0, 1.8], rotationY: 0, size: [1.4, 3.8, 1.4], collidable: true },

    // Formal Lounge [25, 0, 15, 18]
    { id: 'f-gf-for-rug', type: 'rug', roomId: 'gf-formal-lounge', levelId: 'ground', position: [32.5, 0.02, 9.0], rotationY: 0, size: [9.0, 0.05, 10.0], collidable: false },
    { id: 'f-gf-for-sofa', type: 'sofa', roomId: 'gf-formal-lounge', levelId: 'ground', position: [36.8, 0, 9.0], rotationY: -Math.PI / 2, size: [7.5, 2.7, 3.2], collidable: true },
    { id: 'f-gf-for-coffee', type: 'coffee-table', roomId: 'gf-formal-lounge', levelId: 'ground', position: [32.8, 0, 9.0], rotationY: 0, size: [2.6, 1.4, 4.2], collidable: true },
    { id: 'f-gf-for-ch1', type: 'armchair', roomId: 'gf-formal-lounge', levelId: 'ground', position: [29.2, 0, 6.2], rotationY: Math.PI / 3, size: [2.7, 2.7, 2.7], collidable: true },
    { id: 'f-gf-for-ch2', type: 'armchair', roomId: 'gf-formal-lounge', levelId: 'ground', position: [29.2, 0, 11.8], rotationY: (Math.PI * 2) / 3, size: [2.7, 2.7, 2.7], collidable: true },

    // Family Lounge [0, 18, 15, 12]
    { id: 'f-gf-fam-sofa', type: 'sofa', roomId: 'gf-family-lounge', levelId: 'ground', position: [4.0, 0, 24.0], rotationY: Math.PI / 2, size: [7.0, 2.6, 3.0], collidable: true },
    { id: 'f-gf-fam-coffee', type: 'coffee-table', roomId: 'gf-family-lounge', levelId: 'ground', position: [7.5, 0, 24.0], rotationY: 0, size: [2.2, 1.3, 3.6], collidable: true },
    { id: 'f-gf-fam-book', type: 'bookshelf', roomId: 'gf-family-lounge', levelId: 'ground', position: [5.0, 0, 29.0], rotationY: Math.PI, size: [5.0, 7.0, 1.2], collidable: true },

    // Dining [25, 18, 15, 12]
    { id: 'f-gf-din-table', type: 'dining-table', roomId: 'gf-dining', levelId: 'ground', position: [32.5, 0, 24.0], rotationY: 0, size: [6.8, 2.5, 3.6], collidable: true },
    { id: 'f-gf-din-c1', type: 'dining-chair', roomId: 'gf-dining', levelId: 'ground', position: [30.5, 0, 21.6], rotationY: 0, size: [1.6, 3.0, 1.6], collidable: true },
    { id: 'f-gf-din-c2', type: 'dining-chair', roomId: 'gf-dining', levelId: 'ground', position: [32.5, 0, 21.6], rotationY: 0, size: [1.6, 3.0, 1.6], collidable: true },
    { id: 'f-gf-din-c3', type: 'dining-chair', roomId: 'gf-dining', levelId: 'ground', position: [34.5, 0, 21.6], rotationY: 0, size: [1.6, 3.0, 1.6], collidable: true },
    { id: 'f-gf-din-c4', type: 'dining-chair', roomId: 'gf-dining', levelId: 'ground', position: [30.5, 0, 26.4], rotationY: Math.PI, size: [1.6, 3.0, 1.6], collidable: true },
    { id: 'f-gf-din-c5', type: 'dining-chair', roomId: 'gf-dining', levelId: 'ground', position: [32.5, 0, 26.4], rotationY: Math.PI, size: [1.6, 3.0, 1.6], collidable: true },
    { id: 'f-gf-din-c6', type: 'dining-chair', roomId: 'gf-dining', levelId: 'ground', position: [34.5, 0, 26.4], rotationY: Math.PI, size: [1.6, 3.0, 1.6], collidable: true },
    { id: 'f-gf-din-pend', type: 'pendant-light', roomId: 'gf-dining', levelId: 'ground', position: [32.5, 7.5, 24.0], rotationY: 0, size: [4.5, 3.5, 1.2], collidable: false },

    // Guest Bedroom [0, 30, 15, 15]
    { id: 'f-gf-gb-bed', type: 'queen-bed', roomId: 'gf-guest-bed', levelId: 'ground', position: [5.5, 0, 39.5], rotationY: Math.PI, size: [5.5, 3.2, 6.8], collidable: true },
    { id: 'f-gf-gb-bs1', type: 'bedside-table', roomId: 'gf-guest-bed', levelId: 'ground', position: [2.0, 0, 42.2], rotationY: Math.PI, size: [1.6, 1.8, 1.5], collidable: true },
    { id: 'f-gf-gb-bs2', type: 'bedside-table', roomId: 'gf-guest-bed', levelId: 'ground', position: [9.0, 0, 42.2], rotationY: Math.PI, size: [1.6, 1.8, 1.5], collidable: true },
    { id: 'f-gf-gb-ward', type: 'wardrobe', roomId: 'gf-guest-bed', levelId: 'ground', position: [1.6, 0, 34.0], rotationY: Math.PI / 2, size: [6.0, 7.5, 2.0], collidable: true },
    { id: 'f-gf-gb-desk', type: 'study-desk', roomId: 'gf-guest-bed', levelId: 'ground', position: [12.2, 0, 34.5], rotationY: -Math.PI / 2, size: [4.2, 2.5, 2.0], collidable: true },

    // Utility [15, 30, 10, 7]
    { id: 'f-gf-ut-wash', type: 'washing-machine', roomId: 'gf-utility', levelId: 'ground', position: [17.0, 0, 35.2], rotationY: Math.PI, size: [2.2, 2.9, 2.2], collidable: true },
    { id: 'f-gf-ut-sink', type: 'sink', roomId: 'gf-utility', levelId: 'ground', position: [20.5, 0, 35.4], rotationY: Math.PI, size: [2.8, 2.9, 2.0], collidable: true },

    // Guest Bath [15, 37, 10, 8]
    { id: 'f-gf-gbath-wc', type: 'wc', roomId: 'gf-guest-bath', levelId: 'ground', position: [22.8, 0, 42.5], rotationY: -Math.PI / 2, size: [1.6, 2.6, 2.3], collidable: true },
    { id: 'f-gf-gbath-van', type: 'vanity', roomId: 'gf-guest-bath', levelId: 'ground', position: [19.5, 0, 38.4], rotationY: 0, size: [3.2, 2.8, 1.8], collidable: true },
    { id: 'f-gf-gbath-shw', type: 'shower', roomId: 'gf-guest-bath', levelId: 'ground', position: [17.2, 0, 42.8], rotationY: 0, size: [3.2, 7.0, 3.2], collidable: true },

    // Kitchen [25, 30, 15, 15]
    { id: 'f-gf-kit-cnt1', type: 'kitchen-counter', roomId: 'gf-kitchen', levelId: 'ground', position: [38.2, 0, 37.5], rotationY: -Math.PI / 2, size: [12.0, 3.0, 2.2], collidable: true },
    { id: 'f-gf-kit-stove', type: 'stove-chimney', roomId: 'gf-kitchen', levelId: 'ground', position: [38.2, 0, 37.5], rotationY: -Math.PI / 2, size: [3.0, 8.5, 2.2], collidable: true },
    { id: 'f-gf-kit-cnt2', type: 'kitchen-counter', roomId: 'gf-kitchen', levelId: 'ground', position: [34.5, 0, 43.2], rotationY: Math.PI, size: [7.5, 3.0, 2.2], collidable: true },
    { id: 'f-gf-kit-sink', type: 'sink', roomId: 'gf-kitchen', levelId: 'ground', position: [34.5, 0, 43.2], rotationY: Math.PI, size: [3.0, 3.0, 2.2], collidable: true },
    { id: 'f-gf-kit-fridge', type: 'refrigerator', roomId: 'gf-kitchen', levelId: 'ground', position: [26.8, 0, 40.5], rotationY: Math.PI / 2, size: [2.8, 6.2, 2.6], collidable: true },
    { id: 'f-gf-kit-isl', type: 'kitchen-island', roomId: 'gf-kitchen', levelId: 'ground', position: [32.2, 0, 36.5], rotationY: 0, size: [5.5, 3.0, 2.6], collidable: true },

    // ================= FIRST FLOOR FURNITURE =================
    // Front Balcony [15, 0, 25, 6]
    { id: 'f-ff-bal-c1', type: 'outdoor-chair', roomId: 'ff-balcony', levelId: 'first', position: [19.0, 0, 2.6], rotationY: Math.PI / 6, size: [2.2, 2.6, 2.2], collidable: true },
    { id: 'f-ff-bal-tbl', type: 'outdoor-table', roomId: 'ff-balcony', levelId: 'first', position: [21.5, 0, 2.6], rotationY: 0, size: [1.8, 1.6, 1.8], collidable: true },
    { id: 'f-ff-bal-c2', type: 'outdoor-chair', roomId: 'ff-balcony', levelId: 'first', position: [24.0, 0, 2.6], rotationY: -Math.PI / 6, size: [2.2, 2.6, 2.2], collidable: true },
    { id: 'f-ff-bal-pl1', type: 'planter', roomId: 'ff-balcony', levelId: 'first', position: [16.5, 0, 1.4], rotationY: 0, size: [1.4, 3.2, 1.4], collidable: true },
    { id: 'f-ff-bal-pl2', type: 'planter', roomId: 'ff-balcony', levelId: 'first', position: [38.2, 0, 1.4], rotationY: 0, size: [1.4, 3.2, 1.4], collidable: true },

    // Master Bedroom [25, 6, 15, 12]
    { id: 'f-ff-mb-bed', type: 'king-bed', roomId: 'ff-master-bed', levelId: 'first', position: [35.0, 0, 12.0], rotationY: -Math.PI / 2, size: [6.5, 3.5, 7.0], collidable: true },
    { id: 'f-ff-mb-bs1', type: 'bedside-table', roomId: 'ff-master-bed', levelId: 'first', position: [37.8, 0, 8.0], rotationY: -Math.PI / 2, size: [1.6, 1.8, 1.6], collidable: true },
    { id: 'f-ff-mb-bs2', type: 'bedside-table', roomId: 'ff-master-bed', levelId: 'first', position: [37.8, 0, 16.0], rotationY: -Math.PI / 2, size: [1.6, 1.8, 1.6], collidable: true },
    { id: 'f-ff-mb-rug', type: 'rug', roomId: 'ff-master-bed', levelId: 'first', position: [33.5, 0.02, 12.0], rotationY: 0, size: [8.0, 0.05, 8.5], collidable: false },
    { id: 'f-ff-mb-fan', type: 'ceiling-fan', roomId: 'ff-master-bed', levelId: 'first', position: [32.5, 9.0, 12.0], rotationY: 0, size: [4.2, 1.0, 4.2], collidable: false },

    // Walk-in Dressing [25, 18, 15, 6]
    { id: 'f-ff-dr-w1', type: 'wardrobe', roomId: 'ff-dressing', levelId: 'first', position: [38.2, 0, 21.0], rotationY: -Math.PI / 2, size: [4.6, 8.0, 2.0], collidable: true },
    { id: 'f-ff-dr-dt', type: 'dressing-table', roomId: 'ff-dressing', levelId: 'first', position: [27.5, 0, 22.4], rotationY: Math.PI, size: [3.6, 5.5, 1.6], collidable: true },

    // Master Bath [25, 24, 15, 6]
    { id: 'f-ff-mbath-van', type: 'vanity', roomId: 'ff-master-bath', levelId: 'first', position: [30.0, 0, 28.4], rotationY: Math.PI, size: [4.5, 2.8, 1.8], collidable: true },
    { id: 'f-ff-mbath-wc', type: 'wc', roomId: 'ff-master-bath', levelId: 'first', position: [34.5, 0, 28.0], rotationY: Math.PI, size: [1.6, 2.6, 2.3], collidable: true },
    { id: 'f-ff-mbath-shw', type: 'shower', roomId: 'ff-master-bath', levelId: 'first', position: [37.5, 0, 27.0], rotationY: 0, size: [3.5, 7.0, 4.2], collidable: true },

    // Upper Family Lounge [0, 18, 15, 12]
    { id: 'f-ff-fam-sofa', type: 'sofa', roomId: 'ff-family-lounge', levelId: 'first', position: [4.5, 0, 24.5], rotationY: Math.PI / 2, size: [6.8, 2.6, 3.0], collidable: true },
    { id: 'f-ff-fam-coffee', type: 'coffee-table', roomId: 'ff-family-lounge', levelId: 'first', position: [8.0, 0, 24.5], rotationY: 0, size: [2.2, 1.3, 3.4], collidable: true },

    // Bedroom 3 [0, 30, 15, 15]
    { id: 'f-ff-b3-bed', type: 'queen-bed', roomId: 'ff-bed-3', levelId: 'first', position: [5.5, 0, 39.5], rotationY: Math.PI, size: [5.5, 3.2, 6.8], collidable: true },
    { id: 'f-ff-b3-ward', type: 'wardrobe', roomId: 'ff-bed-3', levelId: 'first', position: [1.6, 0, 34.0], rotationY: Math.PI / 2, size: [5.5, 7.5, 2.0], collidable: true },
    { id: 'f-ff-b3-desk', type: 'study-desk', roomId: 'ff-bed-3', levelId: 'first', position: [12.5, 0, 35.0], rotationY: -Math.PI / 2, size: [4.0, 2.5, 2.0], collidable: true },

    // Common Bath [15, 37, 10, 8] - door at X=16..18.75, vanity clear on right at X=21.8
    { id: 'f-ff-cb-van', type: 'vanity', roomId: 'ff-common-bath', levelId: 'first', position: [21.8, 0, 38.4], rotationY: 0, size: [3.2, 2.8, 1.8], collidable: true },
    { id: 'f-ff-cb-wc', type: 'wc', roomId: 'ff-common-bath', levelId: 'first', position: [22.8, 0, 42.5], rotationY: -Math.PI / 2, size: [1.6, 2.6, 2.3], collidable: true },
    { id: 'f-ff-cb-shw', type: 'shower', roomId: 'ff-common-bath', levelId: 'first', position: [17.2, 0, 42.8], rotationY: 0, size: [3.2, 7.0, 3.2], collidable: true },

    // Bedroom 4 [25, 30, 15, 15] - clear entrance from Rear Passage at X=25, Z=30.8..34.05
    { id: 'f-ff-b4-bed', type: 'queen-bed', roomId: 'ff-bed-4', levelId: 'first', position: [34.5, 0, 39.5], rotationY: Math.PI, size: [5.5, 3.2, 6.8], collidable: true },
    { id: 'f-ff-b4-ward', type: 'wardrobe', roomId: 'ff-bed-4', levelId: 'first', position: [38.4, 0, 34.0], rotationY: -Math.PI / 2, size: [5.5, 7.5, 2.0], collidable: true },
    { id: 'f-ff-b4-desk', type: 'study-desk', roomId: 'ff-bed-4', levelId: 'first', position: [27.5, 0, 38.0], rotationY: Math.PI / 2, size: [4.0, 2.5, 2.0], collidable: true },

    // ================= ROOF TERRACE FURNITURE =================
    { id: 'f-rf-open-sofa', type: 'outdoor-sofa', roomId: 'rf-open-terrace', levelId: 'roof', position: [4.5, 0, 9.0], rotationY: Math.PI / 2, size: [6.5, 2.6, 3.0], collidable: true },
    { id: 'f-rf-open-tbl', type: 'outdoor-table', roomId: 'rf-open-terrace', levelId: 'roof', position: [8.0, 0, 9.0], rotationY: 0, size: [2.4, 1.5, 3.4], collidable: true },
    { id: 'f-rf-perg-din', type: 'dining-table', roomId: 'rf-pergola', levelId: 'roof', position: [32.5, 0, 7.5], rotationY: 0, size: [6.0, 2.5, 3.4], collidable: true },
    { id: 'f-rf-perg-c1', type: 'outdoor-chair', roomId: 'rf-pergola', levelId: 'roof', position: [30.8, 0, 5.2], rotationY: 0, size: [1.8, 2.6, 1.8], collidable: true },
    { id: 'f-rf-perg-c2', type: 'outdoor-chair', roomId: 'rf-pergola', levelId: 'roof', position: [34.2, 0, 5.2], rotationY: 0, size: [1.8, 2.6, 1.8], collidable: true },
    { id: 'f-rf-perg-c3', type: 'outdoor-chair', roomId: 'rf-pergola', levelId: 'roof', position: [30.8, 0, 9.8], rotationY: Math.PI, size: [1.8, 2.6, 1.8], collidable: true },
    { id: 'f-rf-perg-c4', type: 'outdoor-chair', roomId: 'rf-pergola', levelId: 'roof', position: [34.2, 0, 9.8], rotationY: Math.PI, size: [1.8, 2.6, 1.8], collidable: true },
    { id: 'f-rf-gard-p1', type: 'planter', roomId: 'rf-garden', levelId: 'roof', position: [2.2, 0, 32.0], rotationY: 0, size: [2.2, 2.5, 2.2], collidable: true },
    { id: 'f-rf-gard-p2', type: 'planter', roomId: 'rf-garden', levelId: 'roof', position: [2.2, 0, 41.0], rotationY: 0, size: [2.2, 2.5, 2.2], collidable: true },
    { id: 'f-rf-sol-1', type: 'solar-panel', roomId: 'rf-solar', levelId: 'roof', position: [29.0, 0, 39.5], rotationY: 0, size: [5.5, 2.2, 7.5], collidable: true },
    { id: 'f-rf-sol-2', type: 'solar-panel', roomId: 'rf-solar', levelId: 'roof', position: [35.5, 0, 39.5], rotationY: 0, size: [5.5, 2.2, 7.5], collidable: true },
    { id: 'f-rf-tank', type: 'water-tank', roomId: 'rf-service', levelId: 'roof', position: [20.0, 0, 41.0], rotationY: 0, size: [4.5, 5.0, 4.5], collidable: true },
    { id: 'f-rf-ac1', type: 'ac-unit', roomId: 'rf-service', levelId: 'roof', position: [16.5, 0, 36.5], rotationY: 0, size: [2.6, 2.4, 1.2], collidable: true },
    { id: 'f-rf-ac2', type: 'ac-unit', roomId: 'rf-service', levelId: 'roof', position: [23.5, 0, 36.5], rotationY: 0, size: [2.6, 2.4, 1.2], collidable: true },
  ],

  materials: AURELIA_MATERIALS,
};

rawConfig.project.checksum = computeConfigChecksum({
  site: rawConfig.site,
  levels: rawConfig.levels,
  rooms: rawConfig.rooms,
  walls: rawConfig.walls,
  openings: rawConfig.openings,
  slabs: rawConfig.slabs,
  stairs: rawConfig.stairs,
});

export const AURELIA_CONFIG: HouseConfig = validateHouseConfig(rawConfig) as HouseConfig;
