import { GlobalErrorCodes } from '../errors/global-error-codes.js';

/** 统一响应业务码：成功为 0；失败填业务错误码（不是 HTTP 状态码） */
export const AJAX_SUCCESS_CODE = GlobalErrorCodes.SUCCESS.code;
export const AJAX_ERROR_CODE = GlobalErrorCodes.INTERNAL_SERVER_ERROR.code;

export interface AjaxResult<T = unknown> {
  code: number;
  msg: string;
  data?: T;
  [key: string]: unknown;
}

export function ok<T = unknown>(data?: T, msg = '操作成功'): AjaxResult<T> {
  const result: AjaxResult<T> = { code: AJAX_SUCCESS_CODE, msg };
  if (data !== undefined && data !== null) {
    result.data = data;
  }
  return result;
}

export function fail(msg = '操作失败', code = AJAX_ERROR_CODE): AjaxResult {
  return { code, msg };
}

export function isAjaxResult(value: unknown): value is AjaxResult {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    typeof (value as AjaxResult).code === 'number' &&
    'msg' in value &&
    typeof (value as AjaxResult).msg === 'string'
  );
}
