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

export function isRootActor(actor: ScopeActor | undefined): boolean {
  if (!actor) {
    return false;
  }
  return actor.roles.some(
    (role) => role.isRoot === 1 && role.status === STATUS_NORMAL,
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
