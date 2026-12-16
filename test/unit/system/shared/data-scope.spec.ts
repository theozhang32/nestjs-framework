import {
  DATA_SCOPE_ALL,
  DATA_SCOPE_CUSTOM,
  DATA_SCOPE_DEPT,
  DATA_SCOPE_DEPT_AND_CHILD,
  DATA_SCOPE_SELF,
} from '../../../../src/modules/system/shared/status.js';
import {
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
