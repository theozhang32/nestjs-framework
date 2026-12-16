export function resolveOrder(
  column: string | undefined,
  direction: 'asc' | 'desc',
  allowed: readonly string[],
  fallback: Record<string, 'asc' | 'desc'>,
): Record<string, 'asc' | 'desc'> {
  if (column && allowed.includes(column)) {
    return { [column]: direction };
  }
  return fallback;
}
