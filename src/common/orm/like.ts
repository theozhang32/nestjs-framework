/** LIKE 包含匹配，转义 %、_ 和反斜杠 */
export function likeContains(value: string): string {
  const escaped = value.replace(/[\\%_]/g, (char) => `\\${char}`);
  return `%${escaped}%`;
}
