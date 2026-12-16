import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from './error-code.js';
import { formatErrorMsg } from './format-error-msg.js';

/** 业务错误：HTTP 仍为 200，body.code 为业务码 */
export class BizException extends HttpException {
  readonly bizCode: number;

  constructor(errorCode: ErrorCode, ...params: unknown[]) {
    const message = formatErrorMsg(errorCode.code, errorCode.msg, params);
    super({ message, code: errorCode.code }, HttpStatus.BAD_REQUEST);
    this.bizCode = errorCode.code;
  }

  /** 使用系统码 + 自定义文案（如参数校验细项） */
  static of(code: number, message: string): BizException {
    return new BizException(new ErrorCode(code, message));
  }
}
