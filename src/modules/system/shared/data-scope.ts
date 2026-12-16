import {
  DATA_SCOPE_ALL,
  DATA_SCOPE_CUSTOM,
  DATA_SCOPE_DEPT,
  DATA_SCOPE_DEPT_AND_CHILD,
  DATA_SCOPE_SELF,
  STATUS_NORMAL,
} from './status.js';

export type ScopeRole = {
  roleId: number;
  status: string;
  isRoot: number;
  dataScope: string;
  permissionCodes: string[];
};

export type ScopeActor = {
  userId: number;
  userName: string;
  deptId: number | null;
  roles: ScopeRole[];
};

/** null 表示不限制。sql 使用查询别名占位，由调用方代入。 */
export type ScopeSql = {
  sql: (alias: string) => string;
  params: unknown[];
};

/**
 * 用户列表的数据范围。
 * is_root=1 的启用角色直接放行，不看 data_scope。
 * requiredPermission 有值时，只统计拥有该权限码的角色（与若依 DataScope 切面一致）。
 */
export function userDataScope(
  actor: ScopeActor,
  requiredPermission?: string,
): ScopeSql | null {
  const enabled = actor.roles.filter((role) => role.status === STATUS_NORMAL);
  if (enabled.some((role) => role.isRoot === 1)) {
    return null;
  }

  const applicable = requiredPermission
    ? enabled.filter((role) => role.permissionCodes.includes(requiredPermission))
    : enabled;
  if (applicable.length === 0) {
    return { sql: () => '1 = 0', params: [] };
  }
  if (applicable.some((role) => role.dataScope === DATA_SCOPE_ALL)) {
    return null;
  }

  const parts: Array<(alias: string) => string> = [];
  const params: unknown[] = [];
  const seen = new Set<string>();
  const customIds = [
    ...new Set(
      applicable
        .filter((role) => role.dataScope === DATA_SCOPE_CUSTOM)
        .map((role) => role.roleId),
    ),
  ];

  for (const role of applicable) {
    if (role.dataScope === DATA_SCOPE_CUSTOM) {
      if (seen.has(DATA_SCOPE_CUSTOM)) {
        continue;
      }
      seen.add(DATA_SCOPE_CUSTOM);
      const marks = customIds.map(() => '?').join(', ');
      parts.push(
        (alias) =>
          `${alias}.dept_id in (select dept_id from sys_role_dept where role_id in (${marks}))`,
      );
      params.push(...customIds);
      continue;
    }
    if (seen.has(role.dataScope)) {
      continue;
    }
    seen.add(role.dataScope);
    if (role.dataScope === DATA_SCOPE_DEPT) {
      pushDeptEquals(parts, params, actor.deptId);
    } else if (role.dataScope === DATA_SCOPE_DEPT_AND_CHILD) {
      pushDeptAndChild(parts, params, actor.deptId);
    } else if (role.dataScope === DATA_SCOPE_SELF) {
      parts.push((alias) => `${alias}.user_id = ?`);
      params.push(actor.userId);
    }
  }

  if (parts.length === 0) {
    return { sql: () => '1 = 0', params: [] };
  }
  return {
    sql: (alias) => parts.map((part) => `(${part(alias)})`).join(' or '),
    params,
  };
}

/**
 * 部门列表/校验的数据范围（表别名为部门自身）。
 * SELF 仅本部门；CUSTOM 走 sys_role_dept。
 */
export function deptDataScope(
  actor: ScopeActor,
  requiredPermission?: string,
): ScopeSql | null {
  const enabled = actor.roles.filter((role) => role.status === STATUS_NORMAL);
  if (enabled.some((role) => role.isRoot === 1)) {
    return null;
  }

  const applicable = requiredPermission
    ? enabled.filter((role) => role.permissionCodes.includes(requiredPermission))
    : enabled;
  if (applicable.length === 0) {
    return { sql: () => '1 = 0', params: [] };
  }
  if (applicable.some((role) => role.dataScope === DATA_SCOPE_ALL)) {
    return null;
  }

  const parts: Array<(alias: string) => string> = [];
  const params: unknown[] = [];
  const seen = new Set<string>();
  const customIds = [
    ...new Set(
      applicable
        .filter((role) => role.dataScope === DATA_SCOPE_CUSTOM)
        .map((role) => role.roleId),
    ),
  ];

  for (const role of applicable) {
    if (role.dataScope === DATA_SCOPE_CUSTOM) {
      if (seen.has(DATA_SCOPE_CUSTOM)) {
        continue;
      }
      seen.add(DATA_SCOPE_CUSTOM);
      const marks = customIds.map(() => '?').join(', ');
      parts.push(
        (alias) =>
          `${alias}.dept_id in (select dept_id from sys_role_dept where role_id in (${marks}))`,
      );
      params.push(...customIds);
      continue;
    }
    if (seen.has(role.dataScope)) {
      continue;
    }
    seen.add(role.dataScope);
    if (
      role.dataScope === DATA_SCOPE_DEPT ||
      role.dataScope === DATA_SCOPE_SELF
    ) {
      pushDeptEquals(parts, params, actor.deptId);
    } else if (role.dataScope === DATA_SCOPE_DEPT_AND_CHILD) {
      pushDeptSelfOrChild(parts, params, actor.deptId);
    }
  }

  if (parts.length === 0) {
    return { sql: () => '1 = 0', params: [] };
  }
  return {
    sql: (alias) => parts.map((part) => `(${part(alias)})`).join(' or '),
    params,
  };
}

