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
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  ajaxResultSchema,
  tableResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { DictDataService } from './dict-data.service.js';
import { DictTypeService } from './dict-type.service.js';
import {
  createDictDataSchema,
  dictDataListQuerySchema,
  dictDataViewSchema,
  updateDictDataSchema,
  type CreateDictData,
  type DictDataListQuery,
  type UpdateDictData,
} from './dict.schemas.js';
import { z } from 'zod';

const dictTypeParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .meta({ description: '字典类型', example: 'sys_user_sex' });

@ApiTags('字典数据')
@Controller('system/dict/data')
export class DictDataController {
  constructor(
    private readonly data: DictDataService,
    private readonly types: DictTypeService,
  ) {}

  @ApiOperation({ summary: '分页查询字典数据' })
  @ApiOkResponse({
    description: '返回字典数据分页列表',
    standardSchema: tableResultSchema(dictDataViewSchema),
  })
  @RequirePerm('system:dict:list')
  @Get('list')
  list(@Query({ schema: dictDataListQuerySchema }) query: DictDataListQuery) {
    return this.data.list(query);
  }

  @ApiOperation({ summary: '导出字典数据' })
  @ApiOkResponse({ description: '导出字典数据 Excel 文件' })
  @OperLog({ title: '字典数据', businessType: BusinessType.EXPORT })
  @RequirePerm('system:dict:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: dictDataListQuerySchema }) query: DictDataListQuery) {
    return this.data.export(query);
  }

  @ApiOperation({ summary: '按字典类型查询数据' })
  @ApiOkResponse({
    description: '返回指定类型的字典数据',
    standardSchema: ajaxResultSchema(dictDataViewSchema.array()),
  })
  @Can.Anyone()
  @Get('type/:dictType')
  byType(@Param('dictType', { schema: dictTypeParamSchema }) dictType: string) {
    return this.types.dataByType(dictType);
  }

  @ApiOperation({ summary: '查询字典数据详情' })
  @ApiOkResponse({
    description: '返回字典数据详情',
    standardSchema: ajaxResultSchema(dictDataViewSchema),
  })
  @RequirePerm('system:dict:query')
  @Get(':dictCode')
  findOne(@Param('dictCode', { schema: idSchema }) dictCode: number) {
    return this.data.findOne(dictCode);
  }

  @ApiOperation({ summary: '新增字典数据' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '字典数据', businessType: BusinessType.INSERT })
  @RequirePerm('system:dict:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createDictDataSchema }) body: CreateDictData) {
    return this.data.create(body);
  }

  @ApiOperation({ summary: '修改字典数据' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '字典数据', businessType: BusinessType.UPDATE })
  @RequirePerm('system:dict:edit')
  @Put()
  update(@Body({ schema: updateDictDataSchema }) body: UpdateDictData) {
    return this.data.update(body);
  }

  @ApiOperation({ summary: '删除字典数据' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '字典数据', businessType: BusinessType.DELETE })
  @RequirePerm('system:dict:remove')
  @Delete(':dictCodes')
  remove(@Param('dictCodes', { schema: idListSchema }) dictCodes: number[]) {
    return this.data.remove(dictCodes);
  }
}
