import { Module } from '@nestjs/common';
import { LogininforModule } from './logininfor/logininfor.module.js';
import { OnlineModule } from './online/online.module.js';
import { OperLogModule } from './operlog/operlog.module.js';

/** 监控域：在线用户、操作日志、登录日志 */
@Module({
  imports: [OnlineModule, OperLogModule, LogininforModule],
  exports: [OperLogModule, LogininforModule],
})
export class MonitorModule {}
