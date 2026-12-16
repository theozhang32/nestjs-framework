import 'dotenv/config';
import { defineConfig } from '@mikro-orm/mysql';
import { Migrator } from '@mikro-orm/migrations';
import { EntityGenerator } from '@mikro-orm/entity-generator';

/**
 * MikroORM 配置（CLI 与 Nest 共用）。
 * - 领域实体定义：各领域 module 下的 `*.entity.ts`（defineEntity + class），勿放 generated-entities
 * - `src/generated-entities/`：仅存放 `generate-entities` 产物，禁止手改
 * - `src/migrations/`：迁移文件
 */
export default defineConfig({
  clientUrl: process.env.DATABASE_URL,
  // 相对项目根目录；领域实体用 *.entity.ts，生成产物在 generated-entities/ 不参与发现
  entities: ['./dist/**/*.entity.js'],
  entitiesTs: ['./src/**/*.entity.ts'],
  extensions: [Migrator, EntityGenerator],
  migrations: {
    path: './dist/migrations',
    pathTs: './src/migrations',
    glob: '!(*.d).{js,ts,cjs}',
  },
  entityGenerator: {
    path: './src/generated-entities',
    entityDefinition: 'defineEntity',
    esmImport: true,
    forceUndefined: false,
  },
  discovery: {
    // 领域实体尚未落地时允许空元数据；有实体后仍可保留
    warnWhenNoEntities: false,
  },
  debug: process.env.LOG_LEVEL === 'debug',
});
