import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { OpsClient } from '../../../tui/client.js';

describe('OpsClient 暂存队列', () => {
  let dir = '';
  let client: OpsClient;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'tui-pending-'));
    client = new OpsClient(
      new URL('http://127.0.0.1:9'),
      join(dir, 'session.json'),
      join(dir, 'pending.json'),
      join(dir, 'downloads'),
    );
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('stage 追加到磁盘队列，pendingText 可读出', async () => {
    const first = await client.stage({
      method: 'POST',
      path: '/system/permission',
      body: { code: 'tool:swagger:list', name: '系统接口', status: '0' },
    });
    expect(first).toContain('POST /system/permission');
    expect(first).toContain('等待确认');

    const card = await client.pendingText();
    expect(card).toContain('tool:swagger:list');

    const raw = JSON.parse(await readFile(join(dir, 'pending.json'), 'utf8')) as unknown[];
    expect(raw).toHaveLength(1);
  });

  it('清空后确认路径应看到空队列', async () => {
    await client.stage({
      method: 'POST',
      path: '/system/permission',
      body: { code: 'tool:swagger:list', name: '系统接口', status: '0' },
    });
    expect(await client.clearPending()).toContain('已清空');
    expect(await client.pendingText()).toBeUndefined();
    expect(await client.commit()).toBe('没有待发送的请求');
  });

  it('可多次 stage 排队', async () => {
    await client.stage({
      method: 'POST',
      path: '/system/permission',
      body: { code: 'a', name: 'A', status: '0' },
    });
    await client.stage({
      method: 'POST',
      path: '/system/permission',
      body: { code: 'b', name: 'B', status: '0' },
    });
    const card = await client.pendingText();
    expect(card).toContain('#1');
    expect(card).toContain('#2');
  });
});
