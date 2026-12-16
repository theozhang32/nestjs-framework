import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

export type Outcome =
  | { kind: 'json'; status: number; body: unknown }
  | { kind: 'file'; status: number; path: string; bytes: number };

export type SendInput = {
  baseUrl: URL;
  method: string;
  pathname: string;
  query: Record<string, string>;
  token?: string;
  json?: unknown;
  form?: FormData;
  downloadDir: string;
  fetchImpl?: typeof fetch;
};

const FILE_FIELDS = new Set(['file', 'avatarfile', 'files']);

export async function send(input: SendInput): Promise<Outcome> {
  const url = new URL(input.baseUrl.href);
  url.pathname = input.pathname;
  url.search = '';
  for (const [key, value] of Object.entries(input.query)) {
    url.searchParams.set(key, value);
  }
  const headers = new Headers();
  if (input.token) {
    headers.set('authorization', `Bearer ${input.token}`);
  }
  let body: BodyInit | undefined;
  if (input.form) {
    body = input.form;
  } else if (input.json !== undefined) {
    headers.set('content-type', 'application/json');
    body = JSON.stringify(input.json);
  }
  const response = await (input.fetchImpl ?? fetch)(url, {
    method: input.method,
    headers,
    body,
  });
  return readOutcome(response, input.downloadDir);
}

export async function formFrom(
  body: Record<string, unknown> | undefined,
  files: PendingFiles | undefined,
): Promise<FormData> {
  const form = new FormData();
  if (files?.file) {
    await appendFile(form, 'file', files.file);
  }
  if (files?.avatarfile) {
    await appendFile(form, 'avatarfile', files.avatarfile);
  }
  for (const filePath of files?.files ?? []) {
    await appendFile(form, 'files', filePath);
  }
  for (const [key, value] of Object.entries(body ?? {})) {
    if (FILE_FIELDS.has(key) || value == null) {
      continue;
    }
    form.append(key, typeof value === 'string' ? value : JSON.stringify(value));
  }
  return form;
}

export function hasFiles(files: PendingFiles | undefined): boolean {
  return Boolean(files?.file || files?.avatarfile || files?.files?.length);
}

export type PendingFiles = {
  file?: string;
  files?: string[];
  avatarfile?: string;
};

export function formatOutcome(
  method: string,
  pathname: string,
  query: Record<string, string>,
  outcome: Outcome,
): string {
  const target = formatTarget(method, pathname, query);
  if (outcome.kind === 'file') {
    return `${target}\n${outcome.path}  ${outcome.bytes} bytes`;
  }
  const body = redact(outcome.body);
  const record = asRecord(body);
  const code = record && 'code' in record ? String(record.code) : '';
  const msg = record && typeof record.msg === 'string' ? record.msg : '';
  const status =
    code === ''
      ? `HTTP ${outcome.status}`
      : `HTTP ${outcome.status}\ncode ${code}  ${msg}`;
  return `${target}\n${status}\n${truncate(JSON.stringify(body, null, 2), 4000)}`;
}

export function formatTarget(
  method: string,
  pathname: string,
  query: Record<string, string>,
  body?: unknown,
  files?: PendingFiles,
): string {
  const search = new URLSearchParams(query).toString();
  const lines = [
    `${method.toUpperCase()} ${pathname}${search ? `?${search}` : ''}`,
  ];
  if (files?.file) {
    lines.push(`file: ${files.file}`);
  }
  if (files?.avatarfile) {
    lines.push(`avatarfile: ${files.avatarfile}`);
  }
  if (files?.files?.length) {
    lines.push(`files: ${files.files.join(', ')}`);
  }
  if (body !== undefined) {
    lines.push(JSON.stringify(redact(body), null, 2));
  }
  return lines.join('\n');
}

async function readOutcome(
  response: Response,
  downloadDir: string,
): Promise<Outcome> {
  const type = response.headers.get('content-type') ?? '';
  const disposition = response.headers.get('content-disposition');
  if (isTextResponse(type, disposition)) {
    const text = await response.text();
    return {
      kind: 'json',
      status: response.status,
      body: parseJson(text),
    };
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!disposition?.includes('attachment') && looksLikeJson(bytes)) {
    return {
      kind: 'json',
      status: response.status,
      body: parseJson(bytes.toString('utf8')),
    };
  }
  await mkdir(downloadDir, { recursive: true });
  const name = `${Date.now()}-${filenameFrom(disposition)}`;
  const path = join(downloadDir, name);
  await writeFile(path, bytes);
  return { kind: 'file', status: response.status, path, bytes: bytes.length };
}

function isTextResponse(type: string, disposition: string | null): boolean {
  if (disposition?.includes('attachment')) {
    return false;
  }
  return type.includes('json') || type.startsWith('text/');
}

function looksLikeJson(bytes: Buffer): boolean {
  const start = bytes.toString('utf8').trimStart()[0];
  return start === '{' || start === '[';
}

function parseJson(text: string): unknown {
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function filenameFrom(disposition: string | null): string {
  const star = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const plain = disposition?.match(/filename="?([^";]+)"?/i)?.[1];
  const raw = star ? decodeURIComponent(star) : plain;
  const cleaned = (raw ?? 'download')
    .replace(/[/\\]/g, '')
    .replace(/\.\./g, '');
  return cleaned || 'download';
}

async function appendFile(
  form: FormData,
  field: string,
  filePath: string,
): Promise<void> {
  const data = await readFile(filePath);
  form.append(field, new Blob([data]), basename(filePath));
}

function redact(value: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }
  if (!('token' in value)) {
    return value;
  }
  return { ...value, token: '***' };
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  return value as Record<string, unknown>;
}

function truncate(text: string, limit: number): string {
  if (text.length <= limit) {
    return text;
  }
  return `${text.slice(0, limit)}\n…`;
}
