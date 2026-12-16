import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';
import { isAjaxResult, ok } from '../response/ajax-result.js';
import { isTableDataPayload, tableData } from '../response/table-data.js';

/**
 * Controller 返回普通对象时包上 AjaxResult；
 * 已是列表结构（rows/total）时补 code/msg，不再套一层 data；
 * 已是 `{ code, msg }` 的响应原样放行。
 */
@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next.handle().pipe(map((data) => this.wrap(data)));
  }

  private wrap(data: unknown): unknown {
    if (data === undefined || data === null) {
      return ok();
    }
    if (this.shouldSkip(data)) {
      return data;
    }
    if (isAjaxResult(data)) {
      return data;
    }
    if (isTableDataPayload(data)) {
      if ('code' in data && 'msg' in data) {
        return data;
      }
      return tableData(data.rows, data.total);
    }
    return ok(data);
  }

  private shouldSkip(data: unknown): boolean {
    if (data instanceof StreamableFile) {
      return true;
    }
    if (typeof Buffer !== 'undefined' && Buffer.isBuffer(data)) {
      return true;
    }
    if (data instanceof ReadableStream || data instanceof Blob) {
      return true;
    }
    // Web Response（流式/自定义响应）
    if (typeof Response !== 'undefined' && data instanceof Response) {
      return true;
    }
    return false;
  }
}
