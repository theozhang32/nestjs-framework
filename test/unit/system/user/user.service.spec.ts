import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { ConfigService } from '../../../../src/modules/system/config/config.service.js';
import { DeptRepository } from '../../../../src/modules/system/dept/dept.repository.js';
import { DeptService } from '../../../../src/modules/system/dept/dept.service.js';
import { PostRepository } from '../../../../src/modules/system/post/post.repository.js';
import { RoleService } from '../../../../src/modules/system/role/role.service.js';
import { userDataScope, type ScopeActor } from '../../../../src/modules/system/shared/data-scope.js';
import { UserRepository } from '../../../../src/modules/system/user/user.repository.js';
import { UserService } from '../../../../src/modules/system/user/user.service.js';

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

function collection<T>(items: T[] = []) {
  return {
    getItems: () => items,
    isInitialized: () => true,
  };
}

const hasher = {
  hash: vi.fn(async (password: string) => `hashed:${password}`),
  verify: vi.fn(),
  needsRehash: vi.fn(() => false),
};

const deptService = {
  checkDeptDataScope: vi.fn(async () => undefined),
};

const configs = {
  valueByKey: vi.fn(async () => '123456'),
};

function withHasher(
  providers: Array<{ provide: unknown; useValue: unknown } | typeof UserService>,
) {
  return [
    ...providers,
    { provide: PasswordHasher, useValue: hasher },
    { provide: DeptService, useValue: deptService },
    { provide: ConfigService, useValue: configs },
  ];
}

describe('UserService.remove', () => {
  const users = { softDelete: vi.fn(), findPage: vi.fn() };
  let service: UserService;

  beforeEach(async () => {
    users.softDelete.mockReset();
    users.findPage.mockReset();
    hasher.hash.mockClear();
    deptService.checkDeptDataScope.mockClear();
    const module = await Test.createTestingModule({
      providers: withHasher([
        UserService,
        { provide: UserRepository, useValue: users },
        { provide: RoleService, useValue: {} },
        { provide: PostRepository, useValue: {} },
        { provide: DeptRepository, useValue: {} },
      ]),
    }).compile();
    service = module.get(UserService);
  });

  it('不能删除超级管理员用户', async () => {
    await expect(service.remove([1], rootActor)).rejects.toThrow(
      '不允许操作超级管理员用户',
    );
    expect(users.softDelete).not.toHaveBeenCalled();
  });

  it('不能删除当前登录用户', async () => {
    await expect(
      service.remove([2], {
        userId: 2,
        userName: 'ry',
        deptId: 105,
        roles: [],
      }),
    ).rejects.toThrow('当前用户不能删除');
    expect(users.softDelete).not.toHaveBeenCalled();
  });
});

describe('UserService.create', () => {
  const users = {
    findByUserName: vi.fn(),
    findByPhone: vi.fn(),
    findByEmail: vi.fn(),
    add: vi.fn(),
  };
  const roles = { assertAssignable: vi.fn() };
  const posts = { findByIds: vi.fn() };
  const depts = { findById: vi.fn() };

  let service: UserService;

  beforeEach(async () => {
    vi.resetAllMocks();
    hasher.hash.mockImplementation(async (password: string) => `hashed:${password}`);
    deptService.checkDeptDataScope.mockResolvedValue(undefined);
    posts.findByIds.mockResolvedValue([]);
    roles.assertAssignable.mockResolvedValue(undefined);
    const module = await Test.createTestingModule({
      providers: withHasher([
        UserService,
        { provide: UserRepository, useValue: users },
        { provide: RoleService, useValue: roles },
        { provide: PostRepository, useValue: posts },
        { provide: DeptRepository, useValue: depts },
      ]),
    }).compile();
    service = module.get(UserService);
  });

  it('登录账号重复时拒绝新增', async () => {
    users.findByUserName.mockResolvedValue({ userId: 2 });
    await expect(
      service.create(
        {
          userName: 'ry',
          nickName: '若依',
          password: 'secret',
          email: '',
          phonenumber: '',
          sex: '0',
          status: '0',
          roleIds: [],
          postIds: [],
        },
        rootActor,
      ),
    ).rejects.toThrow('登录账号「ry」已存在');
    expect(users.add).not.toHaveBeenCalled();
  });

  it('手机号重复时拒绝新增', async () => {
    users.findByUserName.mockResolvedValue(null);
    users.findByPhone.mockResolvedValue({ userId: 3 });
    await expect(
      service.create(
        {
          userName: 'alice',
          nickName: 'Alice',
          password: 'secret',
          email: '',
          phonenumber: '13800000000',
          sex: '0',
          status: '0',
          roleIds: [],
          postIds: [],
        },
        rootActor,
      ),
    ).rejects.toThrow('手机号码「13800000000」已存在');
    expect(users.add).not.toHaveBeenCalled();
  });

  it('部门不存在时拒绝新增', async () => {
    users.findByUserName.mockResolvedValue(null);
    users.findByPhone.mockResolvedValue(null);
    users.findByEmail.mockResolvedValue(null);
    depts.findById.mockResolvedValue(null);
    await expect(
      service.create(
        {
          userName: 'alice',
          nickName: 'Alice',
          password: 'secret',
          email: '',
          phonenumber: '',
          sex: '0',
          status: '0',
          deptId: 99,
          roleIds: [],
          postIds: [],
        },
        rootActor,
      ),
    ).rejects.toThrow('部门不存在或已删除');
    expect(users.add).not.toHaveBeenCalled();
  });

  it('校验通过后写入仓库', async () => {
    users.findByUserName.mockResolvedValue(null);
    users.findByPhone.mockResolvedValue(null);
    users.findByEmail.mockResolvedValue(null);
    await service.create(
      {
        userName: 'alice',
        nickName: 'Alice',
        password: 'secret',
        email: '',
        phonenumber: '',
        sex: '0',
        status: '0',
        roleIds: [2],
        postIds: [],
      },
      rootActor,
    );
    expect(roles.assertAssignable).toHaveBeenCalledWith(
      [2],
      rootActor,
      'system:user:add',
    );
    expect(hasher.hash).toHaveBeenCalledWith('secret');
    expect(users.add).toHaveBeenCalledWith(
      expect.objectContaining({ password: 'hashed:secret' }),
    );
  });
});

