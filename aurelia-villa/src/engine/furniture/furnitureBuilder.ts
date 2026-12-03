import * as THREE from 'three';
import { FurnitureConfig } from '../../types/house';
import { MaterialLibrary } from '../materials/materialLibrary';
import { AssetMaterialBank } from '../assets/materials/MaterialFactory';
import { QualityProfile } from '../assets/quality/QualityManager';
import {
  buildBed,
  buildBedsideTable,
  buildBookshelf,
  buildCoffeeTable,
  buildSofa,
  buildStudyDesk,
  buildTVConsole,
  buildWardrobe,
} from '../assets/furniture/LivingBedroomBuilders';
import {
  buildDiningChair,
  buildDiningTable,
  buildKitchenCounter,
  buildKitchenIsland,
  buildRefrigerator,
  buildSink,
  buildStoveChimney,
  buildWashingMachine,
} from '../assets/kitchen/KitchenDiningBuilders';
import { buildShower, buildVanity, buildWC } from '../assets/bathroom/BathroomBuilders';
import {
  buildACUnit,
  buildCeilingFan,
  buildChandelier,
  buildPendantLight,
  buildPlant,
  buildSolarPanel,
  buildWaterTank,
} from '../assets/lighting/LightingPlantBuilders';

export function buildFurnitureItem(
  item: FurnitureConfig,
  levelElevation: number,
  materials: MaterialLibrary,
  assetMats: AssetMaterialBank,
  quality: QualityProfile
): THREE.Group {
  const g = new THREE.Group();
  g.name = `furniture-${item.id}`;
  g.position.set(item.position[0], levelElevation + item.position[1], item.position[2]);
  g.rotation.y = item.rotationY;

  const [w, h, d] = item.size;

  switch (item.type) {
    case 'king-bed':
      buildBed(g, w, h, d, assetMats, quality, true);
      break;
    case 'queen-bed':
    case 'single-bed':
      buildBed(g, w, h, d, assetMats, quality, false);
      break;
    case 'bedside-table':
      buildBedsideTable(g, w, h, d, assetMats, quality);
      break;
    case 'wardrobe':
      buildWardrobe(g, w, h, d, assetMats, quality);
      break;
    case 'study-desk':
    case 'dressing-table':
      buildStudyDesk(g, w, h, d, assetMats, quality);
      break;
    case 'sectional-sofa':
      buildSofa(g, w, h, d, assetMats, quality, 'sectional');
      break;
    case 'sofa':
      buildSofa(g, w, h, d, assetMats, quality, 'sofa');
      break;
    case 'outdoor-sofa':
      buildSofa(g, w, h, d, assetMats, quality, 'outdoor');
      break;
    case 'armchair':
    case 'outdoor-chair':
      buildSofa(g, w, h, d, assetMats, quality, 'armchair');
      break;
    case 'coffee-table':
    case 'outdoor-table':
      buildCoffeeTable(g, w, h, d, assetMats, quality);
      break;
    case 'tv-console':
      buildTVConsole(g, w, h, d, assetMats, quality);
      break;
    case 'bookshelf':
      buildBookshelf(g, w, h, d, assetMats, quality);
      break;
    case 'dining-table':
      buildDiningTable(g, w, h, d, assetMats, quality);
      break;
    case 'dining-chair':
      buildDiningChair(g, w, h, d, assetMats, quality);
      break;
    case 'kitchen-counter':
      buildKitchenCounter(g, w, h, d, assetMats, quality);
      break;
    case 'kitchen-island':
      buildKitchenIsland(g, w, h, d, assetMats, quality);
      break;
    case 'refrigerator':
      buildRefrigerator(g, w, h, d, assetMats, quality);
      break;
    case 'stove-chimney':
      buildStoveChimney(g, w, h, d, assetMats, quality);
      break;
    case 'sink':
      buildSink(g, w, h, d, assetMats, quality);
      break;
    case 'washing-machine':
      buildWashingMachine(g, w, h, d, assetMats, quality);
      break;
    case 'wc':
      buildWC(g, w, h, d, assetMats, quality);
      break;
    case 'vanity':
      buildVanity(g, w, h, d, assetMats, quality);
      break;
    case 'shower':
      buildShower(g, w, h, d, assetMats, quality);
      break;
    case 'chandelier':
      buildChandelier(g, w, h, d, assetMats, quality);
      break;
    case 'pendant-light':
      buildPendantLight(g, w, h, d, assetMats);
      break;
    case 'ceiling-fan':
      buildCeilingFan(g, w, h, d, assetMats);
      break;
    case 'rug': {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), materials.get('rug-weave'));
      m.position.set(0, h / 2, 0);
      m.receiveShadow = true;
      g.add(m);
      break;
    }
    case 'planter':
      buildPlant(g, w, h, d, assetMats, quality);
      break;
    case 'solar-panel':
      buildSolarPanel(g, w, h, d, assetMats);
      break;
    case 'water-tank':
      buildWaterTank(g, w, h, d, assetMats);
      break;
    case 'ac-unit':
      buildACUnit(g, w, h, d, assetMats);
      break;
    default: {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), assetMats.get('wood-oak'));
      m.position.set(0, h / 2, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
  }

  return g;
}
