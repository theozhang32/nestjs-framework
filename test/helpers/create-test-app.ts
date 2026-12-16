import { MikroORM } from '@mikro-orm/core';
import { Test, type TestingModule } from '@nestjs/testing';
import {
  NestNodeApplication,
  NodeAdapter,
} from '@nestjs/platform-node';
import { Logger } from 'nestjs-pino';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/setup-app.js';

export type TestApp = {
  app: NestNodeApplication;
  module: TestingModule;
  orm: MikroORM;
};

/** 启动与 main 相同的应用；可选刷新 schema（空库/集成测试用）。 */
export async function createTestApp(options?: {
  refreshSchema?: boolean;
}): Promise<TestApp> {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = module.createNestApplication<NestNodeApplication>(
    new NodeAdapter(),
    { bufferLogs: true },
  );
  app.useLogger(app.get(Logger));
  setupApp(app);
  await app.init();

  const orm = app.get(MikroORM);
  if (options?.refreshSchema) {
    // MikroORM 7：schema.refresh() 替代旧版 getSchemaGenerator().refreshDatabase()
    await orm.schema.refresh();
  }

  return { app, module, orm };
}

export async function closeTestApp(ctx: TestApp | undefined): Promise<void> {
  await ctx?.app.close();
}
