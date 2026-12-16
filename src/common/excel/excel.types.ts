/** 列定义：header 为表头中文名，key 为行对象字段 */
export type ExcelColumn<T extends object = Record<string, unknown>> = {
  header: string;
  key: keyof T & string;
  width?: number;
  /** 仅导出 / 仅导入；默认双向 */
  mode?: 'export' | 'import' | 'both';
  /**
   * 若依 readConverterExp，如 `0=男,1=女,2=未知`。
   * 导出：值 → 标签；导入：标签或原值 → 值。
   */
  converter?: string;
  /** 自定义导出单元格文本 */
  exportValue?: (row: T) => string | number | null | undefined;
};

export type ExcelSheetOptions<T extends object> = {
  sheetName: string;
  columns: ExcelColumn<T>[];
  fileName: string;
};
