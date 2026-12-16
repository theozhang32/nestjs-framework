import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { DictDataService } from './dict-data.service.js';
import { DictTypeService } from './dict-type.service.js';
import {
  createDictDataSchema,
  dictDataListQuerySchema,
  updateDictDataSchema,
  type CreateDictData,
  type DictDataListQuery,
  type UpdateDictData,
} from './dict.schemas.js';
import { z } from 'zod';

const dictTypeParamSchema = z.string().trim().min(1).max(100);

@Controller('system/dict/data')
export class DictDataController {
  constructor(
    private readonly data: DictDataService,
    private readonly types: DictTypeService,
  ) {}

  @RequirePerm('system:dict:list')
  @Get('list')
  list(@Query({ schema: dictDataListQuerySchema }) query: DictDataListQuery) {
    return this.data.list(query);
  }

  @OperLog({ title: '字典数据', businessType: BusinessType.EXPORT })
  @RequirePerm('system:dict:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: dictDataListQuerySchema }) query: DictDataListQuery) {
    return this.data.export(query);
  }

  @Can.Anyone()
  @Get('type/:dictType')
  byType(
    @Param('dictType', { schema: dictTypeParamSchema }) dictType: string,
  ) {
    return this.types.dataByType(dictType);
  }

  @RequirePerm('system:dict:query')
  @Get(':dictCode')
  findOne(@Param('dictCode', { schema: idSchema }) dictCode: number) {
    return this.data.findOne(dictCode);
  }

  @OperLog({ title: '字典数据', businessType: BusinessType.INSERT })
  @RequirePerm('system:dict:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createDictDataSchema }) body: CreateDictData) {
    return this.data.create(body);
  }

  @OperLog({ title: '字典数据', businessType: BusinessType.UPDATE })
  @RequirePerm('system:dict:edit')
  @Put()
  update(@Body({ schema: updateDictDataSchema }) body: UpdateDictData) {
    return this.data.update(body);
  }

  @OperLog({ title: '字典数据', businessType: BusinessType.DELETE })
  @RequirePerm('system:dict:remove')
  @Delete(':dictCodes')
  remove(@Param('dictCodes', { schema: idListSchema }) dictCodes: number[]) {
    return this.data.remove(dictCodes);
  }
}
