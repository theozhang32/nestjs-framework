import {
  applyExportConverter,
  applyImportConverter,
  parseConverter,
} from '../../../src/common/excel/converter.js';
import {
  readExcel,
  writeExcel,
  writeExcelTemplate,
} from '../../../src/common/excel/excel.js';
import type { ExcelColumn } from '../../../src/common/excel/excel.types.js';

type Row = { name: string; status: string };

const columns: ExcelColumn<Row>[] = [
  { header: '名称', key: 'name', width: 12 },
  {
    header: '状态',
    key: 'status',
    width: 10,
    converter: '0=正常,1=停用',
  },
];

describe('excel helpers', () => {
  it('解析 converter 双向映射', () => {
    const { toLabel, toValue } = parseConverter('0=男,1=女');
    expect(toLabel.get('0')).toBe('男');
    expect(toValue.get('女')).toBe('1');
    expect(applyExportConverter('0', '0=正常,1=停用')).toBe('正常');
    expect(applyImportConverter('停用', '0=正常,1=停用')).toBe('1');
    expect(applyImportConverter('0', '0=正常,1=停用')).toBe('0');
  });

  it('写出再读回保留转换后的值', async () => {
    const buffer = await writeExcel('测试', columns, [
      { name: '张三', status: '0' },
    ]);
    const rows = await readExcel(buffer, columns);
    expect(rows).toEqual([{ name: '张三', status: '0' }]);
  });

  it('模板只有表头', async () => {
    const buffer = await writeExcelTemplate('模板', columns);
    const rows = await readExcel(buffer, columns);
    expect(rows).toEqual([]);
  });
});
