import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module.js';
import { OnlineController } from './online.controller.js';
import { OnlineService } from './online.service.js';

@Module({
  imports: [AuthModule],
  controllers: [OnlineController],
  providers: [OnlineService],
})
export class OnlineModule {}
