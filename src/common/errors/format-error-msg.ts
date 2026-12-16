/** 用 `{}` 占位符格式化错误文案（对齐 ruoyi-vue-pro ServiceExceptionUtil） */
export function formatErrorMsg(
  _code: number,
  messagePattern: string,
  params: readonly unknown[] = [],
): string {
  if (params.length === 0) {
    return messagePattern;
  }

  let result = '';
  let cursor = 0;
  let paramIndex = 0;

  while (paramIndex < params.length) {
    const next = messagePattern.indexOf('{}', cursor);
    if (next === -1) {
      return cursor === 0 ? messagePattern : result + messagePattern.slice(cursor);
    }
    result += messagePattern.slice(cursor, next);
    result += String(params[paramIndex]);
    cursor = next + 2;
    paramIndex += 1;
  }

  return result + messagePattern.slice(cursor);
}
