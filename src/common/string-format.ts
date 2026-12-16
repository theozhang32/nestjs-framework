/**
 * 把包名式字符串格式化成展示标题。
 * 例如 `nestjs-framework` → `Nestjs Framework`。
 */
export function formatDisplayName(value: string): string {
  return value
    .trim()
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}
