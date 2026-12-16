import { DEL_EXISTS, STATUS_NORMAL } from '../shared/status.js';

export type PermissionGrant = {
  code: string;
  status: string;
};

export type RoleGrant = {
  status: string;
  delFlag: string;
  isRoot: number;
  permissions: PermissionGrant[];
};

/**
 * 汇总用户权限码。
 * 任一启用且未删除的角色 is_root=1 时，展开为全部启用权限码，不读角色–权限关联。
 */
export function resolvePermissionCodes(
  roles: RoleGrant[],
  catalog: PermissionGrant[],
): string[] {
  const active = roles.filter(
    (role) => role.status === STATUS_NORMAL && role.delFlag === DEL_EXISTS,
  );
  if (active.some((role) => role.isRoot === 1)) {
    return unique(enabledCodes(catalog));
  }
  return unique(
    active.flatMap((role) => enabledCodes(role.permissions)),
  );
}

export function resolveRolePermissionCodes(
  role: RoleGrant,
  catalog: PermissionGrant[],
): string[] {
  if (role.status !== STATUS_NORMAL || role.delFlag !== DEL_EXISTS) {
    return [];
  }
  if (role.isRoot === 1) {
    return unique(enabledCodes(catalog));
  }
  return unique(enabledCodes(role.permissions));
}

function enabledCodes(grants: PermissionGrant[]): string[] {
  return grants
    .filter((item) => item.status === STATUS_NORMAL && item.code !== '')
    .map((item) => item.code);
}

function unique(codes: string[]): string[] {
  return [...new Set(codes)];
}
