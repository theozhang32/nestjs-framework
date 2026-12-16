import {
  DATA_SCOPE_ALL,
  DATA_SCOPE_CUSTOM,
  DATA_SCOPE_DEPT,
  DATA_SCOPE_DEPT_AND_CHILD,
  DATA_SCOPE_SELF,
} from '../../../../src/modules/system/shared/status.js';
import {
  dataScopeWithinActor,
  deptDataScope,
  grantsWithinActor,
  userDataScope,
  type ScopeActor,
  type ScopeRole,
} from '../../../../src/modules/system/shared/data-scope.js';

function actor(roles: ScopeRole[], deptId: number | null = 105): ScopeActor {
  return { userId: 2, userName: 'ry', deptId, roles };
}

function role(partial: Partial<ScopeRole> & Pick<ScopeRole, 'dataScope'>): ScopeRole {
  return {
    roleId: 2,
    status: '0',
    isRoot: 0,
    permissionCodes: ['system:user:list'],
    ...partial,
  };
}

describe('userDataScope', () => {
  it('is_root 角色不看 data_scope', () => {
    expect(
      userDataScope(
        actor([role({ dataScope: DATA_SCOPE_SELF, isRoot: 1 })]),
        'system:user:list',
      ),
    ).toBeNull();
  });

  it('全部数据权限不追加条件', () => {
    expect(
      userDataScope(actor([role({ dataScope: DATA_SCOPE_ALL })]), 'system:user:list'),
    ).toBeNull();
  });

  it('角色没有目标权限码时查不到数据', () => {
    const scope = userDataScope(
      actor([role({ dataScope: DATA_SCOPE_DEPT, permissionCodes: ['system:role:list'] })]),
      'system:user:list',
    );
    expect(scope?.sql('u')).toBe('1 = 0');
  });

  it('本部门、本部门及以下、仅本人用 or 合并', () => {
    const scope = userDataScope(
      actor([
        role({ roleId: 3, dataScope: DATA_SCOPE_DEPT }),
        role({ roleId: 4, dataScope: DATA_SCOPE_DEPT_AND_CHILD }),
        role({ roleId: 5, dataScope: DATA_SCOPE_SELF }),
      ]),
      'system:user:list',
    );
    expect(scope?.sql('u')).toBe(
      '(u.dept_id = ?) or (u.dept_id in (select dept_id from sys_dept where dept_id = ? or find_in_set(?, ancestors))) or (u.user_id = ?)',
    );
    expect(scope?.params).toEqual([105, 105, '105', 2]);
  });

  it('多个自定义数据权限合并成一次 in', () => {
    const scope = userDataScope(
      actor([
        role({ roleId: 3, dataScope: DATA_SCOPE_CUSTOM }),
        role({ roleId: 4, dataScope: DATA_SCOPE_CUSTOM }),
      ]),
    );
    expect(scope?.sql('u')).toBe(
      '(u.dept_id in (select dept_id from sys_role_dept where role_id in (?, ?)))',
    );
    expect(scope?.params).toEqual([3, 4]);
  });

  it('停用角色不参与', () => {
    const scope = userDataScope(
      actor([role({ dataScope: DATA_SCOPE_ALL, status: '1' })]),
    );
    expect(scope?.sql('u')).toBe('1 = 0');
  });
});

describe('deptDataScope', () => {
  it('本部门及子部门用 find_in_set', () => {
    const scope = deptDataScope(
      actor([
        role({
          dataScope: DATA_SCOPE_DEPT_AND_CHILD,
          permissionCodes: ['system:dept:list'],
        }),
      ]),
      'system:dept:list',
    );
    expect(scope?.sql('d')).toBe(
      '((d.dept_id = ? or find_in_set(?, d.ancestors)))',
    );
    expect(scope?.params).toEqual([105, '105']);
  });

  it('仅本人部门与本部门权限同条件', () => {
    const scope = deptDataScope(
      actor([
        role({
          dataScope: DATA_SCOPE_SELF,
          permissionCodes: ['system:dept:list'],
        }),
      ]),
      'system:dept:list',
    );
    expect(scope?.sql('d')).toBe('(d.dept_id = ?)');
    expect(scope?.params).toEqual([105]);
  });
});

describe('dataScopeWithinActor', () => {
  const self = actor([
    role({
      dataScope: DATA_SCOPE_SELF,
      permissionCodes: ['system:role:edit', 'system:user:list'],
    }),
  ]);

  it('超管可以分配任意范围', () => {
    expect(
      dataScopeWithinActor(
        actor([role({ dataScope: DATA_SCOPE_SELF, isRoot: 1 })]),
        DATA_SCOPE_ALL,
        'system:role:edit',
      ),
    ).toBe(true);
  });

  it('仅本人不能分配全部或本部门及以下', () => {
    expect(dataScopeWithinActor(self, DATA_SCOPE_ALL, 'system:role:edit')).toBe(false);
    expect(
      dataScopeWithinActor(self, DATA_SCOPE_DEPT_AND_CHILD, 'system:role:edit'),
    ).toBe(false);
    expect(dataScopeWithinActor(self, DATA_SCOPE_SELF, 'system:role:edit')).toBe(true);
  });

  it('没有当前权限码的角色不参与上限', () => {
    const actorOnlyList = actor([
      role({ dataScope: DATA_SCOPE_ALL, permissionCodes: ['system:user:list'] }),
    ]);
    expect(dataScopeWithinActor(actorOnlyList, DATA_SCOPE_ALL, 'system:role:edit')).toBe(
      false,
    );
  });

  it('本部门及以下可以分配本部门和仅本人', () => {
    const wide = actor([
      role({
        dataScope: DATA_SCOPE_DEPT_AND_CHILD,
        permissionCodes: ['system:role:add'],
      }),
    ]);
    expect(dataScopeWithinActor(wide, DATA_SCOPE_DEPT, 'system:role:add')).toBe(true);
    expect(dataScopeWithinActor(wide, DATA_SCOPE_SELF, 'system:role:add')).toBe(true);
    expect(dataScopeWithinActor(wide, DATA_SCOPE_ALL, 'system:role:add')).toBe(false);
  });
});

describe('grantsWithinActor', () => {
  it('只能授予自己已有的权限码', () => {
    const limited = actor([
      role({ dataScope: DATA_SCOPE_SELF, permissionCodes: ['system:user:list'] }),
    ]);
    expect(grantsWithinActor(limited, ['system:user:list'])).toBe(true);
    expect(grantsWithinActor(limited, ['system:user:remove'])).toBe(false);
  });

  it('超管不受权限码上限约束', () => {
    const root = actor([
      role({ dataScope: DATA_SCOPE_ALL, isRoot: 1, permissionCodes: [] }),
    ]);
    expect(grantsWithinActor(root, ['system:user:remove'])).toBe(true);
  });
});
