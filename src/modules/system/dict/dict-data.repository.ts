import {
  FilterQuery,
  UniqueConstraintViolationException,
} from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import { likeContains } from '../../../common/orm/like.js';
import { resolveOrder } from '../../../common/orm/order.js';
import { STATUS_NORMAL } from '../shared/status.js';
import { DictData } from './dict-data.entity.js';
import { DictDataListQuery } from './dict.schemas.js';

const DICT_DATA_ORDER = [
  'dictCode',
  'dictSort',
  'dictLabel',
  'dictValue',
  'createTime',
  'status',
] as const;

export type DictDataWrite = {
  dictSort: number;
  dictLabel: string;
  dictValue: string;
  dictType: string;
  cssClass: string | null;
  listClass: string | null;
  isDefault: string;
  status: string;
  remark: string | null;
  operatorName: string;
};

export class DictDataRepository extends EntityRepository<DictData> {
  findPage(query: DictDataListQuery): Promise<[DictData[], number]> {
    const where: FilterQuery<DictData> = {
      ...(query.dictType ? { dictType: query.dictType } : {}),
      ...(query.dictLabel
        ? { dictLabel: { $like: likeContains(query.dictLabel) } }
        : {}),
      ...(query.status ? { status: query.status } : {}),
    };
    return this.findAndCount(where, {
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, DICT_DATA_ORDER, {
        dictSort: 'asc',
        dictCode: 'asc',
      }),
    });
  }

  findById(dictCode: number): Promise<DictData | null> {
    return this.findOne({ dictCode });
  }

  findByType(dictType: string): Promise<DictData[]> {
    return this.find(
      { dictType, status: STATUS_NORMAL },
      { orderBy: { dictSort: 'asc', dictCode: 'asc' } },
    );
  }

  findByTypeValue(
    dictType: string,
    dictValue: string,
  ): Promise<DictData | null> {
    return this.findOne({ dictType, dictValue });
  }

  async add(input: DictDataWrite): Promise<DictData> {
    const row = this.create({
      dictSort: input.dictSort,
      dictLabel: input.dictLabel,
      dictValue: input.dictValue,
      dictType: input.dictType,
      cssClass: input.cssClass,
      listClass: input.listClass,
      isDefault: input.isDefault,
      status: input.status,
      createBy: input.operatorName,
      createTime: new Date(),
      updateBy: '',
      remark: input.remark,
    });
    try {
      await this.em.flush();
    } catch (error) {
      this.rethrowUnique(error);
    }
    return row;
  }

  async update(dictCode: number, input: DictDataWrite): Promise<boolean> {
    const row = await this.findById(dictCode);
    if (!row) {
      return false;
    }
    row.dictSort = input.dictSort;
    row.dictLabel = input.dictLabel;
    row.dictValue = input.dictValue;
    row.dictType = input.dictType;
    row.cssClass = input.cssClass;
    row.listClass = input.listClass;
    row.isDefault = input.isDefault;
    row.status = input.status;
    row.remark = input.remark;
    row.updateBy = input.operatorName;
    row.updateTime = new Date();
    try {
      await this.em.flush();
    } catch (error) {
      this.rethrowUnique(error);
    }
    return true;
  }

  deleteByIds(dictCodes: number[]): Promise<number> {
    if (dictCodes.length === 0) {
      return Promise.resolve(0);
    }
    return this.nativeDelete({ dictCode: { $in: dictCodes } });
  }

  private rethrowUnique(error: unknown): never {
    if (error instanceof UniqueConstraintViolationException) {
      throw new BizException(SystemErrorCodes.DICT_DATA_VALUE_EXISTS);
    }
    throw error;
  }
}
