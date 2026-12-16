import { MikroORM } from '@mikro-orm/core';
import { Test } from '@nestjs/testing';
import { OperLogRepository } from '../../../../src/modules/monitor/operlog/operlog.repository.js';
import { OperLogService } from '../../../../src/modules/monitor/operlog/operlog.service.js';

describe('OperLogService', () => {
  const logs = {
    findPage: vi.fn(),
    deleteByIds: vi.fn(),
    clean: vi.fn(),
    add: vi.fn(),
  };

  let service: OperLogService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        OperLogService,
        { provide: MikroORM, useValue: { em: {} } },
        { provide: OperLogRepository, useValue: logs },
      ],
    }).compile();
    service = module.get(OperLogService);
  });

  it('列表返回映射后的行', async () => {
    logs.findPage.mockResolvedValue([
      [
        {
          operId: 1,
          title: '用户管理',
          businessType: 1,
          method: 'create',
          requestMethod: 'POST',
          operatorType: 1,
          operName: 'admin',
          deptName: '研发',
          operUrl: '/system/user',
          operIp: '127.0.0.1',
          operLocation: '',
          operParam: '{}',
          jsonResult: '{}',
          status: 0,
          errorMsg: '',
          operTime: new Date('2024-01-01T00:00:00'),
          costTime: 12,
        },
      ],
      1,
    ]);
    const result = await service.list({
      pageNum: 1,
      pageSize: 10,
      isAsc: 'desc',
      title: undefined,
      operName: undefined,
      beginTime: undefined,
      endTime: undefined,
    });
    expect(result.total).toBe(1);
    expect(result.rows[0]?.title).toBe('用户管理');
    expect(result.rows[0]?.operName).toBe('admin');
  });

  it('清空走 repository.clean', async () => {
    await service.clean();
    expect(logs.clean).toHaveBeenCalled();
  });
});
