import { Injectable, Logger } from '@nestjs/common';
import type { JobArg } from './invoke-target.js';
import type { JobTask } from './job-task.js';

/** 与若依 `ryTask` 对齐的示例任务，供种子数据和调用目标演示。 */
@Injectable()
export class RyTask implements JobTask {
  readonly name = 'ryTask';
  private readonly logger = new Logger(RyTask.name);

  invoke(method: string, args: JobArg[]): void {
    switch (method) {
      case 'ryNoParams':
        if (args.length !== 0) {
          throw new Error('ryNoParams 不接受参数');
        }
        this.logger.log('执行无参方法');
        return;
      case 'ryParams':
        if (args.length !== 1 || typeof args[0] !== 'string') {
          throw new Error('ryParams 需要一个字符串参数');
        }
        this.logger.log(`执行有参方法：${args[0]}`);
        return;
      case 'ryMultipleParams': {
        const [text, flag, longValue, doubleValue, intValue] = args;
        if (
          args.length !== 5 ||
          typeof text !== 'string' ||
          typeof flag !== 'boolean' ||
          typeof longValue !== 'number' ||
          typeof doubleValue !== 'number' ||
          typeof intValue !== 'number'
        ) {
          throw new Error('ryMultipleParams 参数不匹配');
        }
        this.logger.log(
          `执行多参方法： 字符串类型${text}，布尔类型${flag}，长整型${longValue}，浮点型${doubleValue}，整形${intValue}`,
        );
        return;
      }
      default:
        throw new Error(`任务方法不存在: ${this.name}.${method}`);
    }
  }
}
