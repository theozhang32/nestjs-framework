import { Test } from '@nestjs/testing';
import { PermissionRepository } from '../../../../src/modules/system/permission/permission.repository.js';
import { PermissionService } from '../../../../src/modules/system/permission/permission.service.js';

describe('PermissionService', () => {
  const permissions = {
    findList: vi.fn(),
    findEnabled: vi.fn(),
    findById: vi.fn(),
    findByCode: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    countRoutes: vi.fn(),
    deleteByIds: vi.fn(),
    grantsForUser: vi.fn(),
    grantForRole: vi.fn(),
  };

  let service: PermissionService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        PermissionService,
        { provide: PermissionRepository, useValue: permissions },
      ],
    }).compile();
    service = module.get(PermissionService);
  });

  it('权限码重复时拒绝新增', async () => {
    permissions.findByCode.mockResolvedValue({ permissionId: 1, code: 'system:user:list' });
    await expect(
      service.create({ code: 'system:user:list', name: '用户查询', status: '0' }),
    ).rejects.toThrow('权限码已存在');
    expect(permissions.add).not.toHaveBeenCalled();
  });

  it('改码冲突时拒绝更新', async () => {
    permissions.findById.mockResolvedValue({
      permissionId: 1,
      code: 'system:user:list',
      name: '用户查询',
      status: '0',
    });
    permissions.findByCode.mockResolvedValue({
      permissionId: 2,
      code: 'system:user:add',
    });
    await expect(
      service.update({
        permissionId: 1,
        code: 'system:user:add',
        name: '用户查询',
        status: '0',
      }),
    ).rejects.toThrow('权限码已存在');
  });

  it('已挂路由的权限不能删除', async () => {
    permissions.findById.mockResolvedValue({
      permissionId: 1,
      name: '用户查询',
    });
    permissions.countRoutes.mockResolvedValue(1);
    await expect(service.remove([1])).rejects.toThrow(
      '权限「用户查询」已分配给路由，不能删除',
    );
    expect(permissions.deleteByIds).not.toHaveBeenCalled();
  });

  it('codesForUser 走 resolvePermissionCodes', async () => {
    permissions.grantsForUser.mockResolvedValue([
      {
        status: '0',
        delFlag: '0',
        isRoot: 0,
        permissions: [{ code: 'system:user:list', status: '0' }],
      },
    ]);
    permissions.findEnabled.mockResolvedValue([
      { code: 'system:user:list', status: '0' },
      { code: 'system:user:add', status: '0' },
    ]);
    await expect(service.codesForUser(2)).resolves.toEqual(['system:user:list']);
  });

  it('超管用户展开全部启用权限码', async () => {
    permissions.grantsForUser.mockResolvedValue([
      { status: '0', delFlag: '0', isRoot: 1, permissions: [] },
    ]);
    permissions.findEnabled.mockResolvedValue([
      { code: 'system:user:list', status: '0' },
      { code: 'system:user:add', status: '0' },
    ]);
    await expect(service.codesForUser(1)).resolves.toEqual([
      'system:user:list',
      'system:user:add',
    ]);
  });
});
