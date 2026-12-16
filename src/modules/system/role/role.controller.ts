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
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import { toScopeActor, type AuthUser } from '../../auth/auth.types.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { RoleService } from './role.service.js';
import {
  allocatedUserQuerySchema,
  batchAuthSchema,
  cancelAuthSchema,
  createRoleSchema,
  roleDataScopeSchema,
  roleListQuerySchema,
  roleStatusSchema,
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

@Controller('system/role')
export class RoleController {
  constructor(private readonly roles: RoleService) {}

  @RequirePerm('system:role:list')
  @Get('list')
  list(
    @Query({ schema: roleListQuerySchema }) query: RoleListQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.list(query, toScopeActor(user));
  }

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

  @RequirePerm('system:role:query')
  @Get('optionselect')
  options() {
    return this.roles.options();
  }

  @RequirePerm('system:role:list')
  @Get('authUser/allocatedList')
  allocated(
    @Query({ schema: allocatedUserQuerySchema }) query: AllocatedUserQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.allocatedUsers(query, toScopeActor(user));
  }

  @RequirePerm('system:role:list')
  @Get('authUser/unallocatedList')
  unallocated(
    @Query({ schema: allocatedUserQuerySchema }) query: AllocatedUserQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.unallocatedUsers(query, toScopeActor(user));
  }

  @OperLog({ title: '角色管理', businessType: BusinessType.GRANT })
  @RequirePerm('system:role:edit')
  @Put('authUser/cancel')
  cancel(
    @Body({ schema: cancelAuthSchema }) body: CancelAuth,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.cancelAuth(body, toScopeActor(user));
  }

  @OperLog({ title: '角色管理', businessType: BusinessType.GRANT })
  @RequirePerm('system:role:edit')
  @Put('authUser/cancelAll')
  cancelAll(
    @Body({ schema: batchAuthSchema }) body: BatchAuth,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.cancelAuthAll(body, toScopeActor(user));
  }

  @OperLog({ title: '角色管理', businessType: BusinessType.GRANT })
  @RequirePerm('system:role:edit')
  @Put('authUser/selectAll')
  selectAll(
    @Body({ schema: batchAuthSchema }) body: BatchAuth,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.grantAuth(body, toScopeActor(user));
  }

  @OperLog({ title: '角色管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:role:edit')
  @Put('dataScope')
  dataScope(
    @Body({ schema: roleDataScopeSchema }) body: RoleDataScope,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.authDataScope(body, toScopeActor(user));
  }

  @OperLog({ title: '角色管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:role:edit')
  @Put('changeStatus')
  changeStatus(
    @Body({ schema: roleStatusSchema }) body: RoleStatus,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.changeStatus(body, toScopeActor(user));
  }

  @RequirePerm('system:role:query')
  @Get('deptTree/:roleId')
  deptTree(@Param('roleId', { schema: idSchema }) roleId: number) {
    return this.roles.deptTree(roleId);
  }

  @Can.Anyone()
  @Get('user/:userId')
  roleKeys(@Param('userId', { schema: idSchema }) userId: number) {
    return this.roles.roleKeysForUser(userId);
  }

  @RequirePerm('system:role:query')
  @Get(':roleId')
  findOne(
    @Param('roleId', { schema: idSchema }) roleId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.findOne(roleId, toScopeActor(user));
  }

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

  @OperLog({ title: '角色管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:role:edit')
  @Put()
  update(
    @Body({ schema: updateRoleSchema }) body: UpdateRole,
    @CurrentUser() user: AuthUser,
  ) {
    return this.roles.update(body, toScopeActor(user));
  }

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
