import { CurrentUser } from '@nestjs/authentication';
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
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  ajaxResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { toScopeActor, type AuthUser } from '../../auth/auth.types.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { RoleService } from '../role/role.service.js';
import { PermissionService } from './permission.service.js';
import {
  assignRolePermissionSchema,
  createPermissionSchema,
  permissionListQuerySchema,
  permissionViewSchema,
  updatePermissionSchema,
  type AssignRolePermission,
  type CreatePermission,
  type PermissionListQuery,
  type UpdatePermission,
} from './permission.schemas.js';

@ApiTags('权限管理')
@Controller('system/permission')
export class PermissionController {
  constructor(
    private readonly permissions: PermissionService,
    private readonly roles: RoleService,
  ) {}

  @ApiOperation({ summary: '查询权限列表' })
  @ApiOkResponse({
    description: '查询权限列表',
    standardSchema: ajaxResultSchema(z.array(permissionViewSchema)),
  })
  @RequirePerm('system:permission:list')
  @Get('list')
  list(
    @Query({ schema: permissionListQuerySchema }) query: PermissionListQuery,
  ) {
    return this.permissions.list(query);
  }

  @ApiOperation({ summary: '查询权限下拉选项' })
  @ApiOkResponse({
    description: '查询权限下拉选项',
    standardSchema: ajaxResultSchema(z.array(permissionViewSchema)),
  })
  @Can.Anyone()
  @Get('optionselect')
  options() {
    return this.permissions.options();
  }

  @ApiOperation({ summary: '查询用户权限码' })
  @ApiOkResponse({
    description: '查询用户权限码',
    standardSchema: ajaxResultSchema(
      z.array(
        z.string().meta({ description: '权限码', example: 'system:user:list' }),
      ),
    ),
  })
  @Can.Anyone()
  @Get('user/:userId')
  codesForUser(@Param('userId', { schema: idSchema }) userId: number) {
    return this.permissions.codesForUser(userId);
  }

  @ApiOperation({ summary: '查询权限详情' })
  @ApiOkResponse({
    description: '查询权限详情',
    standardSchema: ajaxResultSchema(permissionViewSchema),
  })
  @RequirePerm('system:permission:query')
  @Get(':permissionId')
  findOne(@Param('permissionId', { schema: idSchema }) permissionId: number) {
    return this.permissions.findOne(permissionId);
  }

  @ApiOperation({ summary: '新增权限' })
  @ApiOkResponse({ description: '新增权限', standardSchema: ajaxOkSchema })
  @OperLog({ title: '权限管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:permission:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createPermissionSchema }) body: CreatePermission) {
    return this.permissions.create(body);
  }

  @ApiOperation({ summary: '分配角色权限' })
  @ApiOkResponse({ description: '分配角色权限', standardSchema: ajaxOkSchema })
  @OperLog({ title: '角色权限', businessType: BusinessType.GRANT })
  @RequirePerm('system:role:edit')
  @Put('assign-role-permission')
  assignRolePermission(
    @Body({ schema: assignRolePermissionSchema }) body: AssignRolePermission,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.assignPermissions(
      body.roleId,
      body.permissionIds,
      toScopeActor(user),
    );
  }

  @ApiOperation({ summary: '修改权限' })
  @ApiOkResponse({ description: '修改权限', standardSchema: ajaxOkSchema })
  @OperLog({ title: '权限管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:permission:edit')
  @Put()
  update(@Body({ schema: updatePermissionSchema }) body: UpdatePermission) {
    return this.permissions.update(body);
  }

  @ApiOperation({ summary: '删除权限' })
  @ApiOkResponse({ description: '删除权限', standardSchema: ajaxOkSchema })
  @OperLog({ title: '权限管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:permission:remove')
  @Delete(':permissionIds')
  remove(
    @Param('permissionIds', { schema: idListSchema }) permissionIds: number[],
  ) {
    return this.permissions.remove(permissionIds);
  }
}
