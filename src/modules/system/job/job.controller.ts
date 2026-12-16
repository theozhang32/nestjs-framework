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
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  ajaxResultSchema,
  tableResultSchema,
} from '../../../common/schemas/swagger-response.js';
import type { AuthUser } from '../../auth/auth.types.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { JobService } from './job.service.js';
import {
  changeJobStatusSchema,
  createJobSchema,
  jobListQuerySchema,
  jobViewSchema,
  runJobSchema,
  updateJobSchema,
  type ChangeJobStatus,
  type CreateJob,
  type JobListQuery,
  type RunJob,
  type UpdateJob,
} from './job.schemas.js';

@ApiTags('定时任务')
@Controller('monitor/job')
export class JobController {
  constructor(private readonly jobs: JobService) {}

  @ApiOperation({ summary: '分页查询定时任务' })
  @ApiOkResponse({
    description: '分页查询定时任务',
    standardSchema: tableResultSchema(jobViewSchema),
  })
  @RequirePerm('system:job:list')
  @Get('list')
  list(@Query({ schema: jobListQuerySchema }) query: JobListQuery) {
    return this.jobs.list(query);
  }

  @ApiOperation({ summary: '导出定时任务' })
  @ApiOkResponse({ description: '导出定时任务 Excel 文件' })
  @OperLog({ title: '定时任务', businessType: BusinessType.EXPORT })
  @RequirePerm('system:job:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: jobListQuerySchema }) query: JobListQuery) {
    return this.jobs.export(query);
  }

  @ApiOperation({ summary: '修改任务状态' })
  @ApiOkResponse({ description: '修改任务状态', standardSchema: ajaxOkSchema })
  @OperLog({ title: '定时任务', businessType: BusinessType.UPDATE })
  @RequirePerm('system:job:changeStatus')
  @Put('changeStatus')
  changeStatus(
    @Body({ schema: changeJobStatusSchema }) body: ChangeJobStatus,
    @CurrentUser() user: AuthUser,
  ) {
    return this.jobs.changeStatus(body.jobId, body.status, user.userName);
  }

  @ApiOperation({ summary: '立即执行一次' })
  @ApiOkResponse({ description: '立即执行一次', standardSchema: ajaxOkSchema })
  @OperLog({ title: '定时任务', businessType: BusinessType.UPDATE })
  @RequirePerm('system:job:changeStatus')
  @Put('run')
  run(@Body({ schema: runJobSchema }) body: RunJob) {
    return this.jobs.run(body.jobId);
  }

  @ApiOperation({ summary: '查询定时任务详情' })
  @ApiOkResponse({
    description: '查询定时任务详情',
    standardSchema: ajaxResultSchema(jobViewSchema),
  })
  @RequirePerm('system:job:query')
  @Get(':jobId')
  findOne(@Param('jobId', { schema: idSchema }) jobId: number) {
    return this.jobs.findOne(jobId);
  }

  @ApiOperation({ summary: '新增定时任务' })
  @ApiOkResponse({ description: '新增定时任务', standardSchema: ajaxOkSchema })
  @OperLog({ title: '定时任务', businessType: BusinessType.INSERT })
  @RequirePerm('system:job:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(
    @Body({ schema: createJobSchema }) body: CreateJob,
    @CurrentUser() user: AuthUser,
  ) {
    return this.jobs.create(body, user.userName);
  }

  @ApiOperation({ summary: '修改定时任务' })
  @ApiOkResponse({ description: '修改定时任务', standardSchema: ajaxOkSchema })
  @OperLog({ title: '定时任务', businessType: BusinessType.UPDATE })
  @RequirePerm('system:job:edit')
  @Put()
  update(
    @Body({ schema: updateJobSchema }) body: UpdateJob,
    @CurrentUser() user: AuthUser,
  ) {
    return this.jobs.update(body, user.userName);
  }

  @ApiOperation({ summary: '删除定时任务' })
  @ApiOkResponse({ description: '删除定时任务', standardSchema: ajaxOkSchema })
  @OperLog({ title: '定时任务', businessType: BusinessType.DELETE })
  @RequirePerm('system:job:remove')
  @Delete(':jobIds')
  remove(@Param('jobIds', { schema: idListSchema }) jobIds: number[]) {
    return this.jobs.remove(jobIds);
  }
}
