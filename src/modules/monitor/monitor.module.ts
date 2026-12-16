import { Module } from '@nestjs/common';
import { OnlineModule } from './online/online.module.js';

/** 监控域：在线用户等（登录/操作日志仍挂在 system 下） */
@Module({
  imports: [OnlineModule],
})
export class MonitorModule {}
