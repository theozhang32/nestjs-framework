import { Injectable, StreamableFile } from '@nestjs/common';
import { excelFile, writeExcel } from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import { SystemCache } from '../shared/system-cache.js';
import { DictDataRepository } from './dict-data.repository.js';
import { dictDataExportColumns } from './dict.excel.js';
import { toDictDataView, DictDataView } from './dict.mapper.js';
import {
  CreateDictData,
  DictDataListQuery,
  UpdateDictData,
} from './dict.schemas.js';

const EXPORT_PAGE_SIZE = 10_000;

@Injectable()
export class DictDataService {
  constructor(
    private readonly data: DictDataRepository,
    private readonly cache: SystemCache,
  ) {}

  /** 分页查询字典数据。 */
  async list(query: DictDataListQuery) {
    const [rows, total] = await this.data.findPage(query);
    return { rows: rows.map(toDictDataView), total };
  }

  /** 导出字典数据。 */
  async export(query: DictDataListQuery): Promise<StreamableFile> {
    const [rows] = await this.data.findPage({
      ...query,
      pageNum: 1,
      pageSize: EXPORT_PAGE_SIZE,
    });
    const buffer = await writeExcel(
      '字典数据',
      dictDataExportColumns,
      rows.map(toDictDataView),
    );
    return excelFile(buffer, '字典数据.xlsx');
  }

  /** 查询字典数据详情。 */
  async findOne(dictCode: number): Promise<DictDataView> {
    return toDictDataView(await this.require(dictCode));
  }

  /** 新增字典数据。 */
  async create(input: CreateDictData, operatorName = ''): Promise<void> {
    await this.assertUnique(input.dictType, input.dictValue);
    await this.data.add({
      dictSort: input.dictSort,
      dictLabel: input.dictLabel,
      dictValue: input.dictValue,
      dictType: input.dictType,
      cssClass: input.cssClass ?? null,
      listClass: input.listClass ?? null,
      isDefault: input.isDefault,
      status: input.status,
      remark: input.remark ?? null,
      operatorName,
    });
    await this.reloadCache(input.dictType);
  }

  /** 修改字典数据。 */
  async update(input: UpdateDictData, operatorName = ''): Promise<void> {
    const current = await this.require(input.dictCode);
    await this.assertUnique(input.dictType, input.dictValue, input.dictCode);
    await this.data.update(input.dictCode, {
      dictSort: input.dictSort,
      dictLabel: input.dictLabel,
      dictValue: input.dictValue,
      dictType: input.dictType,
      cssClass: input.cssClass ?? null,
      listClass: input.listClass ?? null,
      isDefault: input.isDefault,
      status: input.status,
      remark: input.remark ?? null,
      operatorName,
    });
    if (current.dictType !== input.dictType) {
      await this.reloadCache(current.dictType);
    }
    await this.reloadCache(input.dictType);
  }

  /** 删除字典数据。 */
  async remove(dictCodes: number[]): Promise<void> {
    const types = new Set<string>();
    for (const dictCode of dictCodes) {
      const row = await this.require(dictCode);
      types.add(row.dictType);
    }
    await this.data.deleteByIds(dictCodes);
    for (const dictType of types) {
      await this.reloadCache(dictType);
    }
  }

  private async require(dictCode: number) {
    const row = await this.data.findById(dictCode);
    if (!row) {
      throw new BizException(SystemErrorCodes.DICT_DATA_NOT_EXISTS);
    }
    return row;
  }

  private async assertUnique(
    dictType: string,
    dictValue: string,
    dictCode?: number,
  ) {
    const existing = await this.data.findByTypeValue(dictType, dictValue);
    if (existing && existing.dictCode !== dictCode) {
      throw new BizException(
        SystemErrorCodes.DICT_DATA_VALUE_DUPLICATE,
        dictCode == null ? '新增' : '修改',
        dictValue,
      );
    }
  }

  private async reloadCache(dictType: string) {
    const rows = (await this.data.findByType(dictType)).map(toDictDataView);
    await this.cache.setDict(dictType, rows);
  }
}
