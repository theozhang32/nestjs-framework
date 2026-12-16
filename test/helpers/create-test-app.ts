import {
  PasswordHasher,
  TokenService,
} from '@nestjs/authentication';
import { MikroORM } from '@mikro-orm/core';
import { Test, type TestingModule } from '@nestjs/testing';
import {
  NestNodeApplication,
  NodeAdapter,
} from '@nestjs/platform-node';
import { Logger } from 'nestjs-pino';
import { AppModule } from '../../src/app.module.js';
import { setupApp } from '../../src/setup-app.js';

export type InjectOptions = Parameters<NestNodeApplication['inject']>[0];

export type TestApp = {
  app: NestNodeApplication;
  module: TestingModule;
  orm: MikroORM;
  /** 签发 Bearer，供 inject 使用 */
  authHeader: (userId: number) => Promise<Record<string, string>>;
  /** 以指定用户身份发请求 */
  injectAs: (
    userId: number,
    options: InjectOptions,
  ) => Promise<Awaited<ReturnType<NestNodeApplication['inject']>>>;
};

/** 启动与 main 相同的应用；可选刷新 schema（空库/集成测试用）。 */
export async function createTestApp(options?: {
  refreshSchema?: boolean;
}): Promise<TestApp> {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }))
    .compile();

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

  const authHeader = async (userId: number) => {
    const { accessToken } = await app.get(TokenService).issue(String(userId));
    return { authorization: `Bearer ${accessToken}` };
  };

  const injectAs = async (userId: number, injectOptions: InjectOptions) => {
    const authorization = await authHeader(userId);
    return app.inject({
      ...injectOptions,
      headers: {
        ...injectOptions.headers,
        ...authorization,
      },
    });
  };

  return { app, module, orm, authHeader, injectAs };
}

export async function closeTestApp(ctx: TestApp | undefined): Promise<void> {
  await ctx?.app.close();
}
