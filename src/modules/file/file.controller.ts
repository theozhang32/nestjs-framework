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
import {
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { BizException } from '../../common/errors/biz.exception.js';
import { FileErrorCodes } from './error-codes.js';
import { AJAX_SUCCESS_CODE } from '../../common/response/ajax-result.js';
import {
  downloadQuerySchema,
  downloadResourceQuerySchema,
  fileUploadBodyOpenApi,
  fileUploadResultSchema,
  filesUploadBodyOpenApi,
  filesUploadResultSchema,
  type DownloadQuery,
  type DownloadResourceQuery,
} from './file.schemas.js';
import { keyFileName } from './file.path.js';
import {
  FileUploadInterceptor,
  FileUploadsInterceptor,
} from './file.interceptors.js';
import { FileService } from './file.service.js';

@ApiTags('文件')
@Controller('file')
@Can.Anyone()
export class FileController {
  constructor(private readonly fileService: FileService) {}

  @Post('upload')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileUploadInterceptor())
  @ApiOperation({ summary: '上传文件' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ description: '单文件上传', schema: fileUploadBodyOpenApi })
  @ApiOkResponse({
    description: '上传文件',
    standardSchema: fileUploadResultSchema,
  })
  async upload(@UploadedFile() file: StoredUpload | undefined) {
    if (!file?.key) {
      throw new BizException(FileErrorCodes.EMPTY_UPLOAD);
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
  @ApiOperation({ summary: '批量上传文件' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ description: '多文件上传', schema: filesUploadBodyOpenApi })
  @ApiOkResponse({
    description: '批量上传文件',
    standardSchema: filesUploadResultSchema,
  })
  async uploadMany(@UploadedFiles() files: StoredUpload[] | undefined) {
    if (!files?.length) {
      throw new BizException(FileErrorCodes.EMPTY_UPLOAD);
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
  @ApiOperation({ summary: '下载文件' })
  @ApiOkResponse({ description: '下载文件流' })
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
  @ApiOperation({ summary: '下载资源文件' })
  @ApiOkResponse({ description: '下载资源文件流' })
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
