import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { User } from '../user/user.entity.js';
import { DeptController } from './dept.controller.js';
import { Dept } from './dept.entity.js';
import { DeptService } from './dept.service.js';

const entities = MikroOrmModule.forFeature([Dept, User]);

@Module({
  imports: [entities],
  controllers: [DeptController],
  providers: [DeptService],
  exports: [entities, DeptService],
})
export class DeptModule {}
