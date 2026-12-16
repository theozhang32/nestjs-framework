import { Test } from '@nestjs/testing';
import { DeptRepository } from '../../../../src/modules/system/dept/dept.repository.js';
import { PermissionRepository } from '../../../../src/modules/system/permission/permission.repository.js';
import { RoleRepository } from '../../../../src/modules/system/role/role.repository.js';
import { RoleService } from '../../../../src/modules/system/role/role.service.js';
import type { ScopeActor } from '../../../../src/modules/system/shared/data-scope.js';
import { UserRepository } from '../../../../src/modules/system/user/user.repository.js';

const rootActor: ScopeActor = {
  userId: 1,
  userName: 'admin',
  deptId: 100,
  roles: [
    {
      roleId: 1,
      status: '0',
      isRoot: 1,
      dataScope: '1',
      permissionCodes: [],
    },
  ],
};

function roleProviders(
  roles: object,
  extra: { depts?: object; permissions?: object; users?: object } = {},
) {
  return [
    RoleService,
    { provide: RoleRepository, useValue: roles },
    { provide: DeptRepository, useValue: extra.depts ?? {} },
    { provide: PermissionRepository, useValue: extra.permissions ?? {} },
    { provide: UserRepository, useValue: extra.users ?? {} },
  ];
}

describe('RoleService.remove', () => {
  const roles = {
    findById: vi.fn(),
    countUsers: vi.fn(),
    softDelete: vi.fn(),
  };

  let service: RoleService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: roleProviders(roles),
    }).compile();
    service = module.get(RoleService);
  });

  it('不允许删除超管角色', async () => {
    roles.findById.mockResolvedValue({
      roleId: 1,
      roleName: '超级管理员',
      isRoot: 1,
    });
    await expect(service.remove([1], rootActor)).rejects.toThrow(
      '不允许操作超级管理员角色',
    );
    expect(roles.softDelete).not.toHaveBeenCalled();
  });

  it('已分配用户的角色不能删除', async () => {
    roles.findById.mockResolvedValue({
      roleId: 2,
      roleName: '普通角色',
      isRoot: 0,
    });
    roles.countUsers.mockResolvedValue(1);
    await expect(service.remove([2], rootActor)).rejects.toThrow(
      '普通角色已分配,不能删除',
    );
    expect(roles.softDelete).not.toHaveBeenCalled();
  });
});

describe('RoleService.create / update', () => {
  const roles = {
    findById: vi.fn(),
    findByName: vi.fn(),
    findByKey: vi.fn(),
    countPermissions: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
  };
  let service: RoleService;

  beforeEach(async () => {
    vi.resetAllMocks();
    roles.countPermissions.mockImplementation(async (ids: number[]) => ids.length);
    const module = await Test.createTestingModule({
      providers: roleProviders(roles),
    }).compile();
    service = module.get(RoleService);
  });

  it('角色名称重复时拒绝新增', async () => {
    roles.findByName.mockResolvedValue({ roleId: 2 });
    await expect(
      service.create(
        {
          roleName: '普通角色',
          roleKey: 'common',
          roleSort: 1,
          status: '0',
        },
        rootActor,
      ),
    ).rejects.toThrow('角色名称「普通角色」已存在');
    expect(roles.add).not.toHaveBeenCalled();
  });

  it('角色编码重复时拒绝新增', async () => {
    roles.findByName.mockResolvedValue(null);
    roles.findByKey.mockResolvedValue({ roleId: 2 });
    await expect(
      service.create(
        {
          roleName: '新角色',
          roleKey: 'common',
          roleSort: 1,
          status: '0',
        },
        rootActor,
      ),
    ).rejects.toThrow('角色编码「common」已存在');
  });

  it('不能改超管角色', async () => {
    roles.findById.mockResolvedValue({ roleId: 1, isRoot: 1 });
    await expect(
      service.update(
        {
          roleId: 1,
          roleName: '超级管理员',
          roleKey: 'admin',
          roleSort: 1,
          status: '0',
        },
        rootActor,
      ),
    ).rejects.toThrow('不允许操作超级管理员角色');
  });
});

