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

  @Get('list')
  list(@Query({ schema: dictDataListQuerySchema }) query: DictDataListQuery) {
    return this.data.list(query);
  }

  @Get('type/:dictType')
  byType(
    @Param('dictType', { schema: dictTypeParamSchema }) dictType: string,
  ) {
    return this.types.dataByType(dictType);
  }

  @Get(':dictCode')
  findOne(@Param('dictCode', { schema: idSchema }) dictCode: number) {
    return this.data.findOne(dictCode);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createDictDataSchema }) body: CreateDictData) {
    return this.data.create(body);
  }

  @Put()
  update(@Body({ schema: updateDictDataSchema }) body: UpdateDictData) {
    return this.data.update(body);
  }

  @Delete(':dictCodes')
  remove(@Param('dictCodes', { schema: idListSchema }) dictCodes: number[]) {
    return this.data.remove(dictCodes);
  }
}
