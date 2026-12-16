import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { AllExceptionFilter } from './common/filters/all-exception.filter.js';
import { ResponseInterceptor } from './common/interceptors/response.interceptor.js';

export function setupApp(app: INestApplication): void {
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new AllExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
}
