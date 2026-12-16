import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { PermissionService } from './permission.service.js';
import {
  createPermissionSchema,
  permissionListQuerySchema,
  updatePermissionSchema,
  type CreatePermission,
  type PermissionListQuery,
  type UpdatePermission,
} from './permission.schemas.js';

@Controller('system/permission')
export class PermissionController {
  constructor(private readonly permissions: PermissionService) {}

  @RequirePerm('system:permission:list')
  @Get('list')
  list(@Query({ schema: permissionListQuerySchema }) query: PermissionListQuery) {
    return this.permissions.list(query);
  }

  @Can.Anyone()
  @Get('optionselect')
  options() {
    return this.permissions.options();
  }

  @Can.Anyone()
  @Get('user/:userId')
  codesForUser(@Param('userId', { schema: idSchema }) userId: number) {
    return this.permissions.codesForUser(userId);
  }

  @RequirePerm('system:permission:query')
  @Get(':permissionId')
  findOne(
    @Param('permissionId', { schema: idSchema }) permissionId: number,
  ) {
    return this.permissions.findOne(permissionId);
  }

  @OperLog({ title: '权限管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:permission:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createPermissionSchema }) body: CreatePermission) {
    return this.permissions.create(body);
  }

  @OperLog({ title: '权限管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:permission:edit')
  @Put()
  update(@Body({ schema: updatePermissionSchema }) body: UpdatePermission) {
    return this.permissions.update(body);
  }

  @OperLog({ title: '权限管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:permission:remove')
  @Delete(':permissionIds')
  remove(
    @Param('permissionIds', { schema: idListSchema }) permissionIds: number[],
  ) {
    return this.permissions.remove(permissionIds);
  }
}
