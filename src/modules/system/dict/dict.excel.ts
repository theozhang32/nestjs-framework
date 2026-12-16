import type { ExcelColumn } from '../../../common/excel/excel.types.js';
import type { DictDataView, DictTypeView } from './dict.mapper.js';

export const dictTypeExportColumns: ExcelColumn<DictTypeView>[] = [
  { header: '字典主键', key: 'dictId', width: 12 },
  { header: '字典名称', key: 'dictName', width: 16 },
  { header: '字典类型', key: 'dictType', width: 20 },
  {
    header: '状态',
    key: 'status',
    width: 10,
    converter: '0=正常,1=停用',
  },
];

export const dictDataExportColumns: ExcelColumn<DictDataView>[] = [
  { header: '字典编码', key: 'dictCode', width: 12 },
  { header: '字典排序', key: 'dictSort', width: 10 },
  { header: '字典标签', key: 'dictLabel', width: 16 },
  { header: '字典键值', key: 'dictValue', width: 16 },
  { header: '字典类型', key: 'dictType', width: 20 },
  {
    header: '是否默认',
    key: 'isDefault',
    width: 10,
    converter: 'Y=是,N=否',
  },
  {
    header: '状态',
    key: 'status',
    width: 10,
    converter: '0=正常,1=停用',
  },
];