describe('RoleService.assertAssignable', () => {
  const roles = { findByIds: vi.fn() };
  let service: RoleService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: roleProviders(roles),
    }).compile();
    service = module.get(RoleService);
  });

  it('空列表直接通过', async () => {
    await expect(
      service.assertAssignable([], rootActor, 'system:user:edit'),
    ).resolves.toBeUndefined();
    expect(roles.findByIds).not.toHaveBeenCalled();
  });

  it('非超管操作者不能分配超管角色', async () => {
    roles.findByIds.mockResolvedValue([{ roleId: 1, isRoot: 1, status: '0' }]);
    await expect(
      service.assertAssignable(
        [1],
        {
          userId: 2,
          userName: 'ry',
          deptId: 105,
          roles: [
            {
              roleId: 2,
              status: '0',
              isRoot: 0,
              dataScope: '1',
              permissionCodes: [],
            },
          ],
        },
        'system:user:edit',
      ),
    ).rejects.toThrow('不允许分配超级管理员角色');
  });

  it('超管操作者可以分配超管角色', async () => {
    roles.findByIds.mockResolvedValue([{ roleId: 1, isRoot: 1, status: '0' }]);
    await expect(
      service.assertAssignable([1], rootActor, 'system:user:edit'),
    ).resolves.toBeUndefined();
  });
});

describe('RoleService.roleKeysForUser', () => {
  const roles = { rolesOfUser: vi.fn() };
  let service: RoleService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: roleProviders(roles),
    }).compile();
    service = module.get(RoleService);
  });

  it('启用角色的 role_key 按逗号拆开并去重', async () => {
    roles.rolesOfUser.mockResolvedValue([
      { status: '0', roleKey: 'common,extra' },
      { status: '1', roleKey: 'disabled' },
      { status: '0', roleKey: 'common' },
    ]);
    await expect(service.roleKeysForUser(2)).resolves.toEqual(['common', 'extra']);
  });
});

describe('RoleService 写入上限', () => {
  const roles = {
    findByName: vi.fn(),
    findByKey: vi.fn(),
    findById: vi.fn(),
    add: vi.fn(),
    replacePermissions: vi.fn(),
  };
  const permissions = { findByIds: vi.fn() };
  let service: RoleService;

  const limited: ScopeActor = {
    userId: 2,
    userName: 'ry',
    deptId: 105,
    roles: [
      {
        roleId: 2,
        status: '0',
        isRoot: 0,
        dataScope: '5',
        permissionCodes: ['system:role:add', 'system:role:edit', 'system:user:list'],
      },
    ],
  };

  const input = {
    roleName: '新角色',
    roleKey: 'tester',
    roleSort: 1,
    status: '0' as const,
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    roles.findById.mockResolvedValue({
      roleId: 9,
      roleName: '新角色',
      roleKey: 'tester',
      isRoot: 0,
      dataScope: '5',
      permissions: { getItems: () => [] },
      depts: { getItems: () => [] },
    });
    const module = await Test.createTestingModule({
      providers: roleProviders(roles, { permissions }),
    }).compile();
    service = module.get(RoleService);
  });

  it('新增角色固定为仅本人且不带权限', async () => {
    roles.findByName.mockResolvedValue(null);
    roles.findByKey.mockResolvedValue(null);
    roles.add.mockResolvedValue({ roleId: 9 });
    await service.create(input, limited);
    expect(roles.add).toHaveBeenCalledWith({
      roleName: '新角色',
      roleKey: 'tester',
      roleSort: 1,
      status: '0',
      remark: null,
      operatorName: 'ry',
    });
  });

  it('不能写入自己没有的权限码', async () => {
    permissions.findByIds.mockResolvedValue([
      { permissionId: 9, code: 'system:user:remove' },
    ]);
    await expect(
      service.assignPermissions(9, [9], limited),
    ).rejects.toThrow('不允许分配超出自身的权限');
    expect(roles.replacePermissions).not.toHaveBeenCalled();
  });

  it('权限码在上限内时可以覆盖角色权限', async () => {
    permissions.findByIds.mockResolvedValue([
      { permissionId: 1, code: 'system:user:list' },
    ]);
    roles.replacePermissions.mockResolvedValue(true);
    await service.assignPermissions(9, [1], limited);
    expect(roles.replacePermissions).toHaveBeenCalledWith(9, [1]);
  });
});

