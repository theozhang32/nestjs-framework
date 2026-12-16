import type { ExcelColumn } from '../../../common/excel/excel.types.js';
import type { ConfigView } from './config.mapper.js';

export const configExportColumns: ExcelColumn<ConfigView>[] = [
  { header: '参数主键', key: 'configId', width: 12 },
  { header: '参数名称', key: 'configName', width: 20 },
  { header: '参数键名', key: 'configKey', width: 24 },
  { header: '参数键值', key: 'configValue', width: 24 },
  {
    header: '系统内置',
    key: 'configType',
    width: 10,
    converter: 'Y=是,N=否',
  },
];
