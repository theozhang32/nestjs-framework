/**
 * 错误码对象。
 * 系统码 [0, 999]，业务码 [1_000_000_000, +∞)。
 */
export class ErrorCode {
  constructor(
    readonly code: number,
    readonly msg: string,
  ) {}
}
