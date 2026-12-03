import { describe, expect, it } from 'vitest';
import { AURELIA_CONFIG } from '../../src/config/aureliaConfig';
import { validateHouseConfig } from '../../src/schemas/houseSchema';
import {
  feetToMeters,
  formatFeetInches,
  inchesToFeet,
  metersToFeet,
  sqFeetToSqMeters,
} from '../../src/utils/units';

describe('Unit conversions', () => {
  it('converts feet and meters accurately', () => {
    expect(feetToMeters(10)).toBeCloseTo(3.048, 4);
    expect(metersToFeet(3.048)).toBeCloseTo(10, 4);
    expect(inchesToFeet(9)).toBeCloseTo(0.75, 4);
    expect(sqFeetToSqMeters(1800)).toBeCloseTo(167.225, 2);
    expect(formatFeetInches(13.5)).toBe("13'-6\"");
  });
});

describe('Aurelia Villa Master Configuration', () => {
  it('passes full structural Zod and containment validation', () => {
    const validated = validateHouseConfig(AURELIA_CONFIG);
    expect(validated.project.id).toBe('VMK-VILLA-001');
    expect(validated.project.checksum).toMatch(/^VMK-[0-9A-F]{8}$/);
  });

  it('matches authoritative site and level dimensions', () => {
    expect(AURELIA_CONFIG.site.plotWidth).toBe(50);
    expect(AURELIA_CONFIG.site.plotDepth).toBe(70);
    expect(AURELIA_CONFIG.site.buildingWidth).toBe(40);
    expect(AURELIA_CONFIG.site.buildingDepth).toBe(45);
    expect(AURELIA_CONFIG.levels.map((l) => l.elevation)).toEqual([1.5, 13.0, 23.5]);
  });

  it('has net finished room areas strictly less than or equal to gross zoning', () => {
    for (const room of AURELIA_CONFIG.rooms) {
      const grossArea = room.zone[2] * room.zone[3];
      expect(room.netAreaSqFt).toBeGreaterThan(0);
      expect(room.netAreaSqFt).toBeLessThanOrEqual(grossArea);
    }
  });

  it('has accurate dog-legged stair riser counts and heights', () => {
    const gfToFf = AURELIA_CONFIG.stairs.find((s) => s.id === 'stair-gf-ff')!;
    const ffToRoof = AURELIA_CONFIG.stairs.find((s) => s.id === 'stair-ff-roof')!;

    const gfRisers = gfToFf.flights.reduce((acc, f) => acc + f.risers, 0);
    const ffRisers = ffToRoof.flights.reduce((acc, f) => acc + f.risers, 0);

    expect(gfRisers).toBe(20);
    expect(ffRisers).toBe(18);
    expect(gfToFf.flights[1].topY - gfToFf.flights[0].bottomY).toBeCloseTo(11.5, 4);
    expect(ffToRoof.flights[1].topY - ffToRoof.flights[0].bottomY).toBeCloseTo(10.5, 4);
  });
});
