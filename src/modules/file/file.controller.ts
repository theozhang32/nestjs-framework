import { Can } from '@nestjs/authorization';
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import type { NodeRequest, NodeResponse } from '@nestjs/platform-node';
import { serveFile, type StoredUpload } from '@nestjs/storage';
import { BizException } from '../../common/errors/biz.exception.js';
import { AJAX_SUCCESS_CODE } from '../../common/response/ajax-result.js';
import {
  downloadQuerySchema,
  downloadResourceQuerySchema,
  type DownloadQuery,
  type DownloadResourceQuery,
} from './file.schemas.js';
import { keyFileName } from './file.path.js';
import {
  FileUploadInterceptor,
  FileUploadsInterceptor,
} from './file.interceptors.js';
import { FileService } from './file.service.js';

@Controller('file')
@Can.Anyone()
export class FileController {
  constructor(private readonly fileService: FileService) {}

  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileUploadInterceptor())
  async upload(@UploadedFile() file: StoredUpload | undefined) {
    if (!file?.key) {
      throw new BizException('上传文件不能为空');
    }
    await this.fileService.assertOriginalName(file);
    const result = this.fileService.toUploadResult(file);
    return {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      ...result,
    };
  }

  @Post('uploads')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileUploadsInterceptor())
  async uploadMany(@UploadedFiles() files: StoredUpload[] | undefined) {
    if (!files?.length) {
      throw new BizException('上传文件不能为空');
    }
    for (const file of files) {
      await this.fileService.assertOriginalName(file);
    }
    const result = this.fileService.joinUploadResults(files);
    return {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      ...result,
    };
  }

  @Get('download')
  async download(
    @Query({ schema: downloadQuerySchema }) query: DownloadQuery,
    @Req() req: NodeRequest,
    @Res({ passthrough: true }) res: NodeResponse,
  ) {
    const key = this.fileService.downloadKey(query.fileName);
    const underscore = query.fileName.indexOf('_');
    const downloadName =
      String(Date.now()) +
      (underscore >= 0 ? query.fileName.slice(underscore + 1) : query.fileName);
    const file = await serveFile(this.fileService.profileDisk, key, {
      req,
      res,
      disposition: 'attachment',
      filename: downloadName || keyFileName(key),
    });
    if (query.delete) {
      await this.fileService.deleteKey(key);
    }
    return file;
  }

  @Get('download/resource')
  resource(
    @Query({ schema: downloadResourceQuerySchema })
    query: DownloadResourceQuery,
    @Req() req: NodeRequest,
    @Res({ passthrough: true }) res: NodeResponse,
  ) {
    const key = this.fileService.resourceKey(query.resource);
    return serveFile(this.fileService.profileDisk, key, {
      req,
      res,
      disposition: 'attachment',
      filename: keyFileName(key),
    });
  }
}
