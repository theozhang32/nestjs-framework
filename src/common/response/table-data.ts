import { AJAX_SUCCESS_CODE } from './ajax-result.js';

/** 若依分页列表响应：顶层 `rows` / `total`，不套 `data` */
export interface TableDataInfo<T = unknown> {
  code: number;
  msg: string;
  rows: T[];
  total: number;
}

export type TableDataPayload<T = unknown> = {
  rows: T[];
  total: number;
};

export function tableData<T>(
  rows: T[],
  total: number,
  msg = '查询成功',
): TableDataInfo<T> {
  return {
    code: AJAX_SUCCESS_CODE,
    msg,
    rows,
    total,
  };
}

/** Controller 返回的 `{ rows, total }`（可已带 code/msg） */
export function isTableDataPayload(
  value: unknown,
): value is TableDataPayload {
  return (
    typeof value === 'object' &&
    value !== null &&
    'rows' in value &&
    Array.isArray((value as TableDataPayload).rows) &&
    'total' in value &&
    typeof (value as TableDataPayload).total === 'number'
  );
}
