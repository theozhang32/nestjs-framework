import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  closeTestApp,
  createTestApp,
  type TestApp,
} from '../../helpers/create-test-app.js';
import { seedSystem, type SystemSeed } from '../../helpers/seed-system.js';

/** 最小合法 PNG */
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex',
);

function multipart(
  field: string,
  fileName: string,
  data: Buffer,
  type: string,
) {
  const boundary = '----NestBoundary';
  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="${field}"; filename="${fileName}"\r\n` +
        `Content-Type: ${type}\r\n\r\n`,
    ),
    data,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  return {
    body,
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

describe('File upload (e2e)', () => {
  let ctx: TestApp;
  let seed: SystemSeed;
  let uploadDir: string;
  const previousUploadDir = process.env.UPLOAD_DIR;

  beforeAll(async () => {
    uploadDir = await mkdtemp(join(tmpdir(), 'nestjs-upload-'));
    process.env.UPLOAD_DIR = uploadDir;
    ctx = await createTestApp({ refreshSchema: true });
    seed = await seedSystem(ctx.orm.em.fork());
  }, 60_000);

  afterAll(async () => {
    await closeTestApp(ctx);
    if (previousUploadDir === undefined) {
      delete process.env.UPLOAD_DIR;
    } else {
      process.env.UPLOAD_DIR = previousUploadDir;
    }
    await rm(uploadDir, { recursive: true, force: true });
  });

  it('上传后可通过 /profile 访问', async () => {
    const part = multipart('file', 'dot.png', PNG, 'image/png');
    const uploaded = await ctx.injectAs(seed.admin.userId, {
      method: 'POST',
      url: '/file/upload',
      headers: { 'content-type': part.contentType },
      payload: part.body,
    });
    expect(uploaded.statusCode).toBe(200);
    const body = JSON.parse(uploaded.body) as {
      code: number;
      fileName: string;
      url: string;
    };
    expect(body.code).toBe(0);
    expect(body.fileName).toMatch(/^\/profile\/upload\//);
    expect(body.url).toContain(body.fileName);

    const served = await ctx.app.inject({
      method: 'GET',
      url: body.fileName,
    });
    expect(served.statusCode).toBe(200);
    expect(served.headers['content-type']).toMatch(/image\/png/);
    expect(Buffer.from(served.rawPayload)).toEqual(PNG);
  });
});
