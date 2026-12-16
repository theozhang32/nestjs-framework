import { Test } from '@nestjs/testing';
import { DeptRepository } from '../../../../src/modules/system/dept/dept.repository.js';
import { DeptService } from '../../../../src/modules/system/dept/dept.service.js';

describe('DeptService', () => {
  const depts = {
    findList: vi.fn(),
    findById: vi.fn(),
    findByName: vi.fn(),
    countChildren: vi.fn(),
    countNormalChildren: vi.fn(),
    countUsers: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    updateChildrenAncestors: vi.fn(),
    enableAncestors: vi.fn(),
    updateOrders: vi.fn(),
    softDelete: vi.fn(),
  };

  let service: DeptService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        DeptService,
        { provide: DeptRepository, useValue: depts },
      ],
    }).compile();
    service = module.get(DeptService);
  });

  it('同级部门名称重复时拒绝新增', async () => {
    depts.findByName.mockResolvedValue({ deptId: 2, deptName: '研发' });
    await expect(
      service.create({
        parentId: 100,
        deptName: '研发',
        orderNum: 1,
        status: '0',
      }),
    ).rejects.toThrow("新增部门「研发」失败，部门名称已存在");
    expect(depts.add).not.toHaveBeenCalled();
  });

  it('有下级部门时不能删除', async () => {
    depts.findById.mockResolvedValue({
      deptId: 100,
      deptName: '总公司',
      ancestors: '0',
      status: '0',
    });
    depts.countChildren.mockResolvedValue(1);
    await expect(service.remove(100)).rejects.toThrow(
      '存在下级部门,不允许删除',
    );
    expect(depts.softDelete).not.toHaveBeenCalled();
  });

  it('部门存在用户时不能删除', async () => {
    depts.findById.mockResolvedValue({
      deptId: 103,
      deptName: '研发',
      ancestors: '0,100,101',
      status: '0',
    });
    depts.countChildren.mockResolvedValue(0);
    depts.countUsers.mockResolvedValue(2);
    await expect(service.remove(103)).rejects.toThrow(
      '部门存在用户,不允许删除',
    );
  });

  it('停用含正常子部门的部门时拒绝', async () => {
    depts.findById.mockResolvedValue({
      deptId: 101,
      ancestors: '0,100',
      status: '0',
    });
    depts.findByName.mockResolvedValue(null);
    depts.countNormalChildren.mockResolvedValue(1);
    await expect(
      service.update({
        deptId: 101,
        parentId: 100,
        deptName: '深圳',
        orderNum: 1,
        status: '1',
      }),
    ).rejects.toThrow('该部门包含未停用的子部门！');
  });
});
