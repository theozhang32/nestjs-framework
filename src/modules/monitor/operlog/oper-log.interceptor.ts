import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { NodeRequest } from '@nestjs/platform-node';
import { catchError, from, Observable, switchMap, throwError } from 'rxjs';
import type { AuthUser } from '../../auth/auth.types.js';
import { OPER_LOG_KEY } from './oper-log.decorator.js';
import type { OperLogMeta, OperLogWrite } from './oper-log.types.js';
import { OperLogService } from './operlog.service.js';

const PARAM_MAX = 2000;
const SENSITIVE = new Set([
  'password',
  'oldPassword',
  'newPassword',
  'confirmPassword',
]);

@Injectable()
export class OperLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger(OperLogInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly operLogs: OperLogService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const meta = this.reflector.get<OperLogMeta | undefined>(
      OPER_LOG_KEY,
      context.getHandler(),
    );
    if (!meta) {
      return next.handle();
    }

    const started = Date.now();
    // 等落库后再回响应，避免测试/短连接上异步写撞上连接关闭
    return next.handle().pipe(
      switchMap((data) =>
        from(this.persist(context, meta, data, null, started)).pipe(
          switchMap(() => from([data])),
        ),
      ),
      catchError((err: unknown) =>
        from(this.persist(context, meta, null, err, started)).pipe(
          switchMap(() => throwError(() => err)),
        ),
      ),
    );
  }

  private async persist(
    context: ExecutionContext,
    meta: OperLogMeta,
    data: unknown,
    error: unknown,
    started: number,
  ): Promise<void> {
    try {
      const req = context.switchToHttp().getRequest<NodeRequest>();
      const user = (req as NodeRequest & { user?: AuthUser }).user;
      const handler = context.getHandler();
      const controller = context.getClass();
      const methodName = `${controller.name}.${handler.name}()`;

      const row: OperLogWrite = {
        title: meta.title,
        businessType: meta.businessType,
        method: methodName,
        requestMethod: req.method ?? '',
        operatorType: meta.operatorType,
        operName: user?.userName ?? '',
        deptName: user?.deptName ?? '',
        operUrl: truncate(req.url ?? req.path ?? '', 255),
        operIp: clientIp(req),
        operLocation: '',
        operParam: '',
        jsonResult: '',
        status: error ? 1 : 0,
        errorMsg: error ? truncate(errorMessage(error), PARAM_MAX) : '',
        operTime: new Date(),
        costTime: Date.now() - started,
      };

      if (meta.isSaveRequestData) {
        row.operParam = truncate(
          serializeParams(req, meta.excludeParamNames),
          PARAM_MAX,
        );
      }
      if (meta.isSaveResponseData && data != null && !error) {
        row.jsonResult = truncate(safeJson(data), PARAM_MAX);
      }

      await this.operLogs.record(row);
    } catch (err) {
      this.logger.error(
        err instanceof Error ? err.message : 'oper log persist failed',
      );
    }
  }
}

function clientIp(req: NodeRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0]?.trim() || '127.0.0.1';
  }
  return req.socket?.remoteAddress ?? '127.0.0.1';
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

function serializeParams(
  req: NodeRequest,
  excludeParamNames: string[],
): string {
  const excluded = new Set([
    ...SENSITIVE,
    ...excludeParamNames.map((name) => name.toLowerCase()),
  ]);
  const body = redact(req.body, excluded);
  const query = redact(req.query as Record<string, unknown>, excluded);
  const payload =
    req.method === 'GET'
      ? query
      : body && Object.keys(body as object).length > 0
        ? body
        : query;
  return safeJson(payload);
}

function redact(
  value: unknown,
  excluded: Set<string>,
): unknown {
  if (value == null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, excluded));
  }
  const out: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    out[key] = excluded.has(key.toLowerCase()) ? '******' : redact(child, excluded);
  }
  return out;
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value) ?? '';
  } catch {
    return '';
  }
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : value.slice(0, max);
}
