/**
 * Centralized unit conversion utilities.
 * All architectural configurations are authored in feet (ft).
 * Internally the 3D scene uses 1 world unit = 1 foot for exact 1:1 consistency
 * across geometry, collision, minimap, and camera eye-height.
 */

export const FEET_TO_METERS = 0.3048;
export const METERS_TO_FEET = 1 / FEET_TO_METERS;
export const INCHES_TO_FEET = 1 / 12;

export function feetToMeters(feet: number): number {
  return feet * FEET_TO_METERS;
}

export function metersToFeet(meters: number): number {
  return meters * METERS_TO_FEET;
}

export function inchesToFeet(inches: number): number {
  return inches * INCHES_TO_FEET;
}

export function sqFeetToSqMeters(sqFt: number): number {
  return sqFt * FEET_TO_METERS * FEET_TO_METERS;
}

export function formatFeetInches(feet: number): string {
  const wholeFeet = Math.floor(feet);
  const inches = Math.round((feet - wholeFeet) * 12);
  if (inches === 12) {
    return `${wholeFeet + 1}'-0"`;
  }
  return `${wholeFeet}'-${inches}"`;
}
