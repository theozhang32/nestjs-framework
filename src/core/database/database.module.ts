import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { MySqlDriver } from '@mikro-orm/mysql';
import { AppConfigModule } from '../config/app-config.module.js';
import { AppConfigService } from '../config/app-config.service.js';
import ormConfig from '../../mikro-orm.config.js';

@Module({
  imports: [
    MikroOrmModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      driver: MySqlDriver,
      useFactory: (appConfig: AppConfigService) => {
        const {
          entities: _entities,
          entitiesTs: _entitiesTs,
          ...shared
        } = ormConfig;
        return {
          ...shared,
          clientUrl: appConfig.databaseUrl,
          // 领域 module 通过 forFeature() 注册；避免 Nest/Vitest 再走 entitiesTs 文件发现
          entities: [],
          autoLoadEntities: true,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
