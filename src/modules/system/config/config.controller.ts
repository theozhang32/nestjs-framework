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
import { z } from 'zod';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  ajaxResultSchema,
  tableResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { ConfigService } from './config.service.js';
import {
  configListQuerySchema,
  configViewSchema,
  createConfigSchema,
  updateConfigSchema,
  type ConfigListQuery,
  type CreateConfig,
  type UpdateConfig,
} from './config.schemas.js';

const configKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .meta({ description: '参数键名', example: 'sys.index.skinName' });

@ApiTags('参数配置')
@Controller('system/config')
export class ConfigController {
  constructor(private readonly configs: ConfigService) {}

  @ApiOperation({ summary: '分页查询参数列表' })
  @ApiOkResponse({
    description: '分页查询参数列表',
    standardSchema: tableResultSchema(configViewSchema),
  })
  @RequirePerm('system:config:list')
  @Get('list')
  list(@Query({ schema: configListQuerySchema }) query: ConfigListQuery) {
    return this.configs.list(query);
  }

  @ApiOperation({ summary: '导出参数数据' })
  @ApiOkResponse({ description: '导出 Excel 文件' })
  @OperLog({ title: '参数管理', businessType: BusinessType.EXPORT })
  @RequirePerm('system:config:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: configListQuerySchema }) query: ConfigListQuery) {
    return this.configs.export(query);
  }

  @ApiOperation({ summary: '根据键名查询参数值' })
  @ApiOkResponse({
    description: '根据键名查询参数值',
    standardSchema: ajaxResultSchema(
      z.string().meta({ description: '参数键值', example: 'skin-blue' }),
    ),
  })
  @Can.Anyone()
  @Get('configKey/:configKey')
  valueByKey(
    @Param('configKey', { schema: configKeySchema }) configKey: string,
  ) {
    return this.configs.valueByKey(configKey);
  }

  @ApiOperation({ summary: '刷新参数缓存' })
  @ApiOkResponse({ description: '刷新参数缓存', standardSchema: ajaxOkSchema })
  @OperLog({ title: '参数管理', businessType: BusinessType.CLEAN })
  @RequirePerm('system:config:remove')
  @Delete('refreshCache')
  refreshCache() {
    return this.configs.refreshCache();
  }

  @ApiOperation({ summary: '查询参数详情' })
  @ApiOkResponse({
    description: '查询参数详情',
    standardSchema: ajaxResultSchema(configViewSchema),
  })
  @RequirePerm('system:config:query')
  @Get(':configId')
  findOne(@Param('configId', { schema: idSchema }) configId: number) {
    return this.configs.findOne(configId);
  }

  @ApiOperation({ summary: '新增参数' })
  @ApiOkResponse({ description: '新增参数', standardSchema: ajaxOkSchema })
  @OperLog({ title: '参数管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:config:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createConfigSchema }) body: CreateConfig) {
    return this.configs.create(body);
  }

  @ApiOperation({ summary: '修改参数' })
  @ApiOkResponse({ description: '修改参数', standardSchema: ajaxOkSchema })
  @OperLog({ title: '参数管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:config:edit')
  @Put()
  update(@Body({ schema: updateConfigSchema }) body: UpdateConfig) {
    return this.configs.update(body);
  }

  @ApiOperation({ summary: '删除参数' })
  @ApiOkResponse({ description: '删除参数', standardSchema: ajaxOkSchema })
  @OperLog({ title: '参数管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:config:remove')
  @Delete(':configIds')
  remove(@Param('configIds', { schema: idListSchema }) configIds: number[]) {
    return this.configs.remove(configIds);
  }
}
