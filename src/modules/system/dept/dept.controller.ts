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

  @Get('list')
  list(@Query({ schema: deptListQuerySchema }) query: DeptListQuery) {
    return this.depts.list(query);
  }

  @Get('list/exclude/:deptId')
  listExclude(@Param('deptId', { schema: idSchema }) deptId: number) {
    return this.depts.listExclude(deptId);
  }

  @Get(':deptId')
  findOne(@Param('deptId', { schema: idSchema }) deptId: number) {
    return this.depts.findOne(deptId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createDeptSchema }) body: CreateDept) {
    return this.depts.create(body);
  }

  @Put()
  update(@Body({ schema: updateDeptSchema }) body: UpdateDept) {
    return this.depts.update(body);
  }

  @Put('updateSort')
  updateSort(@Body({ schema: updateDeptSortSchema }) body: UpdateDeptSort) {
    return this.depts.updateSort(body);
  }

  @Delete(':deptId')
  remove(@Param('deptId', { schema: idSchema }) deptId: number) {
    return this.depts.remove(deptId);
  }
}