describe('UserService.changeStatus / resetPassword / assignRoles', () => {
  const users = {
    findPage: vi.fn(),
    updateStatus: vi.fn(),
    resetPassword: vi.fn(),
    replaceRoles: vi.fn(),
  };
  const roles = { assertAssignable: vi.fn() };
  let service: UserService;

  beforeEach(async () => {
    vi.resetAllMocks();
    hasher.hash.mockImplementation(async (password: string) => `hashed:${password}`);
    const module = await Test.createTestingModule({
      providers: withHasher([
        UserService,
        { provide: UserRepository, useValue: users },
        { provide: RoleService, useValue: roles },
        { provide: PostRepository, useValue: {} },
        { provide: DeptRepository, useValue: {} },
      ]),
    }).compile();
    service = module.get(UserService);
  });

  it('不能改超管状态', async () => {
    await expect(
      service.changeStatus({ userId: 1, status: '1' }, rootActor),
    ).rejects.toThrow('不允许操作超级管理员用户');
  });

  it('重置口令时用户不存在', async () => {
    users.resetPassword.mockResolvedValue(false);
    await expect(
      service.resetPassword({ userId: 2, password: 'new-pass' }, rootActor),
    ).rejects.toThrow('用户不存在');
  });

  it('重置口令走 PasswordHasher', async () => {
    users.resetPassword.mockResolvedValue(true);
    await service.resetPassword({ userId: 2, password: 'new-pass' }, rootActor);
    expect(hasher.hash).toHaveBeenCalledWith('new-pass');
    expect(users.resetPassword).toHaveBeenCalledWith(2, 'hashed:new-pass', 'admin');
  });

  it('修改状态按编辑权限收窄数据范围', async () => {
    const operator: ScopeActor = {
      userId: 2,
      userName: 'ry',
      deptId: 105,
      roles: [
        {
          roleId: 2,
          status: '0',
          isRoot: 0,
          dataScope: '5',
          permissionCodes: ['system:user:edit'],
        },
      ],
    };
    users.findPage.mockResolvedValue([[{ userId: 3 }], 1]);
    users.updateStatus.mockResolvedValue(true);
    await service.changeStatus({ userId: 3, status: '1' }, operator);
    const scope = users.findPage.mock.calls[0]?.[1];
    const expected = userDataScope(operator, 'system:user:edit');
    expect(scope.sql('u')).toBe(expected?.sql('u'));
    expect(scope.params).toEqual(expected?.params);
    expect(users.findPage.mock.calls[0]?.[2]).toBe(3);
  });

  it('分配角色前走 assertAssignable', async () => {
    users.replaceRoles.mockResolvedValue(true);
    await service.assignRoles({ userId: 2, roleIds: [3] }, rootActor);
    expect(roles.assertAssignable).toHaveBeenCalledWith(
      [3],
      rootActor,
      'system:user:edit',
    );
    expect(users.replaceRoles).toHaveBeenCalledWith(2, [3]);
  });
});

describe('UserService.list', () => {
  const users = { findPage: vi.fn() };
  let service: UserService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: withHasher([
        UserService,
        { provide: UserRepository, useValue: users },
        { provide: RoleService, useValue: {} },
        { provide: PostRepository, useValue: {} },
        { provide: DeptRepository, useValue: {} },
      ]),
    }).compile();
    service = module.get(UserService);
  });

  it('时间格式错误时拒绝查询', async () => {
    await expect(
      service.list(
        {
          pageNum: 1,
          pageSize: 10,
          isAsc: 'asc',
          beginTime: 'not-a-date',
        },
        rootActor,
      ),
    ).rejects.toThrow('时间格式不正确');
  });

  it('超管列表不追加 data_scope', async () => {
    users.findPage.mockResolvedValue([
      [
        {
          userId: 2,
          userName: 'ry',
          nickName: '若依',
          userType: '00',
          email: '',
          phonenumber: '',
          sex: '0',
          avatar: '',
          status: '0',
          delFlag: '0',
          loginIp: '',
          loginDate: null,
          pwdUpdateDate: null,
          createBy: '',
          createTime: null,
          updateBy: '',
          updateTime: null,
          remark: null,
          dept: { isInitialized: () => false },
          roles: collection(),
          posts: collection(),
        },
      ],
      1,
    ]);
    const result = await service.list(
      { pageNum: 1, pageSize: 10, isAsc: 'asc' },
      rootActor,
    );
    expect(users.findPage).toHaveBeenCalledWith(
      expect.objectContaining({ pageNum: 1 }),
      null,
    );
    expect(result.total).toBe(1);
    expect(result.rows[0]?.userName).toBe('ry');
  });
});
