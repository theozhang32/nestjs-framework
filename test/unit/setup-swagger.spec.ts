import { Controller, Get } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import { setupSwagger } from '../../src/setup-swagger.js';

@Controller('probe')
class ProbeController {
  @Get()
  ping() {
    return { ok: true };
  }
}

describe('setupSwagger', () => {
  let app: NestNodeApplication;
  const previousNodeEnv = process.env.NODE_ENV;

  afterEach(async () => {
    process.env.NODE_ENV = previousNodeEnv;
    await app?.close();
  });

  async function boot() {
    const module = await Test.createTestingModule({
      controllers: [ProbeController],
    }).compile();
    app = module.createNestApplication<NestNodeApplication>(new NodeAdapter());
    setupSwagger(app);
    await app.init();
  }

  it('非生产环境提供 OpenAPI 文档和 Bearer 方案', async () => {
    process.env.NODE_ENV = 'development';
    await boot();

    const result = await app.inject({ method: 'GET', url: '/swagger-json' });

    expect(result.statusCode).toBe(200);
    const document = JSON.parse(result.body) as {
      info: { title: string };
      paths: Record<string, unknown>;
      security: unknown;
      components: {
        securitySchemes: Record<string, { type: string; scheme: string }>;
      };
    };
    expect(document.info.title).toBe('Nestjs Framework API');
    expect(document.paths['/probe']).toBeDefined();
    expect(document.components.securitySchemes.bearer).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    });
    expect(document.security).toEqual([{ bearer: [] }]);
  });

  it('生产环境不挂文档', async () => {
    process.env.NODE_ENV = 'production';
    await boot();

    const result = await app.inject({ method: 'GET', url: '/swagger-json' });

    expect(result.statusCode).toBe(404);
  });
});
