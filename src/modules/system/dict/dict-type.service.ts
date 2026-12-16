import { MikroORM, RequestContext } from '@mikro-orm/core';
import { Injectable, OnModuleInit, StreamableFile } from '@nestjs/common';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { excelFile, writeExcel } from '../../../common/excel/excel.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { GlobalErrorCodes } from '../../../common/errors/global-error-codes.js';
import { SystemErrorCodes } from '../error-codes.js';
import { SystemCache } from '../shared/system-cache.js';
import { DictDataRepository } from './dict-data.repository.js';
import { dictTypeExportColumns } from './dict.excel.js';
import {
  toDictDataView,
  toDictTypeView,
  DictDataView,
  DictTypeView,
} from './dict.mapper.js';
import { DictTypeRepository } from './dict-type.repository.js';
import {
  CreateDictType,
  DictTypeListQuery,
  UpdateDictType,
} from './dict.schemas.js';

const EXPORT_PAGE_SIZE = 10_000;

@Injectable()
export class DictTypeService implements OnModuleInit {
  constructor(
    private readonly orm: MikroORM,
    private readonly types: DictTypeRepository,
    private readonly data: DictDataRepository,
    private readonly cache: SystemCache,
  ) {}

  /** 启动时预热字典缓存。 */
  async onModuleInit(): Promise<void> {
    await RequestContext.create(this.orm.em, () => this.refreshCache());
  }

  /** 分页查询字典类型。 */
  async list(query: DictTypeListQuery) {
    this.assertRange(query.beginTime, query.endTime);
    const [rows, total] = await this.types.findPage(query);
    return { rows: rows.map(toDictTypeView), total };
  }

  /** 导出字典类型。 */
  async export(query: DictTypeListQuery): Promise<StreamableFile> {
    this.assertRange(query.beginTime, query.endTime);
    const [rows] = await this.types.findPage({
      ...query,
      pageNum: 1,
      pageSize: EXPORT_PAGE_SIZE,
    });
    const buffer = await writeExcel(
      '字典类型',
      dictTypeExportColumns,
      rows.map(toDictTypeView),
    );
    return excelFile(buffer, '字典类型.xlsx');
  }

  /** 查询全部字典类型，供下拉使用。 */
  async options(): Promise<DictTypeView[]> {
    const rows = await this.types.listAll();
    return rows.map(toDictTypeView);
  }

  /** 查询字典类型详情。 */
  async findOne(dictId: number): Promise<DictTypeView> {
    return toDictTypeView(await this.require(dictId));
  }

  /** 按类型取字典数据，优先读缓存。 */
  async dataByType(dictType: string): Promise<DictDataView[]> {
    const cached = await this.cache.getDict<DictDataView[]>(dictType);
    if (cached != null) {
      return cached;
    }
    const rows = (await this.data.findByType(dictType)).map(toDictDataView);
    if (rows.length > 0) {
      await this.cache.setDict(dictType, rows);
    }
    return rows;
  }

  /** 新增字典类型。 */
  async create(input: CreateDictType, operatorName = ''): Promise<void> {
    await this.assertUnique(input.dictType, input.dictName);
    await this.types.add({
      dictName: input.dictName,
      dictType: input.dictType,
      status: input.status,
      remark: input.remark ?? null,
      operatorName,
    });
    await this.cache.setDict(input.dictType, []);
  }

  /** 修改字典类型。 */
  async update(input: UpdateDictType, operatorName = ''): Promise<void> {
    const current = await this.require(input.dictId);
    await this.assertUnique(input.dictType, input.dictName, input.dictId);
    await this.types.update(input.dictId, {
      dictName: input.dictName,
      dictType: input.dictType,
      status: input.status,
      remark: input.remark ?? null,
      operatorName,
    });
    if (current.dictType !== input.dictType) {
      await this.cache.delDict(current.dictType);
    }
    const rows = (await this.data.findByType(input.dictType)).map(
      toDictDataView,
    );
    await this.cache.setDict(input.dictType, rows);
  }

  /** 删除字典类型。 */
  async remove(dictIds: number[]): Promise<void> {
    for (const dictId of dictIds) {
      const row = await this.require(dictId);
      const used = await this.types.countDataByType(row.dictType);
      if (used > 0) {
        throw new BizException(SystemErrorCodes.DICT_TYPE_ALREADY_ASSIGNED, row.dictName);
      }
      await this.types.deleteById(dictId);
      await this.cache.delDict(row.dictType);
    }
  }

  /** 刷新字典缓存。 */
  async refreshCache(): Promise<void> {
    const types = await this.types.listAll();
    const entries: Array<{ type: string; value: DictDataView[] }> = [];
    for (const type of types) {
      const rows = (await this.data.findByType(type.dictType)).map(
        toDictDataView,
      );
      entries.push({ type: type.dictType, value: rows });
    }
    await this.cache.replaceDicts(entries);
  }

  private async require(dictId: number) {
    const row = await this.types.findById(dictId);
    if (!row) {
      throw new BizException(SystemErrorCodes.DICT_TYPE_NOT_EXISTS);
    }
    return row;
  }

  private async assertUnique(
    dictType: string,
    dictName: string,
    dictId?: number,
  ) {
    const existing = await this.types.findByType(dictType);
    if (existing && existing.dictId !== dictId) {
      throw new BizException(
        SystemErrorCodes.DICT_TYPE_DUPLICATE,
        dictId == null ? '新增' : '修改',
        dictName,
      );
    }
  }

  private assertRange(begin?: string, end?: string) {
    try {
      if (begin) {
        parseDateTime(begin);
      }
      if (end) {
        parseDateEnd(end);
      }
    } catch {
      throw new BizException(GlobalErrorCodes.TIME_FORMAT_INVALID);
    }
  }
}
