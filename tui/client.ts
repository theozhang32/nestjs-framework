import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { captchaQuestion } from './captcha.js';
import {
  formatOperations,
  isWrite,
  operationsFrom,
  parseTarget,
  searchOperations,
  type Operation,
} from './catalog.js';
import {
  formFrom,
  formatOutcome,
  formatTarget,
  hasFiles,
  send,
  type PendingFiles,
} from './transport.js';

export type Pending = {
  method: string;
  pathname: string;
  query: Record<string, string>;
  body?: Record<string, unknown>;
  files?: PendingFiles;
};

export class OpsClient {
  private operations: Operation[] = [];
  private token?: string;

  constructor(
    private readonly baseUrl: URL,
    private readonly sessionPath: string,
    private readonly pendingPath: string,
    private readonly downloadDir: string,
  ) {}

  async loadSession(): Promise<boolean> {
    this.token = await readJsonToken(this.sessionPath);
    return Boolean(this.token);
  }

  async loadCatalog(): Promise<void> {
    const outcome = await send({
      baseUrl: this.baseUrl,
      method: 'GET',
      pathname: '/swagger-json',
      query: {},
      downloadDir: this.downloadDir,
    });
    if (outcome.kind !== 'json') {
      throw new Error('OpenAPI 文档不是 JSON');
    }
    this.operations = operationsFrom(outcome.body);
  }

  async login(input: {
    username: string;
    password: string;
    code: string;
    uuid: string;
  }): Promise<string> {
    const outcome = await send({
      baseUrl: this.baseUrl,
      method: 'POST',
      pathname: '/login',
      query: {},
      json: {
        username: input.username,
        password: input.password,
        code: input.code,
        uuid: input.uuid,
      },
      downloadDir: this.downloadDir,
    });
    if (outcome.kind === 'json') {
      const token = tokenOf(outcome.body);
      if (token) {
        await writeJson(this.sessionPath, { token });
        this.token = token;
      }
    }
    return formatOutcome('POST', '/login', {}, outcome);
  }

  async captcha(): Promise<{
    question?: string;
    uuid: string;
    enabled: boolean;
  }> {
    const outcome = await send({
      baseUrl: this.baseUrl,
      method: 'GET',
      pathname: '/captchaImage',
      query: {},
      downloadDir: this.downloadDir,
    });
    if (outcome.kind !== 'json') {
      throw new Error('验证码响应不是 JSON');
    }
    const body = asRecord(outcome.body);
    const enabled = body?.captchaEnabled === true;
    const uuid = typeof body?.uuid === 'string' ? body.uuid : '';
    const img = typeof body?.img === 'string' ? body.img : '';
    if (!enabled) {
      return { enabled, uuid };
    }
    if (!img) {
      throw new Error('验证码响应里没有图片');
    }
    return { enabled, uuid, question: captchaQuestion(img) };
  }

  async logout(): Promise<string> {
    const outcome = await send({
      baseUrl: this.baseUrl,
      method: 'POST',
      pathname: '/logout',
      query: {},
      token: this.token,
      downloadDir: this.downloadDir,
    });
    this.token = undefined;
    await rm(this.sessionPath, { force: true });
    return formatOutcome('POST', '/logout', {}, outcome);
  }

  describe(query: string): string {
    return formatOperations(searchOperations(this.operations, query));
  }

  async call(input: {
    method?: string;
    path: string;
    query?: Record<string, unknown>;
  }): Promise<string> {
    const method = (input.method ?? 'GET').toUpperCase();
    const target = parseTarget(input.path, input.query);
    if (method !== 'GET' && method !== 'HEAD') {
      return 'call 只发送 GET 和 HEAD。写操作用 stage，请求尚未发送。';
    }
    if (isWrite(method, target.pathname, target.query)) {
      return '这是写操作。用 stage 收束方法和请求体。请求尚未发送。';
    }
    const outcome = await send({
      baseUrl: this.baseUrl,
      method,
      pathname: target.pathname,
      query: target.query,
      token: this.token,
      downloadDir: this.downloadDir,
    });
    return formatOutcome(method, target.pathname, target.query, outcome);
  }

  async stage(input: {
    method: string;
    path: string;
    query?: Record<string, unknown>;
    body?: Record<string, unknown>;
    files?: PendingFiles;
  }): Promise<string> {
    const method = input.method.toUpperCase();
    const target = parseTarget(input.path, input.query);
    const files = liftFiles(input.body, input.files);
    if (!isWrite(method, target.pathname, target.query)) {
      return '这是读取。用 call 直接发送。';
    }
    const item: Pending = {
      method,
      pathname: target.pathname,
      query: target.query,
      body: input.body,
      files,
    };
    const queue = await readQueue(this.pendingPath);
    queue.push(item);
    await writeQueue(this.pendingPath, queue);
    return `${formatQueue(queue)}\n等待确认（输入 确认 发送全部）`;
  }

