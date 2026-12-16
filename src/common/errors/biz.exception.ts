import { HttpException, HttpStatus } from '@nestjs/common';

/** 业务错误：HTTP 仍为 200，body.code 为业务码 */
export class BizException extends HttpException {
  constructor(message: string, code = 500) {
    super({ message, code }, HttpStatus.BAD_REQUEST);
  }
}
