import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { JobLogController } from './job-log.controller.js';
import { JobLog } from './job-log.entity.js';
import { JobLogService } from './job-log.service.js';
import { JobTaskRegistry } from './job-task.registry.js';
import { JobController } from './job.controller.js';
import { Job } from './job.entity.js';
import { JobRunner } from './job.runner.js';
import { JobScheduler } from './job.scheduler.js';
import { JobService } from './job.service.js';
import { RyTask } from './ry-task.js';

const entities = MikroOrmModule.forFeature([Job, JobLog]);

@Module({
  imports: [entities],
  controllers: [JobController, JobLogController],
  providers: [
    JobService,
    JobLogService,
    JobScheduler,
    JobRunner,
    JobTaskRegistry,
    RyTask,
  ],
  exports: [entities, JobService],
})
export class JobModule {}
