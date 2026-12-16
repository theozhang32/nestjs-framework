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
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { idSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  ajaxResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { toScopeActor, type AuthUser } from '../../auth/auth.types.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { DeptService } from './dept.service.js';
import {
  createDeptSchema,
  deptListQuerySchema,
  deptViewSchema,
  updateDeptSchema,
  updateDeptSortSchema,
  type CreateDept,
  type DeptListQuery,
  type UpdateDept,
  type UpdateDeptSort,
} from './dept.schemas.js';

@ApiTags('部门管理')
@Controller('system/dept')
export class DeptController {
  constructor(private readonly depts: DeptService) {}

  @ApiOperation({ summary: '查询部门列表' })
  @ApiOkResponse({
    description: '查询部门列表',
    standardSchema: ajaxResultSchema(z.array(deptViewSchema)),
  })
  @RequirePerm('system:dept:list')
  @Get('list')
  list(
    @Query({ schema: deptListQuerySchema }) query: DeptListQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.list(query, toScopeActor(user));
  }

  @ApiOperation({ summary: '查询部门列表（排除节点）' })
  @ApiOkResponse({
    description: '查询部门列表（排除节点）',
    standardSchema: ajaxResultSchema(z.array(deptViewSchema)),
  })
  @RequirePerm('system:dept:list')
  @Get('list/exclude/:deptId')
  listExclude(
    @Param('deptId', { schema: idSchema }) deptId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.listExclude(deptId, toScopeActor(user));
  }

  @ApiOperation({ summary: '查询部门详情' })
  @ApiOkResponse({
    description: '查询部门详情',
    standardSchema: ajaxResultSchema(deptViewSchema),
  })
  @RequirePerm('system:dept:query')
  @Get(':deptId')
  findOne(
    @Param('deptId', { schema: idSchema }) deptId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.findOne(deptId, toScopeActor(user));
  }

  @ApiOperation({ summary: '新增部门' })
  @ApiOkResponse({ description: '新增部门', standardSchema: ajaxOkSchema })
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

  @ApiOperation({ summary: '修改部门' })
  @ApiOkResponse({ description: '修改部门', standardSchema: ajaxOkSchema })
  @OperLog({ title: '部门管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:dept:edit')
  @Put()
  update(
    @Body({ schema: updateDeptSchema }) body: UpdateDept,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.update(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '保存部门排序' })
  @ApiOkResponse({ description: '保存部门排序', standardSchema: ajaxOkSchema })
  @OperLog({ title: '保存部门排序', businessType: BusinessType.UPDATE })
  @RequirePerm('system:dept:edit')
  @Put('updateSort')
  updateSort(
    @Body({ schema: updateDeptSortSchema }) body: UpdateDeptSort,
    @CurrentUser() user: AuthUser,
  ) {
    return this.depts.updateSort(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '删除部门' })
  @ApiOkResponse({ description: '删除部门', standardSchema: ajaxOkSchema })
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