describe('RoleService 可见上限', () => {
  const roles = {
    findMatching: vi.fn(),
    findById: vi.fn(),
    findByName: vi.fn(),
    findByKey: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    countUsers: vi.fn(),
    softDelete: vi.fn(),
  };
  const depts = {
    findByIds: vi.fn(),
    findScoped: vi.fn(),
  };
  let service: RoleService;

  const deptActor: ScopeActor = {
    userId: 2,
    userName: 'ry',
    deptId: 105,
    roles: [
      {
        roleId: 2,
        status: '0',
        isRoot: 0,
        dataScope: '3',
        permissionCodes: [
          'system:role:list',
          'system:role:query',
          'system:role:edit',
          'system:role:remove',
          'system:user:list',
        ],
      },
    ],
  };

  const splitActor: ScopeActor = {
    userId: 3,
    userName: 'split',
    deptId: 105,
    roles: [
      {
        roleId: 8,
        status: '0',
        isRoot: 0,
        dataScope: '1',
        permissionCodes: ['system:role:list', 'system:role:query'],
      },
      {
        roleId: 9,
        status: '0',
        isRoot: 0,
        dataScope: '3',
        permissionCodes: ['system:role:edit', 'system:user:list'],
      },
    ],
  };

  function asRole(options: {
    roleId: number;
    dataScope?: string;
    isRoot?: number;
    permissions?: { permissionId: number; code: string; status?: string }[];
    depts?: { deptId: number }[];
  }) {
    const permissions = (options.permissions ?? []).map((item) => ({
      status: '0',
      ...item,
    }));
    const deptRows = options.depts ?? [];
    return {
      roleId: options.roleId,
      roleName: `角色${options.roleId}`,
      roleKey: `key${options.roleId}`,
      isRoot: options.isRoot ?? 0,
      roleSort: options.roleId,
      dataScope: options.dataScope ?? '5',
      deptCheckStrictly: 1,
      status: '0',
      delFlag: '0',
      createBy: '',
      createTime: null,
      updateBy: '',
      updateTime: null,
      remark: null,
      permissions: { getItems: () => permissions },
      depts: { getItems: () => deptRows },
    };
  }

  const catalog = [
    asRole({
      roleId: 10,
      dataScope: '5',
      permissions: [{ permissionId: 1, code: 'system:user:list' }],
    }),
    asRole({ roleId: 11, dataScope: '1' }),
    asRole({
      roleId: 12,
      dataScope: '3',
      permissions: [{ permissionId: 2, code: 'system:user:remove' }],
    }),
    asRole({ roleId: 13, dataScope: '5', isRoot: 1 }),
    asRole({
      roleId: 14,
      dataScope: '3',
      permissions: [
        { permissionId: 1, code: 'system:user:list' },
        { permissionId: 2, code: 'system:user:remove', status: '1' },
      ],
    }),
    asRole({ roleId: 15, dataScope: '2', depts: [{ deptId: 200 }] }),
    asRole({ roleId: 16, dataScope: '2', depts: [{ deptId: 105 }] }),
    asRole({
      roleId: 17,
      dataScope: '4',
      permissions: [{ permissionId: 1, code: 'system:user:list' }],
    }),
  ];

  function page(pageNum: number, pageSize = 10) {
    return { pageNum, pageSize, isAsc: 'asc' as const };
  }

  beforeEach(async () => {
    vi.resetAllMocks();
    roles.findMatching.mockResolvedValue(catalog);
    roles.findById.mockImplementation(async (roleId: number) => {
      return catalog.find((role) => role.roleId === roleId) ?? null;
    });
    depts.findByIds.mockImplementation(async (ids: number[]) =>
      ids.map((deptId) => ({ deptId })),
    );
    depts.findScoped.mockImplementation(async (deptId: number) =>
      deptId === 105 ? { deptId } : null,
    );
    const module = await Test.createTestingModule({
      providers: roleProviders(roles, { depts }),
    }).compile();
    service = module.get(RoleService);
  });

  it('列表只留下权限码和数据范围都在 system:role:list 上限内的角色，并在过滤后分页', async () => {
    const result = await service.list(page(2, 2), deptActor);

    expect(result.total).toBe(3);
    expect(result.rows.map((role) => role.roleId)).toEqual([16]);
  });

  it('停用的权限码不参与上限比较', async () => {
    const result = await service.list(page(1, 10), deptActor);

    expect(result.rows.map((role) => role.roleId)).toEqual([10, 14, 16]);
  });

  it('超管列表保留超管角色和更宽的角色', async () => {
    const result = await service.list(page(1, 10), rootActor);

    expect(result.total).toBe(catalog.length);
    expect(result.rows.map((role) => role.roleId)).toContain(13);
    expect(result.rows.map((role) => role.roleId)).toContain(11);
  });

  it('查看权限是全部、修改权限是本部门时，列表能看到全部数据范围的角色，停用会被拒绝', async () => {
    const result = await service.list(page(1, 10), splitActor);

    expect(result.rows.map((role) => role.roleId)).toContain(11);
    await expect(
      service.changeStatus({ roleId: 11, status: '1' }, splitActor),
    ).rejects.toThrow('没有权限访问角色数据！');
    expect(roles.updateStatus).not.toHaveBeenCalled();
  });

  it('数据范围更宽、权限码超出、超管角色都不能查看、停用或删除', async () => {
    await expect(service.findOne(11, deptActor)).rejects.toThrow(
      '没有权限访问角色数据！',
    );
    await expect(
      service.changeStatus({ roleId: 12, status: '1' }, deptActor),
    ).rejects.toThrow('没有权限访问角色数据！');
    await expect(service.remove([13], deptActor)).rejects.toThrow(
      '没有权限访问角色数据！',
    );
    expect(roles.updateStatus).not.toHaveBeenCalled();
    expect(roles.softDelete).not.toHaveBeenCalled();
  });

  it('自定义部门不在可见范围内的角色不出现，范围内的可以停用', async () => {
    const listed = await service.list(page(1, 10), deptActor);

    expect(listed.rows.map((role) => role.roleId)).not.toContain(15);
    expect(listed.rows.map((role) => role.roleId)).toContain(16);
    await service.changeStatus({ roleId: 16, status: '1' }, deptActor);
    expect(roles.updateStatus).toHaveBeenCalledWith(16, '1', 'ry');
  });

  it('修改资料不改数据范围，把范围放宽仍走 dataScope 并被拒绝', async () => {
    roles.findByName.mockResolvedValue(null);
    roles.findByKey.mockResolvedValue(null);
    await service.update(
      {
        roleId: 10,
        roleName: '角色10',
        roleKey: 'key10',
        roleSort: 10,
        status: '0',
      },
      deptActor,
    );
    expect(roles.update).toHaveBeenCalledWith(
      10,
      expect.not.objectContaining({
        dataScope: expect.anything(),
        permissionIds: expect.anything(),
      }),
    );
    await expect(
      service.authDataScope(
        {
          roleId: 10,
          dataScope: '1',
          deptCheckStrictly: 1,
          deptIds: [],
        },
        deptActor,
      ),
    ).rejects.toThrow('不允许分配超出自身的数据权限');
  });
});
