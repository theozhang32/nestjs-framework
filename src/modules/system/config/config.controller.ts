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
import { ConfigService } from './config.service.js';
import {
  createConfigSchema,
  configListQuerySchema,
  updateConfigSchema,
  type CreateConfig,
  type ConfigListQuery,
  type UpdateConfig,
} from './config.schemas.js';
import { z } from 'zod';

const configKeySchema = z.string().trim().min(1).max(100);

@Controller('system/config')
export class ConfigController {
  constructor(private readonly configs: ConfigService) {}

  @RequirePerm('system:config:list')
  @Get('list')
  list(@Query({ schema: configListQuerySchema }) query: ConfigListQuery) {
    return this.configs.list(query);
  }

  @OperLog({ title: '参数管理', businessType: BusinessType.EXPORT })
  @RequirePerm('system:config:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(@Query({ schema: configListQuerySchema }) query: ConfigListQuery) {
    return this.configs.export(query);
  }

  @Can.Anyone()
  @Get('configKey/:configKey')
  valueByKey(
    @Param('configKey', { schema: configKeySchema }) configKey: string,
  ) {
    return this.configs.valueByKey(configKey);
  }

  @OperLog({ title: '参数管理', businessType: BusinessType.CLEAN })
  @RequirePerm('system:config:remove')
  @Delete('refreshCache')
  refreshCache() {
    return this.configs.refreshCache();
  }

  @RequirePerm('system:config:query')
  @Get(':configId')
  findOne(@Param('configId', { schema: idSchema }) configId: number) {
    return this.configs.findOne(configId);
  }

  @OperLog({ title: '参数管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:config:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createConfigSchema }) body: CreateConfig) {
    return this.configs.create(body);
  }

  @OperLog({ title: '参数管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:config:edit')
  @Put()
  update(@Body({ schema: updateConfigSchema }) body: UpdateConfig) {
    return this.configs.update(body);
  }

  @OperLog({ title: '参数管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:config:remove')
  @Delete(':configIds')
  remove(@Param('configIds', { schema: idListSchema }) configIds: number[]) {
    return this.configs.remove(configIds);
  }
}
