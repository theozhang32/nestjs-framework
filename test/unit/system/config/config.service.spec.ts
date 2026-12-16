import { MikroORM } from '@mikro-orm/core';
import { Test } from '@nestjs/testing';
import { ConfigRepository } from '../../../../src/modules/system/config/config.repository.js';
import { ConfigService } from '../../../../src/modules/system/config/config.service.js';
import { SystemCache } from '../../../../src/modules/system/shared/system-cache.js';

describe('ConfigService', () => {
  const configs = {
    findById: vi.fn(),
    findByKey: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    deleteById: vi.fn(),
    listAll: vi.fn(),
    findPage: vi.fn(),
  };
  const cache = {
    getConfig: vi.fn(),
    setConfig: vi.fn(),
    delConfig: vi.fn(),
    replaceConfigs: vi.fn(),
  };

  let service: ConfigService;

  beforeEach(async () => {
    vi.resetAllMocks();
    configs.listAll.mockResolvedValue([]);
    const module = await Test.createTestingModule({
      providers: [
        ConfigService,
        { provide: MikroORM, useValue: {} },
        { provide: ConfigRepository, useValue: configs },
        { provide: SystemCache, useValue: cache },
      ],
    }).compile();
    service = module.get(ConfigService);
  });

  it('参数键名重复时拒绝新增', async () => {
    configs.findByKey.mockResolvedValue({
      configId: 1,
      configKey: 'sys.index.skinName',
    });
    await expect(
      service.create({
        configName: '皮肤',
        configKey: 'sys.index.skinName',
        configValue: 'skin-blue',
        configType: 'Y',
      }),
    ).rejects.toThrow("新增参数「皮肤」失败，参数键名已存在");
    expect(configs.add).not.toHaveBeenCalled();
  });

  it('内置参数不能删除', async () => {
    configs.findById.mockResolvedValue({
      configId: 1,
      configKey: 'sys.index.skinName',
      configType: 'Y',
    });
    await expect(service.remove([1])).rejects.toThrow(
      '内置参数【sys.index.skinName】不能删除',
    );
    expect(configs.deleteById).not.toHaveBeenCalled();
  });

  it('按键读取命中缓存时不再查库', async () => {
    cache.getConfig.mockResolvedValue('123456');
    await expect(service.valueByKey('sys.user.initPassword')).resolves.toBe(
      '123456',
    );
    expect(configs.findByKey).not.toHaveBeenCalled();
  });

  it('缓存未命中时回源并回填', async () => {
    cache.getConfig.mockResolvedValue(undefined);
    configs.findByKey.mockResolvedValue({
      configKey: 'sys.user.initPassword',
      configValue: '123456',
    });
    await expect(service.valueByKey('sys.user.initPassword')).resolves.toBe(
      '123456',
    );
    expect(cache.setConfig).toHaveBeenCalledWith(
      'sys.user.initPassword',
      '123456',
    );
  });
});
