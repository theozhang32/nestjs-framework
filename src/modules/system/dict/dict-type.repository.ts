import {
  FilterQuery,
  UniqueConstraintViolationException,
} from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { parseDateEnd, parseDateTime } from '../../../common/datetime.js';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import { likeContains } from '../../../common/orm/like.js';
import { resolveOrder } from '../../../common/orm/order.js';
import { DictData } from './dict-data.entity.js';
import { DictType } from './dict-type.entity.js';
import { DictTypeListQuery } from './dict.schemas.js';

const DICT_TYPE_ORDER = [
  'dictId',
  'dictName',
  'dictType',
  'createTime',
  'status',
] as const;

export type DictTypeWrite = {
  dictName: string;
  dictType: string;
  status: string;
  remark: string | null;
  operatorName: string;
};

export class DictTypeRepository extends EntityRepository<DictType> {
  findPage(query: DictTypeListQuery): Promise<[DictType[], number]> {
    let where: FilterQuery<DictType> = {
      ...(query.dictName
        ? { dictName: { $like: likeContains(query.dictName) } }
        : {}),
      ...(query.dictType
        ? { dictType: { $like: likeContains(query.dictType) } }
        : {}),
      ...(query.status ? { status: query.status } : {}),
    };
    const createTime = this.createTimeRange(query.beginTime, query.endTime);
    if (createTime) {
      where = { $and: [where, { createTime }] };
    }
    return this.findAndCount(where, {
      limit: query.pageSize,
      offset: (query.pageNum - 1) * query.pageSize,
      orderBy: resolveOrder(query.orderByColumn, query.isAsc, DICT_TYPE_ORDER, {
        dictId: 'asc',
      }),
    });
  }

  listAll(): Promise<DictType[]> {
    return this.findAll({ orderBy: { dictId: 'asc' } });
  }

  findById(dictId: number): Promise<DictType | null> {
    return this.findOne({ dictId });
  }

  findByType(dictType: string): Promise<DictType | null> {
    return this.findOne({ dictType });
  }

  countDataByType(dictType: string): Promise<number> {
    return this.em.count(DictData, { dictType });
  }

  async add(input: DictTypeWrite): Promise<DictType> {
    const row = this.create({
      dictName: input.dictName,
      dictType: input.dictType,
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

  async update(dictId: number, input: DictTypeWrite): Promise<boolean> {
    return this.em.transactional(async (em) => {
      const row = await em.findOne(DictType, { dictId });
      if (!row) {
        return false;
      }
      const oldType = row.dictType;
      if (oldType !== input.dictType) {
        await em.nativeUpdate(
          DictData,
          { dictType: oldType },
          { dictType: input.dictType },
        );
      }
      row.dictName = input.dictName;
      row.dictType = input.dictType;
      row.status = input.status;
      row.remark = input.remark;
      row.updateBy = input.operatorName;
      row.updateTime = new Date();
      try {
        await em.flush();
      } catch (error) {
        this.rethrowUnique(error);
      }
      return true;
    });
  }

  deleteById(dictId: number): Promise<number> {
    return this.nativeDelete({ dictId });
  }

  private createTimeRange(begin?: string, end?: string) {
    if (!begin && !end) {
      return undefined;
    }
    return {
      ...(begin ? { $gte: parseDateTime(begin) } : {}),
      ...(end ? { $lte: parseDateEnd(end) } : {}),
    };
  }

  private rethrowUnique(error: unknown): never {
    if (error instanceof UniqueConstraintViolationException) {
      throw new BizException(SystemErrorCodes.DICT_TYPE_EXISTS);
    }
    throw error;
  }
}
