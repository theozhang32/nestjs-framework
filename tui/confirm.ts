/** 操作者确认发送暂存队列的口令（整行匹配，避免「确认一下有没有」误发）。 */
const CONFIRM_LINES = new Set([
  '确认',
  '确认发送',
  '确认全部',
  '发送',
  '发送全部',
  '发送暂存',
  'confirm',
  'yes',
]);

export function isConfirmLine(line: string): boolean {
  return CONFIRM_LINES.has(line.trim().toLowerCase());
}
