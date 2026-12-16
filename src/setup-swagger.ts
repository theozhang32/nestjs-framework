import { createRequire } from 'node:module';
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

type PackageJson = { name?: string; version?: string };

const require = createRequire(import.meta.url);
const pkg = require('../package.json') as PackageJson;

/** 包名式字符串 → 展示标题，如 `nestjs-framework` → `Nestjs Framework`。 */
function formatDisplayName(value: string): string {
  return value
    .trim()
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

/**
 * 挂上 Swagger UI（`/swagger`）和 OpenAPI JSON（`/swagger-json`）。
 * 这两条路由在 Nest 路由之外，全局守卫覆盖不到，所以生产环境不挂。
 */
export function setupSwagger(app: INestApplication): void {
  if (process.env.NODE_ENV === 'production') {
    return;
  }

  const title = `${formatDisplayName(pkg.name ?? 'api')} API`;

  const config = new DocumentBuilder()
    .setTitle(title)
    .setDescription('后台管理接口')
    .setVersion(pkg.version ?? '1.0')
    .addBearerAuth()
    .addSecurityRequirements('bearer')
    .build();

  SwaggerModule.setup('swagger', app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
