import type { JobArg } from './invoke-target.js';

/** 定时任务可调用的 bean。名字对应 invokeTarget 里点号前的一段。 */
export interface JobTask {
  readonly name: string;
  invoke(method: string, args: JobArg[]): Promise<void> | void;
}
