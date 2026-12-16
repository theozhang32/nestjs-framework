import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { DictDataController } from './dict-data.controller.js';
import { DictData } from './dict-data.entity.js';
import { DictDataService } from './dict-data.service.js';
import { DictTypeController } from './dict-type.controller.js';
import { DictType } from './dict-type.entity.js';
import { DictTypeService } from './dict-type.service.js';

const entities = MikroOrmModule.forFeature([DictType, DictData]);

@Module({
  imports: [entities],
  controllers: [DictTypeController, DictDataController],
  providers: [DictTypeService, DictDataService],
  exports: [entities, DictTypeService, DictDataService],
})
export class DictModule {}
