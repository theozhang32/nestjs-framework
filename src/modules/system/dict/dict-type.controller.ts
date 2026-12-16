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
import { DictTypeService } from './dict-type.service.js';
import {
  createDictTypeSchema,
  dictTypeListQuerySchema,
  dictTypeViewSchema,
  updateDictTypeSchema,
  type CreateDictType,
  type DictTypeListQuery,
  type UpdateDictType,
} from './dict.schemas.js';

@ApiTags('字典类型')
@Controller('system/dict/type')
export class DictTypeController {
  constructor(private readonly types: DictTypeService) {}

  @ApiOperation({ summary: '分页查询字典类型' })
  @ApiOkResponse({
    description: '返回字典类型分页列表',
    standardSchema: tableResultSchema(dictTypeViewSchema),
  })
  @RequirePerm('system:dict:list')
  @Get('list')
  list(@Query({ schema: dictTypeListQuerySchema }) query: DictTypeListQuery) {
    return this.types.list(query);
  }

  @ApiOperation({ summary: '导出字典类型' })
  @ApiOkResponse({ description: '导出字典类型 Excel 文件' })
  @OperLog({ title: '字典类型', businessType: BusinessType.EXPORT })
  @RequirePerm('system:dict:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: dictTypeListQuerySchema }) query: DictTypeListQuery) {
    return this.types.export(query);
  }

  @ApiOperation({ summary: '字典类型下拉选项' })
  @ApiOkResponse({
    description: '返回全部字典类型',
    standardSchema: ajaxResultSchema(dictTypeViewSchema.array()),
  })
  @Can.Anyone()
  @Get('optionselect')
  options() {
    return this.types.options();
  }

  @ApiOperation({ summary: '刷新字典缓存' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '字典类型', businessType: BusinessType.CLEAN })
  @RequirePerm('system:dict:remove')
  @Delete('refreshCache')
  refreshCache() {
    return this.types.refreshCache();
  }

  @ApiOperation({ summary: '查询字典类型详情' })
  @ApiOkResponse({
    description: '返回字典类型详情',
    standardSchema: ajaxResultSchema(dictTypeViewSchema),
  })
  @RequirePerm('system:dict:query')
  @Get(':dictId')
  findOne(@Param('dictId', { schema: idSchema }) dictId: number) {
    return this.types.findOne(dictId);
  }

  @ApiOperation({ summary: '新增字典类型' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '字典类型', businessType: BusinessType.INSERT })
  @RequirePerm('system:dict:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createDictTypeSchema }) body: CreateDictType) {
    return this.types.create(body);
  }

  @ApiOperation({ summary: '修改字典类型' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '字典类型', businessType: BusinessType.UPDATE })
  @RequirePerm('system:dict:edit')
  @Put()
  update(@Body({ schema: updateDictTypeSchema }) body: UpdateDictType) {
    return this.types.update(body);
  }

  @ApiOperation({ summary: '删除字典类型' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '字典类型', businessType: BusinessType.DELETE })
  @RequirePerm('system:dict:remove')
  @Delete(':dictIds')
  remove(@Param('dictIds', { schema: idListSchema }) dictIds: number[]) {
    return this.types.remove(dictIds);
  }
}
