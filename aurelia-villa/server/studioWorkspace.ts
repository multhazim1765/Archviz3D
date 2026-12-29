export interface WorkspaceActor {
  id: string;
  role: string;
  emailVerified?: boolean;
}

export interface WorkspaceRecord {
  id: string;
  owner_user_id: string;
  is_private: boolean;
}

export type WorkspaceAccessDecision =
  | { allowed: true; status: 200; reason: 'owner' | 'admin' }
  | { allowed: false; status: 401 | 403; reason: 'unauthenticated' | 'forbidden_other_workspace' };

/**
 * Pure RBAC ownership policy for private AI Studio CAD workspaces.
 * Guarantees users CANNOT read, edit, save versions, or export another user's private drawings.
 */
export function evaluateWorkspaceAccess(
  actor: WorkspaceActor | null | undefined,
  workspace: WorkspaceRecord
): WorkspaceAccessDecision {
  if (!actor || !actor.id) {
    return { allowed: false, status: 401, reason: 'unauthenticated' };
  }
  if (actor.role === 'admin') {
    return { allowed: true, status: 200, reason: 'admin' };
  }
  if (actor.id === workspace.owner_user_id) {
    return { allowed: true, status: 200, reason: 'owner' };
  }
  return { allowed: false, status: 403, reason: 'forbidden_other_workspace' };
}
