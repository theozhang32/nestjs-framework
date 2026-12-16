import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { ConfigController } from './config.controller.js';
import { Config } from './config.entity.js';
import { ConfigService } from './config.service.js';

const entities = MikroOrmModule.forFeature([Config]);

@Module({
  imports: [entities],
  controllers: [ConfigController],
  providers: [ConfigService],
  exports: [entities, ConfigService],
})
export class ConfigModule {}
