import { Test } from '@nestjs/testing';
import { DeptRepository } from '../../../../src/modules/system/dept/dept.repository.js';
import { RoleRepository } from '../../../../src/modules/system/role/role.repository.js';
import { RoleService } from '../../../../src/modules/system/role/role.service.js';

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
      providers: [
        RoleService,
        { provide: RoleRepository, useValue: roles },
        { provide: DeptRepository, useValue: {} },
      ],
    }).compile();
    service = module.get(RoleService);
  });

  it('不允许删除超管角色', async () => {
    roles.findById.mockResolvedValue({
      roleId: 1,
      roleName: '超级管理员',
      isRoot: 1,
    });
    await expect(service.remove([1])).rejects.toThrow('不允许操作超级管理员角色');
    expect(roles.softDelete).not.toHaveBeenCalled();
  });

  it('已分配用户的角色不能删除', async () => {
    roles.findById.mockResolvedValue({
      roleId: 2,
      roleName: '普通角色',
      isRoot: 0,
    });
    roles.countUsers.mockResolvedValue(1);
    await expect(service.remove([2])).rejects.toThrow('普通角色已分配,不能删除');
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
      providers: [
        RoleService,
        { provide: RoleRepository, useValue: roles },
        { provide: DeptRepository, useValue: {} },
      ],
    }).compile();
    service = module.get(RoleService);
  });

  it('角色名称重复时拒绝新增', async () => {
    roles.findByName.mockResolvedValue({ roleId: 2 });
    await expect(
      service.create({
        roleName: '普通角色',
        roleKey: 'common',
        roleSort: 1,
        dataScope: '1',
        deptCheckStrictly: 1,
        status: '0',
        permissionIds: [],
      }),
    ).rejects.toThrow('角色名称「普通角色」已存在');
    expect(roles.add).not.toHaveBeenCalled();
  });

  it('角色编码重复时拒绝新增', async () => {
    roles.findByName.mockResolvedValue(null);
    roles.findByKey.mockResolvedValue({ roleId: 2 });
    await expect(
      service.create({
        roleName: '新角色',
        roleKey: 'common',
        roleSort: 1,
        dataScope: '1',
        deptCheckStrictly: 1,
        status: '0',
        permissionIds: [],
      }),
    ).rejects.toThrow('角色编码「common」已存在');
  });

  it('不能改超管角色', async () => {
    roles.findById.mockResolvedValue({ roleId: 1, isRoot: 1 });
    await expect(
      service.update({
        roleId: 1,
        roleName: '超级管理员',
        roleKey: 'admin',
        roleSort: 1,
        dataScope: '1',
        deptCheckStrictly: 1,
        status: '0',
        permissionIds: [],
      }),
    ).rejects.toThrow('不允许操作超级管理员角色');
  });
});

describe('RoleService.assertAssignable', () => {
  const roles = { findByIds: vi.fn() };
  let service: RoleService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        RoleService,
        { provide: RoleRepository, useValue: roles },
        { provide: DeptRepository, useValue: {} },
      ],
    }).compile();
    service = module.get(RoleService);
  });

  it('空列表直接通过', async () => {
    await expect(service.assertAssignable([])).resolves.toBeUndefined();
    expect(roles.findByIds).not.toHaveBeenCalled();
  });

  it('非超管操作者不能分配超管角色', async () => {
    roles.findByIds.mockResolvedValue([{ roleId: 1, isRoot: 1, status: '0' }]);
    await expect(
      service.assertAssignable([1], {
        userId: 2,
        userName: 'ry',
        deptId: 105,
        roles: [{ roleId: 2, status: '0', isRoot: 0, dataScope: '1', permissionCodes: [] }],
      }),
    ).rejects.toThrow('不允许分配超级管理员角色');
  });

  it('超管操作者可以分配超管角色', async () => {
    roles.findByIds.mockResolvedValue([{ roleId: 1, isRoot: 1, status: '0' }]);
    await expect(
      service.assertAssignable([1], {
        userId: 1,
        userName: 'admin',
        deptId: 100,
        roles: [{ roleId: 1, status: '0', isRoot: 1, dataScope: '1', permissionCodes: [] }],
      }),
    ).resolves.toBeUndefined();
  });
});

describe('RoleService.roleKeysForUser', () => {
  const roles = { rolesOfUser: vi.fn() };
  let service: RoleService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        RoleService,
        { provide: RoleRepository, useValue: roles },
        { provide: DeptRepository, useValue: {} },
      ],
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
