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
  tableResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { toScopeActor, type AuthUser } from '../../auth/auth.types.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { RoleService } from './role.service.js';
import {
  allocatedUserQuerySchema,
  allocatedUserViewSchema,
  batchAuthSchema,
  cancelAuthSchema,
  createRoleSchema,
  roleDataScopeSchema,
  roleDeptTreeResultSchema,
  roleListQuerySchema,
  roleStatusSchema,
  roleViewSchema,
  updateRoleSchema,
  type AllocatedUserQuery,
  type BatchAuth,
  type CancelAuth,
  type CreateRole,
  type RoleDataScope,
  type RoleListQuery,
  type RoleStatus,
  type UpdateRole,
} from './role.schemas.js';

@ApiTags('角色管理')
@Controller('system/role')
export class RoleController {
  constructor(private readonly roles: RoleService) {}

  @ApiOperation({ summary: '分页查询角色列表' })
  @ApiOkResponse({
    description: '分页查询角色列表',
    standardSchema: tableResultSchema(roleViewSchema),
  })
  @RequirePerm('system:role:list')
  @Get('list')
  list(
    @Query({ schema: roleListQuerySchema }) query: RoleListQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.list(query, toScopeActor(user));
  }

  @ApiOperation({ summary: '导出角色数据' })
  @ApiOkResponse({ description: '导出角色 Excel 文件' })
  @OperLog({ title: '角色管理', businessType: BusinessType.EXPORT })
  @RequirePerm('system:role:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(
    @Query({ schema: roleListQuerySchema }) query: RoleListQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.export(query, toScopeActor(user));
  }

  @ApiOperation({ summary: '查询角色下拉选项' })
  @ApiOkResponse({
    description: '查询角色下拉选项',
    standardSchema: ajaxResultSchema(roleViewSchema.array()),
  })
  @RequirePerm('system:role:query')
  @Get('optionselect')
  options() {
    return this.roles.options();
  }

  @ApiOperation({ summary: '分页查询已分配用户' })
  @ApiOkResponse({
    description: '分页查询已分配用户',
    standardSchema: tableResultSchema(allocatedUserViewSchema),
  })
  @RequirePerm('system:role:list')
  @Get('authUser/allocatedList')
  allocated(
    @Query({ schema: allocatedUserQuerySchema }) query: AllocatedUserQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.allocatedUsers(query, toScopeActor(user));
  }

  @ApiOperation({ summary: '分页查询未分配用户' })
  @ApiOkResponse({
    description: '分页查询未分配用户',
    standardSchema: tableResultSchema(allocatedUserViewSchema),
  })
  @RequirePerm('system:role:list')
  @Get('authUser/unallocatedList')
  unallocated(
    @Query({ schema: allocatedUserQuerySchema }) query: AllocatedUserQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.unallocatedUsers(query, toScopeActor(user));
  }

  @ApiOperation({ summary: '取消用户授权' })
  @ApiOkResponse({ description: '取消用户授权', standardSchema: ajaxOkSchema })
  @OperLog({ title: '角色管理', businessType: BusinessType.GRANT })
  @RequirePerm('system:role:edit')
  @Put('authUser/cancel')
  cancel(
    @Body({ schema: cancelAuthSchema }) body: CancelAuth,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.cancelAuth(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '批量取消用户授权' })
  @ApiOkResponse({
    description: '批量取消用户授权',
    standardSchema: ajaxOkSchema,
  })
  @OperLog({ title: '角色管理', businessType: BusinessType.GRANT })
  @RequirePerm('system:role:edit')
  @Put('authUser/cancelAll')
  cancelAll(
    @Body({ schema: batchAuthSchema }) body: BatchAuth,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.cancelAuthAll(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '批量授权用户' })
  @ApiOkResponse({ description: '批量授权用户', standardSchema: ajaxOkSchema })
  @OperLog({ title: '角色管理', businessType: BusinessType.GRANT })
  @RequirePerm('system:role:edit')
  @Put('authUser/selectAll')
  selectAll(
    @Body({ schema: batchAuthSchema }) body: BatchAuth,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.grantAuth(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '修改角色数据权限' })
  @ApiOkResponse({
    description: '修改角色数据权限',
    standardSchema: ajaxOkSchema,
  })
  @OperLog({ title: '角色管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:role:edit')
  @Put('dataScope')
  dataScope(
    @Body({ schema: roleDataScopeSchema }) body: RoleDataScope,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.authDataScope(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '修改角色状态' })
  @ApiOkResponse({ description: '修改角色状态', standardSchema: ajaxOkSchema })
  @OperLog({ title: '角色管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:role:edit')
  @Put('changeStatus')
  changeStatus(
    @Body({ schema: roleStatusSchema }) body: RoleStatus,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.changeStatus(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '查询角色部门树' })
  @ApiOkResponse({
    description: '查询角色部门树',
    standardSchema: roleDeptTreeResultSchema,
  })
  @RequirePerm('system:role:query')
  @Get('deptTree/:roleId')
  deptTree(@Param('roleId', { schema: idSchema }) roleId: number) {
    return this.roles.deptTree(roleId);
  }

  @ApiOperation({ summary: '查询用户角色编码' })
  @ApiOkResponse({
    description: '查询用户角色权限字符',
    standardSchema: ajaxResultSchema(
      z.array(
        z.string().meta({ description: '角色权限字符', example: 'admin' }),
      ),
    ),
  })
  @Can.Anyone()
  @Get('user/:userId')
  roleKeys(@Param('userId', { schema: idSchema }) userId: number) {
    return this.roles.roleKeysForUser(userId);
  }

  @ApiOperation({ summary: '查询角色详情' })
  @ApiOkResponse({
    description: '查询角色详情',
    standardSchema: ajaxResultSchema(roleViewSchema),
  })
  @RequirePerm('system:role:query')
  @Get(':roleId')
  findOne(
    @Param('roleId', { schema: idSchema }) roleId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.findOne(roleId, toScopeActor(user));
  }

  @ApiOperation({ summary: '新增角色' })
  @ApiOkResponse({ description: '新增角色', standardSchema: ajaxOkSchema })
  @OperLog({ title: '角色管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:role:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(
    @Body({ schema: createRoleSchema }) body: CreateRole,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.create(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '修改角色' })
  @ApiOkResponse({ description: '修改角色', standardSchema: ajaxOkSchema })
  @OperLog({ title: '角色管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:role:edit')
  @Put()
  update(
    @Body({ schema: updateRoleSchema }) body: UpdateRole,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.update(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '删除角色' })
  @ApiOkResponse({ description: '删除角色', standardSchema: ajaxOkSchema })
  @OperLog({ title: '角色管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:role:remove')
  @Delete(':roleIds')
  remove(
    @Param('roleIds', { schema: idListSchema }) roleIds: number[],
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.remove(roleIds, toScopeActor(user));
  }
}
