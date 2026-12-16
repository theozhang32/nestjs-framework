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

  @RequirePerm('system:dict:list')
  @Get('list')
  list(@Query({ schema: dictTypeListQuerySchema }) query: DictTypeListQuery) {
    return this.types.list(query);
  }

  @OperLog({ title: '字典类型', businessType: BusinessType.EXPORT })
  @RequirePerm('system:dict:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: dictTypeListQuerySchema }) query: DictTypeListQuery) {
    return this.types.export(query);
  }

  @Can.Anyone()
  @Get('optionselect')
  options() {
    return this.types.options();
  }

  @OperLog({ title: '字典类型', businessType: BusinessType.CLEAN })
  @RequirePerm('system:dict:remove')
  @Delete('refreshCache')
  refreshCache() {
    return this.types.refreshCache();
  }

  @RequirePerm('system:dict:query')
  @Get(':dictId')
  findOne(@Param('dictId', { schema: idSchema }) dictId: number) {
    return this.types.findOne(dictId);
  }

  @OperLog({ title: '字典类型', businessType: BusinessType.INSERT })
  @RequirePerm('system:dict:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createDictTypeSchema }) body: CreateDictType) {
    return this.types.create(body);
  }

  @OperLog({ title: '字典类型', businessType: BusinessType.UPDATE })
  @RequirePerm('system:dict:edit')
  @Put()
  update(@Body({ schema: updateDictTypeSchema }) body: UpdateDictType) {
    return this.types.update(body);
  }

  @OperLog({ title: '字典类型', businessType: BusinessType.DELETE })
  @RequirePerm('system:dict:remove')
  @Delete(':dictIds')
  remove(@Param('dictIds', { schema: idListSchema }) dictIds: number[]) {
    return this.types.remove(dictIds);
  }
}
