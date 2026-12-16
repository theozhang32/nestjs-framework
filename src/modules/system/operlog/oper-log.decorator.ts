import { SetMetadata } from '@nestjs/common';
import {
  BusinessType,
  OperatorType,
  type OperLogMeta,
} from './oper-log.types.js';

export const OPER_LOG_KEY = 'system:oper_log';

export type OperLogOptions = {
  title: string;
  businessType?: BusinessType;
  operatorType?: OperatorType;
  isSaveRequestData?: boolean;
  isSaveResponseData?: boolean;
  excludeParamNames?: string[];
};

/** 对齐若依 `@Log`：仅标记需要落操作日志的写接口 */
export function OperLog(options: OperLogOptions): MethodDecorator {
  const meta: OperLogMeta = {
    title: options.title,
    businessType: options.businessType ?? BusinessType.OTHER,
    operatorType: options.operatorType ?? OperatorType.MANAGE,
    isSaveRequestData: options.isSaveRequestData ?? true,
    isSaveResponseData: options.isSaveResponseData ?? true,
    excludeParamNames: options.excludeParamNames ?? [],
  };
  return SetMetadata(OPER_LOG_KEY, meta);
}
