import { CurrentUser } from '@nestjs/authentication';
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
import { idSchema } from '../../../common/schemas/ids.js';
import { toScopeActor, type AuthUser } from '../../auth/auth.types.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { DeptService } from './dept.service.js';
import {
  createDeptSchema,
  deptListQuerySchema,
  updateDeptSchema,
  updateDeptSortSchema,
  type CreateDept,
  type DeptListQuery,
  type UpdateDept,
  type UpdateDeptSort,
} from './dept.schemas.js';

@Controller('system/dept')
export class DeptController {
  constructor(private readonly depts: DeptService) {}

  @RequirePerm('system:dept:list')
  @Get('list')
  list(
    @Query({ schema: deptListQuerySchema }) query: DeptListQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.list(query, toScopeActor(user));
  }

  @RequirePerm('system:dept:list')
  @Get('list/exclude/:deptId')
  listExclude(
    @Param('deptId', { schema: idSchema }) deptId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.listExclude(deptId, toScopeActor(user));
  }

  @RequirePerm('system:dept:query')
  @Get(':deptId')
  findOne(
    @Param('deptId', { schema: idSchema }) deptId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.findOne(deptId, toScopeActor(user));
  }

  @OperLog({ title: '部门管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:dept:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(
    @Body({ schema: createDeptSchema }) body: CreateDept,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.create(body, toScopeActor(user));
  }

  @OperLog({ title: '部门管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:dept:edit')
  @Put()
  update(
    @Body({ schema: updateDeptSchema }) body: UpdateDept,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.update(body, toScopeActor(user));
  }

  @OperLog({ title: '保存部门排序', businessType: BusinessType.UPDATE })
  @RequirePerm('system:dept:edit')
  @Put('updateSort')
  updateSort(
    @Body({ schema: updateDeptSortSchema }) body: UpdateDeptSort,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.updateSort(body, toScopeActor(user));
  }

  @OperLog({ title: '部门管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:dept:remove')
  @Delete(':deptId')
  remove(
    @Param('deptId', { schema: idSchema }) deptId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.remove(deptId, toScopeActor(user));
  }
}
