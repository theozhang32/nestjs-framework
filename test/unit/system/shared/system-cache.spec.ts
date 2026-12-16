import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Test } from '@nestjs/testing';
import {
  SYS_CONFIG_INDEX,
  SYS_CONFIG_KEY,
  SYS_DICT_KEY,
} from '../../../../src/modules/system/shared/cache-keys.js';
import { SystemCache } from '../../../../src/modules/system/shared/system-cache.js';

describe('SystemCache', () => {
  const store = {
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
    mdel: vi.fn(),
  };

  let cache: SystemCache;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        SystemCache,
        { provide: CACHE_MANAGER, useValue: store },
      ],
    }).compile();
    cache = module.get(SystemCache);
  });

  it('配置键带 sys_config: 前缀', async () => {
    store.get.mockResolvedValue('v');
    await expect(cache.getConfig('a')).resolves.toBe('v');
    expect(store.get).toHaveBeenCalledWith(`${SYS_CONFIG_KEY}a`);
  });

  it('replaceConfigs 先清索引再写入', async () => {
    store.get.mockResolvedValue(['old']);
    await cache.replaceConfigs([{ key: 'k', value: '1' }]);
    expect(store.mdel).toHaveBeenCalledWith([`${SYS_CONFIG_KEY}old`]);
    expect(store.set).toHaveBeenCalledWith(`${SYS_CONFIG_KEY}k`, '1', 0);
    expect(store.set).toHaveBeenCalledWith(SYS_CONFIG_INDEX, ['k'], 0);
  });

  it('字典键带 sys_dict: 前缀', async () => {
    await cache.setDict('sys_user_sex', [{ dictValue: '0' }]);
    expect(store.set).toHaveBeenCalledWith(
      `${SYS_DICT_KEY}sys_user_sex`,
      [{ dictValue: '0' }],
      0,
    );
  });
});
