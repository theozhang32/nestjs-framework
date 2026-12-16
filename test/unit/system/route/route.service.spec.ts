import { Test } from '@nestjs/testing';
import { PermissionService } from '../../../../src/modules/system/permission/permission.service.js';
import { RouteRepository } from '../../../../src/modules/system/route/route.repository.js';
import { RouteService } from '../../../../src/modules/system/route/route.service.js';

describe('RouteService', () => {
  const routes = {
    findList: vi.fn(),
    findById: vi.fn(),
    listAll: vi.fn(),
    findByName: vi.fn(),
    findByParentPath: vi.fn(),
    parentById: vi.fn(),
    countChildren: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    updateOrders: vi.fn(),
    deleteById: vi.fn(),
  };
  const permissions = {
    findOne: vi.fn(),
    codesForUser: vi.fn(),
  };

  let service: RouteService;

  beforeEach(async () => {
    vi.resetAllMocks();
    routes.parentById.mockResolvedValue(new Map());
    const module = await Test.createTestingModule({
      providers: [
        RouteService,
        { provide: RouteRepository, useValue: routes },
        { provide: PermissionService, useValue: permissions },
      ],
    }).compile();
    service = module.get(RouteService);
  });

  it('页面路由必须填组件', async () => {
    await expect(
      service.create({
        parentId: 0,
        routeType: 'page',
        name: 'user',
        path: 'user',
        title: '用户',
        icon: '',
        orderNum: 1,
        hideInMenu: 0,
        status: '0',
      }),
    ).rejects.toThrow('页面路由需要填写组件');
  });

  it('外链必须以 http(s) 开头', async () => {
    await expect(
      service.create({
        parentId: 0,
        routeType: 'link',
        name: 'docs',
        path: 'example.com',
        title: '文档',
        icon: '',
        orderNum: 1,
        hideInMenu: 0,
        status: '0',
      }),
    ).rejects.toThrow('外链地址需以 http:// 或 https:// 开头');
  });

  it('同级 path 重复时拒绝新增', async () => {
    routes.findByName.mockResolvedValue(null);
    routes.findByParentPath.mockResolvedValue({ routeId: 2 });
    await expect(
      service.create({
        parentId: 0,
        routeType: 'group',
        name: 'system',
        path: 'system',
        title: '系统',
        icon: '',
        orderNum: 1,
        hideInMenu: 0,
        status: '0',
      }),
    ).rejects.toThrow('同级路由地址已存在');
  });

  it('有子路由时不允许删除', async () => {
    routes.findById.mockResolvedValue({ routeId: 1 });
    routes.countChildren.mockResolvedValue(2);
    await expect(service.remove(1)).rejects.toThrow('存在子路由，不允许删除');
    expect(routes.deleteById).not.toHaveBeenCalled();
  });

  it('上级必须是目录', async () => {
    routes.findByName.mockResolvedValue(null);
    routes.findByParentPath.mockResolvedValue(null);
    routes.findById.mockResolvedValue({
      routeId: 2,
      routeType: 'page',
    });
    routes.parentById.mockResolvedValue(new Map([[2, 0]]));
    await expect(
      service.create({
        parentId: 2,
        routeType: 'page',
        name: 'child',
        path: 'child',
        component: 'system/child',
        title: '子页',
        icon: '',
        orderNum: 1,
        hideInMenu: 0,
        status: '0',
      }),
    ).rejects.toThrow('上级路由必须是目录');
  });

  it('accessibleTree 按用户权限码过滤', async () => {
    routes.listAll.mockResolvedValue([
      {
        routeId: 1,
        parentId: 0,
        routeType: 'page',
        name: 'user',
        path: 'user',
        component: 'system/user',
        title: '用户',
        icon: '',
        orderNum: 1,
        hideInMenu: 0,
        status: '0',
        permission: {
          isInitialized: () => true,
          unwrap: () => ({ code: 'system:user:list', status: '0' }),
        },
      },
    ]);
    permissions.codesForUser.mockResolvedValue(['system:user:list']);
    const tree = await service.accessibleTree(2);
    expect(permissions.codesForUser).toHaveBeenCalledWith(2);
    expect(tree).toHaveLength(1);
    expect(tree[0]?.name).toBe('user');
  });
});
