import { formatDateTime } from '../../../common/datetime.js';
import { OperLog } from './operlog.entity.js';

export type OperLogView = {
  operId: number;
  title: string;
  businessType: number;
  method: string;
  requestMethod: string;
  operatorType: number;
  operName: string;
  deptName: string;
  operUrl: string;
  operIp: string;
  operLocation: string;
  operParam: string;
  jsonResult: string;
  status: number;
  errorMsg: string;
  operTime: string | null;
  costTime: number;
};

export function toOperLogView(log: OperLog): OperLogView {
  return {
    operId: log.operId,
    title: log.title,
    businessType: log.businessType,
    method: log.method,
    requestMethod: log.requestMethod,
    operatorType: log.operatorType,
    operName: log.operName,
    deptName: log.deptName,
    operUrl: log.operUrl,
    operIp: log.operIp,
    operLocation: log.operLocation,
    operParam: log.operParam,
    jsonResult: log.jsonResult,
    status: log.status,
    errorMsg: log.errorMsg,
    operTime: formatDateTime(log.operTime),
    costTime: log.costTime,
  };
}
