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

  @Get('list')
  list(@Query({ schema: roleListQuerySchema }) query: RoleListQuery) {
    return this.roles.list(query);
  }

  @Get('optionselect')
  options() {
    return this.roles.options();
  }

  @Get('authUser/allocatedList')
  allocated(
    @Query({ schema: allocatedUserQuerySchema }) query: AllocatedUserQuery,
  ) {
    return this.roles.allocatedUsers(query);
  }

  @Get('authUser/unallocatedList')
  unallocated(
    @Query({ schema: allocatedUserQuerySchema }) query: AllocatedUserQuery,
  ) {
    return this.roles.unallocatedUsers(query);
  }

  @Put('authUser/cancel')
  cancel(@Body({ schema: cancelAuthSchema }) body: CancelAuth) {
    return this.roles.cancelAuth(body);
  }

  @Put('authUser/cancelAll')
  cancelAll(@Body({ schema: batchAuthSchema }) body: BatchAuth) {
    return this.roles.cancelAuthAll(body);
  }

  @Put('authUser/selectAll')
  selectAll(@Body({ schema: batchAuthSchema }) body: BatchAuth) {
    return this.roles.grantAuth(body);
  }

  @Put('dataScope')
  dataScope(@Body({ schema: roleDataScopeSchema }) body: RoleDataScope) {
    return this.roles.authDataScope(body);
  }

  @Put('changeStatus')
  changeStatus(@Body({ schema: roleStatusSchema }) body: RoleStatus) {
    return this.roles.changeStatus(body);
  }

  @Get('deptTree/:roleId')
  deptTree(@Param('roleId', { schema: idSchema }) roleId: number) {
    return this.roles.deptTree(roleId);
  }

  @Get('user/:userId')
  roleKeys(@Param('userId', { schema: idSchema }) userId: number) {
    return this.roles.roleKeysForUser(userId);
  }

  @Get(':roleId')
  findOne(@Param('roleId', { schema: idSchema }) roleId: number) {
    return this.roles.findOne(roleId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createRoleSchema }) body: CreateRole) {
    return this.roles.create(body);
  }

  @Put()
  update(@Body({ schema: updateRoleSchema }) body: UpdateRole) {
    return this.roles.update(body);
  }

  @Delete(':roleIds')
  remove(@Param('roleIds', { schema: idListSchema }) roleIds: number[]) {
    return this.roles.remove(roleIds);
  }
}
