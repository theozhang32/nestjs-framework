/** 与若依 BusinessType 序号对齐 */
export enum BusinessType {
  OTHER = 0,
  INSERT = 1,
  UPDATE = 2,
  DELETE = 3,
  GRANT = 4,
  EXPORT = 5,
  IMPORT = 6,
  FORCE = 7,
  GENCODE = 8,
  CLEAN = 9,
}

/** 与若依 OperatorType 序号对齐 */
export enum OperatorType {
  OTHER = 0,
  MANAGE = 1,
  MOBILE = 2,
}

export type OperLogMeta = {
  title: string;
  businessType: BusinessType;
  operatorType: OperatorType;
  isSaveRequestData: boolean;
  isSaveResponseData: boolean;
  excludeParamNames: string[];
};

export type OperLogWrite = {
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
  operTime: Date;
  costTime: number;
};
