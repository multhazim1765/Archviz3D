/**
 * Deterministic FNV-1a 32-bit checksum for configuration synchronization.
 */
export function computeConfigChecksum(data: unknown): string {
  const str = JSON.stringify(data);
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `VMK-${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}
