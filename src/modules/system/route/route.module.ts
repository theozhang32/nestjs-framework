import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { PermissionModule } from '../permission/permission.module.js';
import { RouteController } from './route.controller.js';
import { Route } from './route.entity.js';
import { RouteService } from './route.service.js';

const entities = MikroOrmModule.forFeature([Route]);

@Module({
  imports: [entities, PermissionModule],
  controllers: [RouteController],
  providers: [RouteService],
  exports: [entities, RouteService],
})
export class RouteModule {}
