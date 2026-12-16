import { type FilterQuery, raw } from '@mikro-orm/core';
import type { ScopeSql } from '../../modules/system/shared/data-scope.js';

export function withRaw<T extends object>(
  where: FilterQuery<T>,
  scope: ScopeSql,
): FilterQuery<T> {
  const extra = {
    [raw(scope.sql, scope.params)]: [],
  } as FilterQuery<T>;
  return { $and: [where, extra] } as FilterQuery<T>;
}
