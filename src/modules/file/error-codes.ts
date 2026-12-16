import { ErrorCode } from '../../common/errors/error-code.js';

/** FILE（infra）1_001_000_xxx */
export const FileErrorCodes = {
  EMPTY_UPLOAD: new ErrorCode(1_001_000_000, '上传文件不能为空'),
  NAME_TOO_LONG: new ErrorCode(
    1_001_000_001,
    '文件名长度不能超过 {} 个字符',
  ),
  INVALID_DOWNLOAD_NAME: new ErrorCode(
    1_001_000_002,
    '文件名称({})非法，不允许下载。',
  ),
  INVALID_RESOURCE: new ErrorCode(
    1_001_000_003,
    '资源文件({})非法，不允许下载。',
  ),
  AVATAR_UPLOAD_FAILED: new ErrorCode(
    1_001_000_004,
    '上传图片异常，请联系管理员',
  ),
} as const;
