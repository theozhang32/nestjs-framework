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
import { DictTypeService } from './dict-type.service.js';
import {
  createDictTypeSchema,
  dictTypeListQuerySchema,
  updateDictTypeSchema,
  type CreateDictType,
  type DictTypeListQuery,
  type UpdateDictType,
} from './dict.schemas.js';

@Controller('system/dict/type')
export class DictTypeController {
  constructor(private readonly types: DictTypeService) {}

  @Get('list')
  list(@Query({ schema: dictTypeListQuerySchema }) query: DictTypeListQuery) {
    return this.types.list(query);
  }

  @Get('optionselect')
  options() {
    return this.types.options();
  }

  @Delete('refreshCache')
  refreshCache() {
    return this.types.refreshCache();
  }

  @Get(':dictId')
  findOne(@Param('dictId', { schema: idSchema }) dictId: number) {
    return this.types.findOne(dictId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createDictTypeSchema }) body: CreateDictType) {
    return this.types.create(body);
  }

  @Put()
  update(@Body({ schema: updateDictTypeSchema }) body: UpdateDictType) {
    return this.types.update(body);
  }

  @Delete(':dictIds')
  remove(@Param('dictIds', { schema: idListSchema }) dictIds: number[]) {
    return this.types.remove(dictIds);
  }
}
