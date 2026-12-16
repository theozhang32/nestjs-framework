import { CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { of, throwError } from 'rxjs';
import { lastValueFrom } from 'rxjs';
import { OPER_LOG_KEY } from '../../../../src/modules/monitor/operlog/oper-log.decorator.js';
import { OperLogInterceptor } from '../../../../src/modules/monitor/operlog/oper-log.interceptor.js';
import { BusinessType, OperatorType } from '../../../../src/modules/monitor/operlog/oper-log.types.js';
import { OperLogService } from '../../../../src/modules/monitor/operlog/operlog.service.js';

describe('OperLogInterceptor', () => {
  const reflector = { get: vi.fn() };
  const operLogs = { record: vi.fn(async () => undefined) };

  let interceptor: OperLogInterceptor;

  beforeEach(() => {
    vi.resetAllMocks();
    operLogs.record.mockResolvedValue(undefined);
    interceptor = new OperLogInterceptor(
      reflector as unknown as Reflector,
      operLogs as unknown as OperLogService,
    );
  });

  function context(partial?: {
    method?: string;
    url?: string;
    body?: unknown;
    user?: { userName: string; deptName: string };
  }): ExecutionContext {
    const req = {
      method: partial?.method ?? 'POST',
      url: partial?.url ?? '/system/user',
      path: '/system/user',
      body: partial?.body ?? { userName: 'alice', password: 'secret' },
      query: {},
      headers: {},
      socket: { remoteAddress: '127.0.0.1' },
      user: partial?.user ?? { userName: 'admin', deptName: '总部' },
    };
    return {
      getHandler: () => function create() {},
      getClass: () =>
        class UserController {
          create() {}
        },
      switchToHttp: () => ({
        getRequest: () => req,
      }),
    } as unknown as ExecutionContext;
  }

  it('无 @OperLog 元数据时不落库', async () => {
    reflector.get.mockReturnValue(undefined);
    const next: CallHandler = { handle: () => of({ code: 0 }) };
    await lastValueFrom(interceptor.intercept(context(), next));
    expect(operLogs.record).not.toHaveBeenCalled();
  });

  it('成功时写入操作日志并脱敏口令', async () => {
    reflector.get.mockImplementation((key: string) =>
      key === OPER_LOG_KEY
        ? {
            title: '用户管理',
            businessType: BusinessType.INSERT,
            operatorType: OperatorType.MANAGE,
            isSaveRequestData: true,
            isSaveResponseData: true,
            excludeParamNames: [],
          }
        : undefined,
    );
    const next: CallHandler = { handle: () => of({ code: 0, msg: 'ok' }) };
    await lastValueFrom(interceptor.intercept(context(), next));
    expect(operLogs.record).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '用户管理',
        businessType: BusinessType.INSERT,
        operName: 'admin',
        deptName: '总部',
        status: 0,
        requestMethod: 'POST',
        operParam: expect.stringContaining('"password":"******"'),
        jsonResult: expect.stringContaining('"code":0'),
      }),
    );
  });

  it('失败时 status=1 并记录 errorMsg', async () => {
    reflector.get.mockReturnValue({
      title: '用户管理',
      businessType: BusinessType.DELETE,
      operatorType: OperatorType.MANAGE,
      isSaveRequestData: false,
      isSaveResponseData: false,
      excludeParamNames: [],
    });
    const next: CallHandler = {
      handle: () => throwError(() => new Error('不允许操作超级管理员用户')),
    };
    await expect(
      lastValueFrom(interceptor.intercept(context(), next)),
    ).rejects.toThrow('不允许操作超级管理员用户');
    expect(operLogs.record).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 1,
        errorMsg: '不允许操作超级管理员用户',
        jsonResult: '',
      }),
    );
  });
});
