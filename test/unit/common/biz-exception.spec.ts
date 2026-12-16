import { describe, expect, it } from 'vitest';
import { BizException } from '../../../src/common/errors/biz.exception.js';
import { ErrorCode } from '../../../src/common/errors/error-code.js';
import { formatErrorMsg } from '../../../src/common/errors/format-error-msg.js';
import { GlobalErrorCodes } from '../../../src/common/errors/global-error-codes.js';
import { AuthErrorCodes } from '../../../src/modules/auth/error-codes.js';
import { SystemErrorCodes } from '../../../src/modules/system/error-codes.js';

describe('formatErrorMsg', () => {
  it('替换 {} 占位符', () => {
    expect(formatErrorMsg(1, '角色名称「{}」已存在', ['admin'])).toBe(
      '角色名称「admin」已存在',
    );
  });

  it('无参数时原样返回', () => {
    expect(formatErrorMsg(1, '路由不存在')).toBe('路由不存在');
  });
});

describe('BizException', () => {
  it('body 携带业务码与文案', () => {
    const ex = new BizException(AuthErrorCodes.CAPTCHA_INVALID);
    expect(ex.bizCode).toBe(1_002_000_000);
    expect(ex.getResponse()).toEqual({
      message: '验证码错误',
      code: 1_002_000_000,
    });
  });

  it('部门删除不再使用 601', () => {
    const ex = new BizException(SystemErrorCodes.DEPT_HAS_CHILDREN);
    expect(ex.bizCode).toBe(1_002_004_002);
    expect(ex.bizCode).not.toBe(601);
  });

  it('系统码 TIME_FORMAT_INVALID 仍为 400', () => {
    const ex = new BizException(GlobalErrorCodes.TIME_FORMAT_INVALID);
    expect(ex.bizCode).toBe(400);
  });

  it('of 支持自定义码与文案', () => {
    const ex = BizException.of(400, '自定义参数错误');
    expect(ex).toBeInstanceOf(BizException);
    expect(ex.getResponse()).toEqual({
      message: '自定义参数错误',
      code: 400,
    });
  });

  it('ErrorCode 成功码为 0', () => {
    expect(GlobalErrorCodes.SUCCESS).toEqual(new ErrorCode(0, '成功'));
  });
});
