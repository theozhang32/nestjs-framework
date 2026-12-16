import { Public } from '@nestjs/authentication';
import { Controller, Get, Redirect } from '@nestjs/common';
import {
  ApiFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { z } from 'zod';
import { ajaxResultSchema } from '../../common/schemas/swagger-response.js';

const healthStatusSchema = z.object({
  status: z.literal('ok').meta({ description: '服务状态', example: 'ok' }),
});

@ApiTags('健康检查')
@Public()
@Controller()
export class HealthController {
  @Get('health')
  @ApiOperation({ summary: '健康检查' })
  @ApiOkResponse({
    description: '服务可用',
    standardSchema: ajaxResultSchema(healthStatusSchema),
  })
  health() {
    return { status: 'ok' };
  }

  @Get()
  @Redirect('/health', 302)
  @ApiOperation({ summary: '重定向到健康检查' })
  @ApiFoundResponse({ description: '重定向到 /health' })
  root() {}
}
