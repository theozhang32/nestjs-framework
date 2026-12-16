import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { RoleModule } from '../role/role.module.js';
import { Role } from '../role/role.entity.js';
import { Route } from '../route/route.entity.js';
import { UserRole } from '../user/user-role.entity.js';
import { PermissionController } from './permission.controller.js';
import { Permission } from './permission.entity.js';
import { PermissionService } from './permission.service.js';

const entities = MikroOrmModule.forFeature([Permission, Role, UserRole, Route]);

@Module({
  imports: [entities, RoleModule],
  controllers: [PermissionController],
  providers: [PermissionService],
  exports: [entities, PermissionService],
})
export class PermissionModule {}
