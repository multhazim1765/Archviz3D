import { describe, expect, it } from 'vitest';
import { findProjectByPath, PROJECT_REGISTRY } from '../../src/projects/projectRegistry';
import {
  getTicketCounterSupportY,
  QUEUE_BARRIER_SEGMENTS,
  resolveTicketCounterMovement,
} from '../../src/projects/templeTicketCounter/ticketCounterCollision';

describe('Multi-Project Registry', () => {
  it('registers Aurelia Villa, Temple Ticket Counter, and Solaris Residence', () => {
    expect(PROJECT_REGISTRY.length).toBe(3);
    expect(findProjectByPath('/projects/aurelia-villa')?.id).toBe('VMK-VILLA-001');
    expect(findProjectByPath('/aurelia')?.id).toBe('VMK-VILLA-001');
    expect(findProjectByPath('/projects/temple-ticket-counter')?.id).toBe('VMK-ARCH-002');
    expect(findProjectByPath('/solaris')?.id).toBe('VMK-HOME-003');
    expect(findProjectByPath('/')).toBeNull();
  });
});

describe('Temple Ticket Counter Flat Queue Area & Barrier Collisions', () => {
  it('maintains flat continuous ground (Y = 0.0 m) across the entire public queue area', () => {
    expect(getTicketCounterSupportY(0, -3.4)).toBe(0.0);
    expect(getTicketCounterSupportY(-0.46, -2.5)).toBe(0.0);
    expect(getTicketCounterSupportY(0.46, -2.5)).toBe(0.0);
    expect(getTicketCounterSupportY(-1.8, -3.7)).toBe(0.0);
    expect(getTicketCounterSupportY(0.46, -1.45)).toBe(0.0);
  });

  it('builds segment colliders for all three curved queue barriers and blocks crossing them', () => {
    expect(QUEUE_BARRIER_SEGMENTS.length).toBeGreaterThan(20);
    // Attempt to cross the middle divider barrier at X = 0.00, Z = -2.00
    const [nx] = resolveTicketCounterMovement(-0.46, 0.0, -2.0, 0.46, -2.0);
    expect(nx).toBeLessThan(-0.15);

    // Walking straight down the left lane toward the left ticket window stays unobstructed
    const [lx, ly, lz] = resolveTicketCounterMovement(-0.46, 0.0, -2.6, -0.46, -1.65);
    expect(lx).toBeCloseTo(-0.46, 2);
    expect(ly).toBe(0.0);
    expect(lz).toBeCloseTo(-1.65, 2);
  });

  it('supports two 0.15 m staff steps, blocks 0.60 m side wall projections, and keeps outer eave open', () => {
    expect(getTicketCounterSupportY(0, 1.77)).toBe(0.15);
    expect(getTicketCounterSupportY(0, 1.43)).toBe(0.3);

    // Space outside 0.60 m right wall projection under the 0.30 m roof eave (X = 2.00) is OPEN
    const [ox] = resolveTicketCounterMovement(2.4, 0.0, 0.0, 2.0, 0.0);
    expect(ox).toBeCloseTo(2.0, 2);

    // Right 0.60 m wall projection (X = 1.25..1.85) blocks walking into it
    const [wx] = resolveTicketCounterMovement(2.2, 0.0, 0.0, 1.5, 0.0);
    expect(wx).toBeGreaterThan(1.85);

    const [, , sz] = resolveTicketCounterMovement(-0.46, 0.0, -1.55, -0.46, -0.9);
    expect(sz).toBeLessThan(-1.25);

    const [ix, iy, iz] = resolveTicketCounterMovement(0, 0.3, 1.5, 0, 0.6);
    expect(ix).toBeCloseTo(0, 2);
    expect(iy).toBe(0.3);
    expect(iz).toBeCloseTo(0.6, 2);
  });
});
