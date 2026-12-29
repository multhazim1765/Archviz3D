import { describe, expect, it } from 'vitest';
import { evaluateWorkspaceAccess } from '../../server/studioWorkspace';

describe('Phase 6 Private Workspace RBAC Isolation', () => {
  const privateWs = { id: 'ws-alpha', owner_user_id: 'user-a', is_private: true };

  it('denies unauthenticated visitors with 401', () => {
    expect(evaluateWorkspaceAccess(null, privateWs)).toEqual({
      allowed: false,
      status: 401,
      reason: 'unauthenticated',
    });
  });

  it('allows workspace owner with 200', () => {
    expect(evaluateWorkspaceAccess({ id: 'user-a', role: 'user' }, privateWs)).toEqual({
      allowed: true,
      status: 200,
      reason: 'owner',
    });
  });

  it('denies another authenticated user with 403 (cross-workspace isolation)', () => {
    expect(evaluateWorkspaceAccess({ id: 'user-b', role: 'user' }, privateWs)).toEqual({
      allowed: false,
      status: 403,
      reason: 'forbidden_other_workspace',
    });
  });

  it('allows authorized administrator with 200', () => {
    expect(evaluateWorkspaceAccess({ id: 'admin-1', role: 'admin' }, privateWs)).toEqual({
      allowed: true,
      status: 200,
      reason: 'admin',
    });
  });
});
