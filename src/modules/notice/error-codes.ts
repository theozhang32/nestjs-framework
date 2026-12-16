import { ErrorCode } from '../../common/errors/error-code.js';

/** 通知公告 1_002_008_xxx */
export const NoticeErrorCodes = {
  NOT_FOUND: new ErrorCode(1_002_008_000, '公告不存在'),
} as const;
