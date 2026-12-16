import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';

/**
 * 全局缓存：默认内存 store。
 * 后续接 Redis 时在此换成 `registerAsync` + `@keyv/redis` 即可，业务侧键前缀不变。
 */
@Module({
  imports: [
    CacheModule.register({
      isGlobal: true,
      // 0 = 不过期（与若依参数/字典缓存一致）
      ttl: 0,
    }),
  ],
})
export class AppCacheModule {}
