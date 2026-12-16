import { Injectable } from '@nestjs/common';
import { parseInvokeTarget } from './invoke-target.js';
import type { JobTask } from './job-task.js';
import { RyTask } from './ry-task.js';

@Injectable()
export class JobTaskRegistry {
  private readonly tasks = new Map<string, JobTask>();

  constructor(ryTask: RyTask) {
    this.register(ryTask);
  }

  get names(): ReadonlySet<string> {
    return new Set(this.tasks.keys());
  }

  register(task: JobTask): void {
    this.tasks.set(task.name, task);
  }

  async invoke(target: string): Promise<void> {
    const parsed = parseInvokeTarget(target);
    if (!parsed) {
      throw new Error(`调用目标无法解析: ${target}`);
    }
    const task = this.tasks.get(parsed.bean);
    if (!task) {
      throw new Error(`调用目标不在白名单内: ${parsed.bean}`);
    }
    await task.invoke(parsed.method, parsed.args);
  }
}
