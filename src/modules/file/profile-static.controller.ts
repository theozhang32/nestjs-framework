import { Public } from '@nestjs/authentication';
import { Controller, Get, Param, Req, Res } from '@nestjs/common';
import type { NodeRequest, NodeResponse } from '@nestjs/platform-node';
import { serveFile } from '@nestjs/storage';
import { FileService } from './file.service.js';

/**
 * 对外静态资源：`GET /profile/**` → LocalDisk（或日后 S3Disk）上的同名 key。
 * 对齐若依 `/profile/**` 放行。
 */
@Public()
@Controller('profile')
export class ProfileStaticController {
  constructor(private readonly fileService: FileService) {}

  @Get('{*key}')
  serve(
    @Param('key') key: string | string[],
    @Req() req: NodeRequest,
    @Res({ passthrough: true }) res: NodeResponse,
  ) {
    const storageKey = (Array.isArray(key) ? key.join('/') : key).replace(
      /^\/+/,
      '',
    );
    return serveFile(this.fileService.profileDisk, storageKey, {
      req,
      res,
      disposition: 'inline',
    });
  }
}
