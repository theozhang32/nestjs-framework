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
import { LOGIN_USER_KEY_CLAIM } from '../../src/modules/auth/login-session.js';
import { LoginSessionService } from '../../src/modules/auth/login-session.service.js';
import { setupApp } from '../../src/setup-app.js';

export type InjectOptions = Parameters<NestNodeApplication['inject']>[0];

export type TestApp = {
  app: NestNodeApplication;
  module: TestingModule;
  orm: MikroORM;
  /** 签发带会话的 Bearer，供 inject 使用 */
  authHeader: (
    userId: number,
    opts?: { userName?: string; deptName?: string },
  ) => Promise<Record<string, string>>;
  /** 以指定用户身份发请求（自动建登录会话） */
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

  const authHeader = async (
    userId: number,
    opts?: { userName?: string; deptName?: string },
  ) => {
    const sessions = app.get(LoginSessionService);
    const session = await sessions.create({
      userId,
      userName: opts?.userName ?? `user${userId}`,
      deptName: opts?.deptName ?? null,
      ipaddr: '127.0.0.1',
      userAgent: 'vitest',
    });
    const { accessToken } = await app.get(TokenService).issue(String(userId), {
      method: 'password',
      claims: { [LOGIN_USER_KEY_CLAIM]: session.tokenId },
    });
    return { authorization: `Bearer ${accessToken}` };
  };

  const injectAs = async (userId: number, injectOptions: InjectOptions) => {
    const authorization = await authHeader(userId);
    const base =
      typeof injectOptions === 'string'
        ? { url: injectOptions }
        : injectOptions;
    return app.inject({
      ...base,
      headers: {
        ...(base.headers ?? {}),
        ...authorization,
      },
    });
  };

  return { app, module, orm, authHeader, injectAs };
}

export async function closeTestApp(ctx: TestApp | undefined): Promise<void> {
  await ctx?.app.close();
}
