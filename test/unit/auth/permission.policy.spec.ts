import { PermissionPolicy } from '../../../src/modules/auth/permission.policy.js';
import type { AuthUser } from '../../../src/modules/auth/auth.types.js';

function user(partial: Partial<AuthUser> & { roles: AuthUser['roles'] }): AuthUser {
  return {
    userId: 2,
    userName: 'ry',
    nickName: '若依',
    deptId: 100,
    deptName: '总公司',
    email: '',
    phonenumber: '',
    sex: '0',
    avatar: '',
    status: '0',
    pwdUpdateDate: null,
    ...partial,
  };
}

describe('PermissionPolicy', () => {
  const policy = new PermissionPolicy();

  it('超管 before 放行', () => {
    expect(
      policy.before(
        user({
          roles: [
            {
              roleId: 1,
              status: '0',
              isRoot: 1,
              dataScope: '1',
              permissionCodes: [],
            },
          ],
        }),
      ),
    ).toBe(true);
  });

  it('无用户拒绝', () => {
    expect(policy.code(null, 'system:user:list')).toBe(false);
  });

  it('持有权限码时放行', () => {
    const actor = user({
      roles: [
        {
          roleId: 2,
          status: '0',
          isRoot: 0,
          dataScope: '1',
          permissionCodes: ['system:user:list'],
        },
      ],
    });
    expect(policy.before(actor)).toBeUndefined();
    expect(policy.code(actor, 'system:user:list')).toBe(true);
    expect(policy.code(actor, 'system:user:add')).toBe(false);
  });

  it('停用角色不计入权限', () => {
    const actor = user({
      roles: [
        {
          roleId: 2,
          status: '1',
          isRoot: 0,
          dataScope: '1',
          permissionCodes: ['system:user:list'],
        },
      ],
    });
    expect(policy.code(actor, 'system:user:list')).toBe(false);
  });
});
