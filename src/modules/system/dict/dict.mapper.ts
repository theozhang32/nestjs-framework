import { formatDateTime } from '../../../common/datetime.js';
import { DictData } from './dict-data.entity.js';
import { DictType } from './dict-type.entity.js';

export type DictTypeView = {
  dictId: number;
  dictName: string;
  dictType: string;
  status: string;
  createBy: string;
  createTime: string | null;
  updateBy: string;
  updateTime: string | null;
  remark: string | null;
};

export type DictDataView = {
  dictCode: number;
  dictSort: number;
  dictLabel: string;
  dictValue: string;
  dictType: string;
  cssClass: string | null;
  listClass: string | null;
  isDefault: string;
  status: string;
  createBy: string;
  createTime: string | null;
  updateBy: string;
  updateTime: string | null;
  remark: string | null;
};

export function toDictTypeView(row: DictType): DictTypeView {
  return {
    dictId: row.dictId,
    dictName: row.dictName,
    dictType: row.dictType,
    status: row.status,
    createBy: row.createBy,
    createTime: formatDateTime(row.createTime),
    updateBy: row.updateBy,
    updateTime: formatDateTime(row.updateTime),
    remark: row.remark ?? null,
  };
}

export function toDictDataView(row: DictData): DictDataView {
  return {
    dictCode: row.dictCode,
    dictSort: row.dictSort,
    dictLabel: row.dictLabel,
    dictValue: row.dictValue,
    dictType: row.dictType,
    cssClass: row.cssClass ?? null,
    listClass: row.listClass ?? null,
    isDefault: row.isDefault,
    status: row.status,
    createBy: row.createBy,
    createTime: formatDateTime(row.createTime),
    updateBy: row.updateBy,
    updateTime: formatDateTime(row.updateTime),
    remark: row.remark ?? null,
  };
}