  async pendingText(): Promise<string | undefined> {
    const queue = await readQueue(this.pendingPath);
    return queue.length > 0 ? formatQueue(queue) : undefined;
  }

  async clearPending(): Promise<string> {
    const queue = await readQueue(this.pendingPath);
    if (queue.length === 0) {
      return '没有待发送的请求';
    }
    await rm(this.pendingPath, { force: true });
    return `已清空 ${queue.length} 条暂存`;
  }

  async commit(): Promise<string> {
    const queue = await readQueue(this.pendingPath);
    if (queue.length === 0) {
      return '没有待发送的请求';
    }
    const results: string[] = [];
    for (let index = 0; index < queue.length; index += 1) {
      const pending = queue[index]!;
      try {
        const files = hasFiles(pending.files);
        const outcome = await send({
          baseUrl: this.baseUrl,
          method: pending.method,
          pathname: pending.pathname,
          query: pending.query,
          token: this.token,
          json: files ? undefined : pending.body,
          form: files ? await formFrom(pending.body, pending.files) : undefined,
          downloadDir: this.downloadDir,
        });
        results.push(
          `#${index + 1}\n${formatOutcome(
            pending.method,
            pending.pathname,
            pending.query,
            outcome,
          )}`,
        );
        if (outcome.kind === 'json' && isBizFailure(outcome.body)) {
          await writeQueue(this.pendingPath, queue.slice(index + 1));
          results.push(
            `第 ${index + 1} 条业务失败，已发送 ${index + 1}/${queue.length}，剩余 ${queue.length - index - 1} 条仍暂存`,
          );
          return results.join('\n\n');
        }
      } catch (error) {
        await writeQueue(this.pendingPath, queue.slice(index));
        results.push(
          `#${index + 1}\n${error instanceof Error ? error.message : '请求失败'}`,
        );
        results.push(
          `第 ${index + 1} 条发送失败，已发送 ${index}/${queue.length}，剩余 ${queue.length - index} 条仍暂存`,
        );
        return results.join('\n\n');
      }
    }
    await rm(this.pendingPath, { force: true });
    results.push(`全部发送完成 ${queue.length}/${queue.length}`);
    return results.join('\n\n');
  }
}

function formatQueue(queue: Pending[]): string {
  return queue
    .map(
      (pending, index) =>
        `#${index + 1}\n${formatTarget(
          pending.method,
          pending.pathname,
          pending.query,
          pending.body,
          pending.files,
        )}`,
    )
    .join('\n\n');
}

function liftFiles(
  body: Record<string, unknown> | undefined,
  files: PendingFiles | undefined,
): PendingFiles | undefined {
  const lifted: PendingFiles = { ...files };
  if (typeof body?.file === 'string') {
    lifted.file ??= body.file;
  }
  if (typeof body?.avatarfile === 'string') {
    lifted.avatarfile ??= body.avatarfile;
  }
  if (typeof body?.files === 'string') {
    lifted.files ??= [body.files];
  } else if (Array.isArray(body?.files)) {
    const paths = body.files.filter((item) => typeof item === 'string');
    if (paths.length > 0) {
      lifted.files ??= paths;
    }
  }
  if (!lifted.file && !lifted.avatarfile && !(lifted.files?.length ?? 0)) {
    return undefined;
  }
  return lifted;
}

async function readQueue(path: string): Promise<Pending[]> {
  try {
    const parsed = JSON.parse(await readFile(path, 'utf8')) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter(isPending);
    }
    // 兼容旧版单条暂存
    if (isPending(parsed)) {
      return [parsed];
    }
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray((parsed as { items?: unknown }).items)
    ) {
      return (parsed as { items: unknown[] }).items.filter(isPending);
    }
    return [];
  } catch {
    return [];
  }
}

async function writeQueue(path: string, queue: Pending[]): Promise<void> {
  if (queue.length === 0) {
    await rm(path, { force: true });
    return;
  }
  await writeJson(path, queue);
}

function isPending(value: unknown): value is Pending {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const item = value as Pending;
  return typeof item.method === 'string' && typeof item.pathname === 'string';
}

function isBizFailure(body: unknown): boolean {
  const code = asRecord(body)?.code;
  return typeof code === 'number' && code !== 0;
}

async function readJsonToken(path: string): Promise<string | undefined> {
  try {
    const parsed = JSON.parse(await readFile(path, 'utf8')) as {
      token?: unknown;
    };
    return typeof parsed.token === 'string' && parsed.token
      ? parsed.token
      : undefined;
  } catch {
    return undefined;
  }
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value), { mode: 0o600 });
}

function tokenOf(body: unknown): string | undefined {
  const token = asRecord(body)?.token;
  return typeof token === 'string' && token ? token : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  return value as Record<string, unknown>;
}
