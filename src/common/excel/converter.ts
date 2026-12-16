/** 解析若依 `0=男,1=女` 形式表达式 */
export function parseConverter(exp: string): {
  toLabel: Map<string, string>;
  toValue: Map<string, string>;
} {
  const toLabel = new Map<string, string>();
  const toValue = new Map<string, string>();
  for (const part of exp.split(',')) {
    const idx = part.indexOf('=');
    if (idx <= 0) {
      continue;
    }
    const value = part.slice(0, idx).trim();
    const label = part.slice(idx + 1).trim();
    if (!value) {
      continue;
    }
    toLabel.set(value, label);
    toValue.set(label, value);
    toValue.set(value, value);
  }
  return { toLabel, toValue };
}

export function applyExportConverter(
  value: unknown,
  converter?: string,
): string {
  if (value == null) {
    return '';
  }
  const raw = String(value);
  if (!converter) {
    return raw;
  }
  return parseConverter(converter).toLabel.get(raw) ?? raw;
}

export function applyImportConverter(
  cell: string,
  converter?: string,
): string {
  const trimmed = cell.trim();
  if (!converter || trimmed === '') {
    return trimmed;
  }
  return parseConverter(converter).toValue.get(trimmed) ?? trimmed;
}
