import { Global, Module } from '@nestjs/common';
import { SystemCache } from './system-cache.js';

@Global()
@Module({
  providers: [SystemCache],
  exports: [SystemCache],
})
export class SystemCacheModule {}
