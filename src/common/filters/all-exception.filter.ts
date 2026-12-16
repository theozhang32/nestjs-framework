import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { NodeResponse } from '@nestjs/platform-node';
import { GlobalErrorCodes } from '../errors/global-error-codes.js';
import { fail } from '../response/ajax-result.js';

/**
 * 校验失败与业务错误统一为 `{ code, msg }`。
 * HTTP 状态保持 200；body.code 填业务错误码（不是 HTTP 状态码）。
 */
@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<NodeResponse>();

    if (exception instanceof HttpException) {
      const msg = this.messageFromHttpException(exception);
      const code = this.bizCodeFromHttpException(exception);
      res.status(HttpStatus.OK).json(fail(msg, code));
      return;
    }

    const msg =
      exception instanceof Error && exception.message
        ? exception.message
        : '操作失败';
    this.logger.error(exception);
    res
      .status(HttpStatus.OK)
      .json(fail(msg, GlobalErrorCodes.INTERNAL_SERVER_ERROR.code));
  }

  /** 优先用异常体里的业务 code；没有则回退到常见系统错误码 */
  private bizCodeFromHttpException(exception: HttpException): number {
    const body = exception.getResponse();
    if (typeof body === 'object' && body !== null) {
      const code = (body as { code?: unknown }).code;
      if (typeof code === 'number' && Number.isFinite(code)) {
        return code;
      }
    }
    switch (exception.getStatus()) {
      case HttpStatus.UNAUTHORIZED:
        return GlobalErrorCodes.UNAUTHORIZED.code;
      case HttpStatus.FORBIDDEN:
        return GlobalErrorCodes.FORBIDDEN.code;
      case HttpStatus.BAD_REQUEST:
        return GlobalErrorCodes.BAD_REQUEST.code;
      case HttpStatus.NOT_FOUND:
        return GlobalErrorCodes.NOT_FOUND.code;
      default:
        return GlobalErrorCodes.INTERNAL_SERVER_ERROR.code;
    }
  }

  private messageFromHttpException(exception: HttpException): string {
    const body = exception.getResponse();
    if (typeof body === 'string') {
      return body;
    }
    if (typeof body === 'object' && body !== null) {
      const message = (body as { message?: string | string[] }).message;
      if (Array.isArray(message)) {
        return message[0] ?? exception.message;
      }
      if (typeof message === 'string') {
        return message;
      }
    }
    return exception.message;
  }
}
