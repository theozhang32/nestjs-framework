import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { DeptModule } from '../dept/dept.module.js';
import { Permission } from '../permission/permission.entity.js';
import { User } from '../user/user.entity.js';
import { UserRole } from '../user/user-role.entity.js';
import { RoleController } from './role.controller.js';
import { RoleDept } from './role-dept.entity.js';
import { Role } from './role.entity.js';
import { RolePermission } from './role-permission.entity.js';
import { RoleService } from './role.service.js';

const entities = MikroOrmModule.forFeature([
  Role,
  RolePermission,
  RoleDept,
  Permission,
  User,
  UserRole,
]);

@Module({
  imports: [entities, DeptModule],
  controllers: [RoleController],
  providers: [RoleService],
  exports: [entities, RoleService],
})
export class RoleModule {}
