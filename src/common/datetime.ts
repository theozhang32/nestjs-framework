/** 若依时间格式：yyyy-MM-dd HH:mm:ss（服务器本地时区） */
export function formatDateTime(
  value: Date | string | null | undefined,
): string | null {
  if (value == null || value === '') {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function parseDateTime(value: string): Date {
  return parseBoundary(value, false);
}

/** 只有日期时，结束边界取当天 23:59:59，便于按天筛选 */
export function parseDateEnd(value: string): Date {
  return parseBoundary(value, true);
}

function parseBoundary(value: string, endOfDay: boolean): Date {
  const trimmed = value.trim();
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}T${endOfDay ? '23:59:59' : '00:00:00'}`
    : trimmed.includes('T')
      ? trimmed
      : trimmed.replace(' ', 'T');
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    throw new Error('时间格式不正确');
  }
  return date;
}
