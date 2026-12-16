import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Job } from './job.entity.js';
import { JobLog } from './job-log.entity.js';

@Module({
  imports: [MikroOrmModule.forFeature([Job, JobLog])],
  exports: [MikroOrmModule],
})
export class JobModule {}
