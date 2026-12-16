const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head']);

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const DELETE_TRUE = new Set(['true', '1', 'yes', 'on']);

export type Operation = {
  method: string;
  path: string;
  summary: string;
  params: string[];
  body: string[];
};

type Json = Record<string, unknown>;

export function isWrite(
  method: string,
  pathname: string,
  query: Record<string, string>,
): boolean {
  const normalized = method.toUpperCase();
  if (WRITE_METHODS.has(normalized)) {
    return true;
  }
  if (normalized === 'GET' || normalized === 'HEAD') {
    return (
      pathname === '/file/download' &&
      DELETE_TRUE.has((query.delete ?? '').toLowerCase())
    );
  }
  return true;
}

export function parseTarget(
  rawPath: string,
  query?: Record<string, unknown>,
): { pathname: string; query: Record<string, string> } {
  const [pathPart, search] = rawPath.split('?');
  const pathname = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  if (pathname.includes('..') || pathname.includes('://')) {
    throw new Error(`非法路径 ${rawPath}`);
  }
  const merged = new URLSearchParams(search ?? '');
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value == null || value === '') {
      continue;
    }
    merged.set(key, stringifyQuery(value));
  }
  return { pathname, query: Object.fromEntries(merged) };
}

export function operationsFrom(doc: unknown): Operation[] {
  const paths = asRecord(asRecord(doc).paths);
  const operations: Operation[] = [];
  for (const [path, item] of Object.entries(paths)) {
    const methods = asRecord(item);
    for (const [method, operation] of Object.entries(methods)) {
      if (!HTTP_METHODS.has(method)) {
        continue;
      }
      const op = asRecord(operation);
      operations.push({
        method: method.toUpperCase(),
        path,
        summary: stringValue(op.summary) || stringValue(op.description),
        params: parameterLines(doc, op.parameters),
        body: bodyLines(doc, op.requestBody),
      });
    }
  }
  return operations;
}

export function searchOperations(
  operations: Operation[],
  query: string,
  limit = 6,
): Operation[] {
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);
  const ranked = operations
    .map((operation) => ({
      operation,
      score: scoreOperation(operation, tokens, query),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  return ranked.slice(0, limit).map((item) => item.operation);
}

export function formatOperations(operations: Operation[]): string {
  if (operations.length === 0) {
    return '没有匹配的接口';
  }
  return operations
    .map((operation) => {
      const lines = [
        `${operation.method} ${operation.path}  ${operation.summary}`,
      ];
      if (operation.params.length > 0) {
        lines.push(`参数: ${operation.params.join('；')}`);
      }
      if (operation.body.length > 0) {
        lines.push(`请求体: ${operation.body.join('；')}`);
      }
      return lines.join('\n');
    })
    .join('\n\n');
}

function scoreOperation(
  operation: Operation,
  tokens: string[],
  raw: string,
): number {
  const haystack = [
    operation.method,
    operation.path,
    operation.summary,
    ...operation.params,
    ...operation.body,
  ]
    .join(' ')
    .toLowerCase();
  if (tokens.length > 0 && tokens.every((token) => haystack.includes(token))) {
    return tokens.length + 1;
  }
  const query = raw.toLowerCase();
  if (operation.summary && query.includes(operation.summary.toLowerCase())) {
    return 2;
  }
  if (query.includes(operation.path.toLowerCase())) {
    return 1;
  }
  return 0;
}

function parameterLines(doc: unknown, parameters: unknown): string[] {
  if (!Array.isArray(parameters)) {
    return [];
  }
  return parameters.map((parameter) => {
    const item = asRecord(resolveRef(doc, parameter));
    const schema = asRecord(resolveRef(doc, item.schema));
    const name = stringValue(item.name) || '未命名';
    const where = stringValue(item.in);
    const description =
      stringValue(item.description) || stringValue(schema.description);
    return [where, name, stringValue(schema.type), description]
      .filter(Boolean)
      .join(' ');
  });
}

function bodyLines(doc: unknown, requestBody: unknown): string[] {
  const body = asRecord(resolveRef(doc, requestBody));
  const content = asRecord(body.content);
  const lines: string[] = [];
  for (const [contentType, media] of Object.entries(content)) {
    const schema = objectSchema(doc, asRecord(media).schema);
    const fields = Object.entries(schema.properties).map(([name, field]) => {
      const item = asRecord(resolveRef(doc, field));
      return [
        name,
        stringValue(item.type),
        stringValue(item.format),
        stringValue(item.description),
      ]
        .filter(Boolean)
        .join(' ');
    });
    if (fields.length > 0) {
      lines.push(`${contentType}: ${fields.join('，')}`);
    }
  }
  return lines;
}

function objectSchema(
  doc: unknown,
  schema: unknown,
  depth = 0,
): { properties: Json } {
  if (depth > 6) {
    return { properties: {} };
  }
  const resolved = asRecord(resolveRef(doc, schema, depth));
  const properties: Json = { ...asRecord(resolved.properties) };
  if (Array.isArray(resolved.allOf)) {
    for (const part of resolved.allOf) {
      const child = objectSchema(doc, part, depth + 1);
      Object.assign(properties, child.properties);
    }
  }
  return { properties };
}

function resolveRef(doc: unknown, value: unknown, depth = 0): unknown {
  if (depth > 6 || !value || typeof value !== 'object') {
    return value;
  }
  const ref = stringValue(asRecord(value).$ref);
  if (!ref.startsWith('#/')) {
    return value;
  }
  let current: unknown = doc;
  for (const part of ref.slice(2).split('/')) {
    current = asRecord(current)[decodeURIComponent(part)];
  }
  return resolveRef(doc, current, depth + 1);
}

function stringifyQuery(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map((item) => stringifyQuery(item)).join(',');
  }
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }
  return JSON.stringify(value);
}

function asRecord(value: unknown): Json {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  return value as Json;
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
