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
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import type { AuthUser } from '../../auth/auth.types.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { JobService } from './job.service.js';
import {
  changeJobStatusSchema,
  createJobSchema,
  jobListQuerySchema,
  runJobSchema,
  updateJobSchema,
  type ChangeJobStatus,
  type CreateJob,
  type JobListQuery,
  type RunJob,
  type UpdateJob,
} from './job.schemas.js';

@Controller('monitor/job')
export class JobController {
  constructor(private readonly jobs: JobService) {}

  @RequirePerm('monitor:job:list')
  @Get('list')
  list(@Query({ schema: jobListQuerySchema }) query: JobListQuery) {
    return this.jobs.list(query);
  }

  @OperLog({ title: '定时任务', businessType: BusinessType.EXPORT })
  @RequirePerm('monitor:job:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: jobListQuerySchema }) query: JobListQuery) {
    return this.jobs.export(query);
  }

  @OperLog({ title: '定时任务', businessType: BusinessType.UPDATE })
  @RequirePerm('monitor:job:changeStatus')
  @Put('changeStatus')
  changeStatus(
    @Body({ schema: changeJobStatusSchema }) body: ChangeJobStatus,
    @CurrentUser() user: AuthUser,
  ) {
    return this.jobs.changeStatus(body.jobId, body.status, user.userName);
  }

  @OperLog({ title: '定时任务', businessType: BusinessType.UPDATE })
  @RequirePerm('monitor:job:changeStatus')
  @Put('run')
  run(@Body({ schema: runJobSchema }) body: RunJob) {
    return this.jobs.run(body.jobId);
  }

  @RequirePerm('monitor:job:query')
  @Get(':jobId')
  findOne(@Param('jobId', { schema: idSchema }) jobId: number) {
    return this.jobs.findOne(jobId);
  }

  @OperLog({ title: '定时任务', businessType: BusinessType.INSERT })
  @RequirePerm('monitor:job:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(
    @Body({ schema: createJobSchema }) body: CreateJob,
    @CurrentUser() user: AuthUser,
  ) {
    return this.jobs.create(body, user.userName);
  }

  @OperLog({ title: '定时任务', businessType: BusinessType.UPDATE })
  @RequirePerm('monitor:job:edit')
  @Put()
  update(
    @Body({ schema: updateJobSchema }) body: UpdateJob,
    @CurrentUser() user: AuthUser,
  ) {
    return this.jobs.update(body, user.userName);
  }

  @OperLog({ title: '定时任务', businessType: BusinessType.DELETE })
  @RequirePerm('monitor:job:remove')
  @Delete(':jobIds')
  remove(@Param('jobIds', { schema: idListSchema }) jobIds: number[]) {
    return this.jobs.remove(jobIds);
  }
}
