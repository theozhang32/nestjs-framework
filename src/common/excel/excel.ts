import { StreamableFile } from '@nestjs/common';
import ExcelJS from 'exceljs-hardened';
import {
  applyExportConverter,
  applyImportConverter,
} from './converter.js';
import type { ExcelColumn } from './excel.types.js';

const XLSX_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function isExportColumn<T extends object>(column: ExcelColumn<T>): boolean {
  return column.mode !== 'import';
}

function isImportColumn<T extends object>(column: ExcelColumn<T>): boolean {
  return column.mode !== 'export';
}

function cellText(value: ExcelJS.CellValue): string {
  if (value == null) {
    return '';
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  if (typeof value === 'boolean') {
    return value ? 'TRUE' : 'FALSE';
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'object' && 'text' in value && value.text != null) {
    return String(value.text);
  }
  if (typeof value === 'object' && 'result' in value && value.result != null) {
    return String(value.result);
  }
  return String(value);
}

/** 写出数据行为 xlsx Buffer */
export async function writeExcel<T extends object>(
  sheetName: string,
  columns: ExcelColumn<T>[],
  rows: T[],
): Promise<Buffer> {
  const cols = columns.filter(isExportColumn);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = cols.map((column) => ({
    header: column.header,
    key: column.key,
    width: column.width ?? Math.max(12, column.header.length + 4),
  }));
  for (const row of rows) {
    const record: Record<string, string | number> = {};
    for (const column of cols) {
      const raw =
        column.exportValue?.(row) ??
        (row as Record<string, unknown>)[column.key];
      record[column.key] = applyExportConverter(raw, column.converter);
    }
    sheet.addRow(record);
  }
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

/** 仅表头的导入模板 */
export async function writeExcelTemplate<T extends object>(
  sheetName: string,
  columns: ExcelColumn<T>[],
): Promise<Buffer> {
  return writeExcel(sheetName, columns.filter(isImportColumn), []);
}

/**
 * 按表头中文名读行。返回 key → 原始/转换后的字符串值。
 * 空行跳过。
 */
export async function readExcel<T extends object>(
  buffer: Buffer,
  columns: ExcelColumn<T>[],
): Promise<Record<string, string>[]> {
  const cols = columns.filter(isImportColumn);
  const headerToColumn = new Map(
    cols.map((column) => [column.header, column] as const),
  );
  const workbook = new ExcelJS.Workbook();
  // Node 新 Buffer 泛型与包内声明的 Buffer 冲突，运行时无影响
  await workbook.xlsx.load(buffer as never);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return [];
  }

  const headerRow = sheet.getRow(1);
  const indexToColumn = new Map<number, ExcelColumn<T>>();
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const header = cellText(cell.value).trim();
    const column = headerToColumn.get(header);
    if (column) {
      indexToColumn.set(colNumber, column);
    }
  });

  const rows: Record<string, string>[] = [];
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) {
      return;
    }
    const record: Record<string, string> = {};
    let hasValue = false;
    for (const [colNumber, column] of indexToColumn) {
      const text = cellText(row.getCell(colNumber).value);
      const value = applyImportConverter(text, column.converter);
      record[column.key] = value;
      if (value !== '') {
        hasValue = true;
      }
    }
    if (hasValue) {
      rows.push(record);
    }
  });
  return rows;
}

/** 下载用 StreamableFile（绕过 AjaxResult 包装） */
export function excelFile(buffer: Buffer, fileName: string): StreamableFile {
  const safe = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
  return new StreamableFile(buffer, {
    type: XLSX_TYPE,
    disposition: `attachment; filename*=UTF-8''${encodeURIComponent(safe)}`,
  });
}
