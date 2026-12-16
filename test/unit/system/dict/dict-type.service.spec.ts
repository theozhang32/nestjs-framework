import { MikroORM } from '@mikro-orm/core';
import { Test } from '@nestjs/testing';
import { DictDataRepository } from '../../../../src/modules/system/dict/dict-data.repository.js';
import { DictTypeRepository } from '../../../../src/modules/system/dict/dict-type.repository.js';
import { DictTypeService } from '../../../../src/modules/system/dict/dict-type.service.js';
import { SystemCache } from '../../../../src/modules/system/shared/system-cache.js';

describe('DictTypeService', () => {
  const types = {
    findPage: vi.fn(),
    listAll: vi.fn(),
    findById: vi.fn(),
    findByType: vi.fn(),
    countDataByType: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    deleteById: vi.fn(),
  };
  const data = {
    findByType: vi.fn(),
  };
  const cache = {
    getDict: vi.fn(),
    setDict: vi.fn(),
    delDict: vi.fn(),
    replaceDicts: vi.fn(),
  };

  let service: DictTypeService;

  beforeEach(async () => {
    vi.resetAllMocks();
    types.listAll.mockResolvedValue([]);
    const module = await Test.createTestingModule({
      providers: [
        DictTypeService,
        { provide: MikroORM, useValue: {} },
        { provide: DictTypeRepository, useValue: types },
        { provide: DictDataRepository, useValue: data },
        { provide: SystemCache, useValue: cache },
      ],
    }).compile();
    service = module.get(DictTypeService);
  });

  it('字典类型重复时拒绝新增', async () => {
    types.findByType.mockResolvedValue({ dictId: 1, dictType: 'sys_user_sex' });
    await expect(
      service.create({
        dictName: '用户性别',
        dictType: 'sys_user_sex',
        status: '0',
      }),
    ).rejects.toThrow("新增字典「用户性别」失败，字典类型已存在");
    expect(types.add).not.toHaveBeenCalled();
  });

  it('已分配字典数据时不能删除类型', async () => {
    types.findById.mockResolvedValue({
      dictId: 1,
      dictName: '用户性别',
      dictType: 'sys_user_sex',
    });
    types.countDataByType.mockResolvedValue(3);
    await expect(service.remove([1])).rejects.toThrow(
      '用户性别已分配,不能删除',
    );
    expect(types.deleteById).not.toHaveBeenCalled();
  });
});
