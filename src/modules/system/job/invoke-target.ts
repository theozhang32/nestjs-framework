export type JobArg = string | boolean | number;

export type ParsedInvoke = {
  bean: string;
  method: string;
  args: JobArg[];
};

export type InvokeTargetIssue =
  'rmi' | 'ldap' | 'http' | 'forbidden' | 'whitelist';

const FORBIDDEN = [
  'java.net.url',
  'javax.naming.initialcontext',
  'org.yaml.snakeyaml',
  'org.springframework',
  'org.apache',
  'com.ruoyi.common.utils.file',
  'com.ruoyi.common.config',
  'com.ruoyi.generator',
];

const TARGET =
  /^([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z_][A-Za-z0-9_]*)(?:\(([\s\S]*)\))?$/;

export function invokeTargetMessage(
  action: '新增' | '修改',
  jobName: string,
  issue: InvokeTargetIssue,
): string {
  const head = `${action}任务'${jobName}'失败，目标字符串`;
  switch (issue) {
    case 'rmi':
      return `${head}不允许'rmi'调用`;
    case 'ldap':
      return `${head}不允许'ldap(s)'调用`;
    case 'http':
      return `${head}不允许'http(s)'调用`;
    case 'forbidden':
      return `${head}存在违规`;
    case 'whitelist':
      return `${head}不在白名单内`;
  }
}

/**
 * 只接受已注册 bean 的 `bean.method` / `bean.method(...)`。
 * 带包名的类（点号多于一个）解析失败，按不在白名单拒绝。
 */
export function inspectInvokeTarget(
  target: string,
  knownBeans: ReadonlySet<string>,
): InvokeTargetIssue | null {
  const lower = target.toLowerCase();
  if (lower.includes('rmi:')) {
    return 'rmi';
  }
  if (lower.includes('ldap:') || lower.includes('ldaps:')) {
    return 'ldap';
  }
  if (lower.includes('http://') || lower.includes('https://')) {
    return 'http';
  }
  if (FORBIDDEN.some((item) => lower.includes(item))) {
    return 'forbidden';
  }
  const parsed = parseInvokeTarget(target);
  if (!parsed || !knownBeans.has(parsed.bean)) {
    return 'whitelist';
  }
  return null;
}

export function parseInvokeTarget(target: string): ParsedInvoke | null {
  const matched = TARGET.exec(target.trim());
  if (!matched) {
    return null;
  }
  const bean = matched[1];
  const method = matched[2];
  if (!bean || !method) {
    return null;
  }
  const body = matched[3];
  if (body == null || body.trim() === '') {
    return { bean, method, args: [] };
  }
  const rawArgs = splitArgs(body);
  if (!rawArgs) {
    return null;
  }
  const args: JobArg[] = [];
  for (const raw of rawArgs) {
    const arg = parseArg(raw);
    if (arg === undefined) {
      return null;
    }
    args.push(arg);
  }
  return { bean, method, args };
}

function splitArgs(body: string): string[] | null {
  const parts: string[] = [];
  let current = '';
  let quote: "'" | '"' | null = null;
  for (const ch of body) {
    if (quote) {
      current += ch;
      if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === ',') {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (quote) {
    return null;
  }
  parts.push(current.trim());
  return parts;
}

function parseArg(raw: string): JobArg | undefined {
  if (
    (raw.startsWith("'") && raw.endsWith("'") && raw.length >= 2) ||
    (raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2)
  ) {
    return raw.slice(1, -1);
  }
  if (/^true$/i.test(raw)) {
    return true;
  }
  if (/^false$/i.test(raw)) {
    return false;
  }
  if (/^-?\d+L$/i.test(raw)) {
    return Number(raw.slice(0, -1));
  }
  if (/^-?\d+(?:\.\d+)?D$/i.test(raw)) {
    return Number(raw.slice(0, -1));
  }
  if (/^-?\d+$/.test(raw)) {
    return Number(raw);
  }
  return undefined;
}
