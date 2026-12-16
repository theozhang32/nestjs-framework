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

  @Get('list')
  list(@Query({ schema: configListQuerySchema }) query: ConfigListQuery) {
    return this.configs.list(query);
  }

  @Get('configKey/:configKey')
  valueByKey(
    @Param('configKey', { schema: configKeySchema }) configKey: string,
  ) {
    return this.configs.valueByKey(configKey);
  }

  @Delete('refreshCache')
  refreshCache() {
    return this.configs.refreshCache();
  }

  @Get(':configId')
  findOne(@Param('configId', { schema: idSchema }) configId: number) {
    return this.configs.findOne(configId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createConfigSchema }) body: CreateConfig) {
    return this.configs.create(body);
  }

  @Put()
  update(@Body({ schema: updateConfigSchema }) body: UpdateConfig) {
    return this.configs.update(body);
  }

  @Delete(':configIds')
  remove(@Param('configIds', { schema: idListSchema }) configIds: number[]) {
    return this.configs.remove(configIds);
  }
}
