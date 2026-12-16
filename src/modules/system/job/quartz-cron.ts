import { CronTime } from 'cron';

/** Quartz 六段：秒 分 时 日 月 周。译成 `cron` 包能跑的表达式，原串仍存库。 */
const FIELD_MIN = [0, 0, 0, 1, 1, 0];
const FIELD_MAX = [59, 59, 23, 31, 12, 6];
const DAY_OF_MONTH = 3;
const DAY_OF_WEEK = 5;

const MONTH_NAMES = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];
const DOW_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export function cronErrorMessage(
  action: '新增' | '修改',
  jobName: string,
): string {
  return `${action}任务'${jobName}'失败，Cron表达式不正确`;
}

/** 翻译失败或 `cron` 不接受时返回 null。 */
export function toStandardCron(expression: string): string | null {
  const translated = translateQuartz(expression);
  if (!translated) {
    return null;
  }
  return CronTime.validateCronExpression(translated).valid ? translated : null;
}

/** 下一次触发时间。没有未来触发点时返回 null（任务视为已过期）。 */
export function nextFireTime(
  expression: string,
  from = new Date(),
): Date | null {
  const cron = toStandardCron(expression);
  if (!cron) {
    return null;
  }
  try {
    const next = new CronTime(cron).getNextDateFrom(from).toJSDate();
    if (Number.isNaN(next.getTime())) {
      return null;
    }
    return next;
  } catch {
    return null;
  }
}

function translateQuartz(expression: string): string | null {
  const fields = expression.trim().split(/\s+/);
  if (fields.length === 7) {
    if (fields[6] !== '*') {
      return null;
    }
    fields.pop();
  }
  if (fields.length !== 6) {
    return null;
  }
  if (fields.some((field) => hasUnsupportedToken(field))) {
    return null;
  }
  const dayOfMonth = fields[DAY_OF_MONTH];
  const dayOfWeek = fields[DAY_OF_WEEK];
  if (!dayOfMonth || !dayOfWeek) {
    return null;
  }
  if (!isOpen(dayOfMonth) && !isOpen(dayOfWeek)) {
    return null;
  }
  if (
    fields.some(
      (field, index) =>
        field.includes('?') && index !== DAY_OF_MONTH && index !== DAY_OF_WEEK,
    )
  ) {
    return null;
  }
  const converted = fields.map((field, index) => convertField(field, index));
  if (converted.some((field) => field == null)) {
    return null;
  }
  return converted.join(' ');
}

function isOpen(field: string): boolean {
  return field === '*' || field === '?';
}

/** `L` / `W` / `#` 以及名字里的字母拆开后再判断，避免把 JUL、WED 误判成特殊符。 */
function hasUnsupportedToken(field: string): boolean {
  const rest = field
    .toUpperCase()
    .replace(
      /SUN|MON|TUE|WED|THU|FRI|SAT|JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC/g,
      '',
    );
  return /[LWC#]/.test(rest);
}

function convertField(field: string, index: number): string | null {
  if (field === '?') {
    return '*';
  }
  const parts = field.split(',');
  const converted: string[] = [];
  for (const part of parts) {
    const next = convertPart(part, index);
    if (next == null) {
      return null;
    }
    converted.push(next);
  }
  return converted.join(',');
}

function convertPart(part: string, index: number): string | null {
  const stepMatch = /^(.*)\/(\d+)$/.exec(part);
  const base = stepMatch?.[1] ?? part;
  const step = stepMatch ? Number(stepMatch[2]) : null;
  if (step === 0) {
    return null;
  }
  if (base === '*' || base === '?') {
    return step ? `*/${step}` : '*';
  }
  if (base.includes('-')) {
    const [start, end, extra] = base.split('-');
    if (!start || !end || extra !== undefined) {
      return null;
    }
    const left = convertAtom(start, index);
    const right = convertAtom(end, index);
    if (left == null || right == null) {
      return null;
    }
    return `${left}-${right}${step ? `/${step}` : ''}`;
  }
  const atom = convertAtom(base, index);
  if (atom == null) {
    return null;
  }
  if (!step) {
    return atom;
  }
  if (!/^\d+$/.test(atom)) {
    return `${atom}/${step}`;
  }
  const start = Number(atom);
  const min = FIELD_MIN[index] ?? 0;
  const max = FIELD_MAX[index] ?? 0;
  if (start < min || start > max) {
    return null;
  }
  if (start === min) {
    return `*/${step}`;
  }
  return `${start}-${max}/${step}`;
}

function convertAtom(token: string, index: number): string | null {
  if (/^\d+$/.test(token)) {
    const value = Number(token);
    if (index === DAY_OF_WEEK) {
      if (value < 1 || value > 7) {
        return null;
      }
      return String(value - 1);
    }
    const min = FIELD_MIN[index] ?? 0;
    const max = FIELD_MAX[index] ?? 0;
    if (value < min || value > max) {
      return null;
    }
    return String(value);
  }
  if (/^[A-Za-z]+$/.test(token)) {
    const upper = token.toUpperCase();
    const names =
      index === DAY_OF_WEEK ? DOW_NAMES : index === 4 ? MONTH_NAMES : [];
    return names.includes(upper) ? upper : null;
  }
  return null;
}