export function isRootActor(actor: ScopeActor | undefined): boolean {
  if (!actor) {
    return false;
  }
  return actor.roles.some(
    (role) => role.isRoot === 1 && role.status === STATUS_NORMAL,
  );
}

/** 操作者已有权限码。超管或带 `*:*:*` 的启用角色视为全部。 */
export function actorPermissionCodes(actor: ScopeActor): Set<string> | 'all' {
  if (isRootActor(actor)) {
    return 'all';
  }
  const codes = new Set<string>();
  for (const role of enabledRoles(actor)) {
    for (const code of role.permissionCodes) {
      if (code === '*:*:*') {
        return 'all';
      }
      if (code !== '') {
        codes.add(code);
      }
    }
  }
  return codes;
}

/** 这些权限码没有超出操作者已有的权限。 */
export function grantsWithinActor(actor: ScopeActor, codes: string[]): boolean {
  const held = actorPermissionCodes(actor);
  if (held === 'all') {
    return true;
  }
  return codes.every((code) => code === '' || held.has(code));
}

/**
 * 请求的数据范围没有宽于操作者在 requiredPermission 上的范围。
 * 全部 > 本部门及以下 > 本部门 > 仅本人。自定义不按这级比较，只允许操作者自己也有部门可见性。
 */
export function dataScopeWithinActor(
  actor: ScopeActor,
  requested: string,
  requiredPermission: string,
): boolean {
  if (isRootActor(actor)) {
    return true;
  }
  const applicable = enabledRoles(actor).filter((role) =>
    roleHolds(role, requiredPermission),
  );
  if (applicable.length === 0) {
    return false;
  }
  if (applicable.some((role) => role.dataScope === DATA_SCOPE_ALL)) {
    return true;
  }
  if (requested === DATA_SCOPE_ALL) {
    return false;
  }
  if (requested === DATA_SCOPE_DEPT_AND_CHILD) {
    return applicable.some((role) => role.dataScope === DATA_SCOPE_DEPT_AND_CHILD);
  }
  if (requested === DATA_SCOPE_DEPT) {
    return applicable.some(
      (role) =>
        role.dataScope === DATA_SCOPE_DEPT ||
        role.dataScope === DATA_SCOPE_DEPT_AND_CHILD,
    );
  }
  if (requested === DATA_SCOPE_SELF) {
    return applicable.some(
      (role) =>
        role.dataScope === DATA_SCOPE_SELF ||
        role.dataScope === DATA_SCOPE_DEPT ||
        role.dataScope === DATA_SCOPE_DEPT_AND_CHILD,
    );
  }
  if (requested === DATA_SCOPE_CUSTOM) {
    return applicable.some(
      (role) =>
        role.dataScope === DATA_SCOPE_CUSTOM ||
        role.dataScope === DATA_SCOPE_DEPT ||
        role.dataScope === DATA_SCOPE_DEPT_AND_CHILD ||
        role.dataScope === DATA_SCOPE_SELF,
    );
  }
  return false;
}

function enabledRoles(actor: ScopeActor): ScopeRole[] {
  return actor.roles.filter((role) => role.status === STATUS_NORMAL);
}

function roleHolds(role: ScopeRole, permission: string): boolean {
  return (
    role.permissionCodes.includes(permission) ||
    role.permissionCodes.includes('*:*:*')
  );
}

function pushDeptEquals(
  parts: Array<(alias: string) => string>,
  params: unknown[],
  deptId: number | null,
): void {
  if (deptId == null) {
    parts.push(() => '1 = 0');
    return;
  }
  parts.push((alias) => `${alias}.dept_id = ?`);
  params.push(deptId);
}

function pushDeptAndChild(
  parts: Array<(alias: string) => string>,
  params: unknown[],
  deptId: number | null,
): void {
  if (deptId == null) {
    parts.push(() => '1 = 0');
    return;
  }
  parts.push(
    (alias) =>
      `${alias}.dept_id in (select dept_id from sys_dept where dept_id = ? or find_in_set(?, ancestors))`,
  );
  params.push(deptId, String(deptId));
}

/** 部门表自身：本部门或子孙 */
function pushDeptSelfOrChild(
  parts: Array<(alias: string) => string>,
  params: unknown[],
  deptId: number | null,
): void {
  if (deptId == null) {
    parts.push(() => '1 = 0');
    return;
  }
  parts.push(
    (alias) =>
      `(${alias}.dept_id = ? or find_in_set(?, ${alias}.ancestors))`,
  );
  params.push(deptId, String(deptId));
}
