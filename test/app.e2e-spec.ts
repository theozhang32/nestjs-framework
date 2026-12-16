import { Test, type TestingModule } from '@nestjs/testing';
import {
  NestNodeApplication,
  NodeAdapter,
} from '@nestjs/platform-node';
import { Logger } from 'nestjs-pino';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/setup-app.js';

describe('AppController (e2e)', () => {
  let app: NestNodeApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestNodeApplication>(
      new NodeAdapter(),
      { bufferLogs: true },
    );
    app.useLogger(app.get(Logger));
    setupApp(app);
    await app.init();
  });

  it('/ (GET)', async () => {
    const result = await app.inject({ method: 'GET', url: '/' });
    expect(result.statusCode).toEqual(200);
    expect(JSON.parse(result.body)).toEqual({
      code: 0,
      msg: '操作成功',
      data: 'Hello World!',
    });
  });

  afterEach(async () => {
    await app.close();
  });
});
